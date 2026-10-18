"""Custom NSGA-II multi-objective optimizer."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

import numpy as np

from app.evolution.chromosome import (
    N_RULES,
    decode_chromosome,
    initialize_population,
    repair_chromosome,
)
from app.fuzzy.inference import predict_fuzzy
from app.fuzzy.rulebook import count_active_rules, count_rule_conditions
from app.teacher.network import predict as nn_predict


def dominates(a: np.ndarray, b: np.ndarray) -> bool:
    """Minimization objectives: a dominates b if a <= b all and a < b some."""
    return bool(np.all(a <= b) and np.any(a < b))


def fast_non_dominated_sort(objectives: np.ndarray) -> list[list[int]]:
    n = len(objectives)
    S = [[] for _ in range(n)]
    n_dom = np.zeros(n, dtype=int)
    fronts: list[list[int]] = [[]]
    for p in range(n):
        for q in range(n):
            if p == q:
                continue
            if dominates(objectives[p], objectives[q]):
                S[p].append(q)
            elif dominates(objectives[q], objectives[p]):
                n_dom[p] += 1
        if n_dom[p] == 0:
            fronts[0].append(p)
    i = 0
    while fronts[i]:
        next_front: list[int] = []
        for p in fronts[i]:
            for q in S[p]:
                n_dom[q] -= 1
                if n_dom[q] == 0:
                    next_front.append(q)
        i += 1
        fronts.append(next_front)
    if not fronts[-1]:
        fronts.pop()
    return fronts


def calculate_crowding_distance(objectives: np.ndarray, front: list[int]) -> np.ndarray:
    dist = np.zeros(len(front))
    if len(front) <= 2:
        dist[:] = np.inf
        return dist
    m = objectives.shape[1]
    for k in range(m):
        sorted_idx = sorted(front, key=lambda i: objectives[i, k])
        dist[sorted_idx[0]] = np.inf
        dist[sorted_idx[-1]] = np.inf
        f_min = objectives[sorted_idx[0], k]
        f_max = objectives[sorted_idx[-1], k]
        if f_max - f_min < 1e-12:
            continue
        for j in range(1, len(front) - 1):
            i = sorted_idx[j]
            dist[i] += (objectives[sorted_idx[j + 1], k] - objectives[sorted_idx[j - 1], k]) / (
                f_max - f_min
            )
    return dist


def select_parents(pop: np.ndarray, objectives: np.ndarray, rng: np.random.Generator) -> tuple[int, int]:
    i, j = rng.integers(0, len(pop), size=2)
    if dominates(objectives[i], objectives[j]):
        return i, j if not dominates(objectives[j], objectives[i]) else rng.integers(0, len(pop))
    if dominates(objectives[j], objectives[i]):
        return j, i
    return int(i), int(j)


def crossover(p1: np.ndarray, p2: np.ndarray, rng: np.random.Generator, pc: float) -> tuple[np.ndarray, np.ndarray]:
    if rng.random() > pc:
        return p1.copy(), p2.copy()
    point = rng.integers(1, len(p1))
    c1 = np.concatenate([p1[:point], p2[point:]])
    c2 = np.concatenate([p2[:point], p1[point:]])
    return repair_chromosome(c1), repair_chromosome(c2)


def mutate(chrom: np.ndarray, rng: np.random.Generator, pm: float) -> np.ndarray:
    c = chrom.copy()
    for i in range(len(c)):
        if rng.random() < pm:
            c[i] += rng.normal(0, 1.0)
    return repair_chromosome(c)


def evaluate_fitness(
    chrom: np.ndarray,
    rows: list[dict[str, float]],
    teacher_labels: np.ndarray,
    teacher_params: dict[str, np.ndarray],
    X_scaled: np.ndarray,
) -> np.ndarray:
    """Objectives (minimize): disagreement, active rules, active conditions."""
    rb = decode_chromosome(chrom)
    fuzzy_preds = []
    for i, feats in enumerate(rows):
        try:
            res = predict_fuzzy(feats, rb)
            fuzzy_preds.append(res["prediction"])
        except Exception:
            fuzzy_preds.append("low risk")
    teacher_pred = nn_predict(X_scaled, teacher_params)
    agree = np.mean(fuzzy_preds == teacher_labels)  # string labels from teacher? fix
    
    # Compare to teacher class labels not indices
    from app.utils.config import LABEL_ORDER
    teacher_str = np.array([LABEL_ORDER[int(t)] for t in teacher_pred])
    agreement = float(np.mean(np.array(fuzzy_preds) == teacher_str))
    n_rules = float(count_active_rules(rb))
    n_conds = float(count_rule_conditions(rb))
    return np.array([1.0 - agreement, n_rules, n_conds])


def environmental_selection(
    combined: np.ndarray, combined_obj: np.ndarray, pop_size: int
) -> tuple[np.ndarray, np.ndarray]:
    fronts = fast_non_dominated_sort(combined_obj)
    new_pop: list[np.ndarray] = []
    new_obj: list[np.ndarray] = []
    for front in fronts:
        if len(new_pop) + len(front) <= pop_size:
            for idx in front:
                new_pop.append(combined[idx])
                new_obj.append(combined_obj[idx])
        else:
            cd = calculate_crowding_distance(combined_obj, front)
            order = sorted(front, key=lambda i: cd[i], reverse=True)
            for idx in order[: pop_size - len(new_pop)]:
                new_pop.append(combined[idx])
                new_obj.append(combined_obj[idx])
            break
    return np.array(new_pop), np.array(new_obj)


@dataclass
class NSGA2Result:
    population: np.ndarray
    objectives: np.ndarray
    history: list[dict[str, Any]]
    pareto_indices: list[int]


def extract_pareto_front(objectives: np.ndarray) -> list[int]:
    fronts = fast_non_dominated_sort(objectives)
    return fronts[0] if fronts else []


def run_nsga2(
    *,
    rows: list[dict[str, float]],
    teacher_labels_str: np.ndarray,
    teacher_params: dict[str, np.ndarray],
    X_scaled: np.ndarray,
    pop_size: int = 30,
    generations: int = 15,
    pc: float = 0.9,
    pm: float = 0.1,
    seed: int = 42,
) -> NSGA2Result:
    rng = np.random.default_rng(seed)
    pop = initialize_population(pop_size, seed)
    objectives = np.array(
        [
            evaluate_fitness(c, rows, teacher_labels_str, teacher_params, X_scaled)
            for c in pop
        ]
    )
    history: list[dict] = []
    for gen in range(generations):
        offspring: list[np.ndarray] = []
        while len(offspring) < pop_size:
            i, j = select_parents(pop, objectives, rng)
            c1, c2 = crossover(pop[i], pop[j], rng, pc)
            offspring.append(mutate(c1, rng, pm))
            if len(offspring) < pop_size:
                offspring.append(mutate(c2, rng, pm))
        off_arr = np.array(offspring)
        off_obj = np.array(
            [
                evaluate_fitness(c, rows, teacher_labels_str, teacher_params, X_scaled)
                for c in off_arr
            ]
        )
        combined = np.vstack([pop, off_arr])
        combined_obj = np.vstack([objectives, off_obj])
        pop, objectives = environmental_selection(combined, combined_obj, pop_size)
        pareto = extract_pareto_front(objectives)
        history.append(
            {
                "generation": gen + 1,
                "paretoSize": len(pareto),
                "bestAgreement": float(1.0 - np.min(objectives[pareto, 0])) if pareto else 0.0,
            }
        )
    pareto_idx = extract_pareto_front(objectives)
    return NSGA2Result(population=pop, objectives=objectives, history=history, pareto_indices=pareto_idx)
