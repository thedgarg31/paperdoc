# NSGA-II — Non-dominated Sorting Genetic Algorithm II

**Owner:** Anant Arora

## Purpose

NSGA-II is a multi-objective evolutionary algorithm. It evolves a population of fuzzy rulebooks to simultaneously optimise three conflicting objectives, producing a Pareto frontier rather than a single answer.

---

## Why multi-objective?

A single weighted sum would require deciding in advance how much rule simplicity is worth per unit of teacher agreement. Different use cases need different trade-offs. NSGA-II returns the full Pareto front and lets the user choose their operating point.

---

## Objectives (all minimised)

| Objective | Formula | Meaning |
|-----------|---------|---------|
| Disagreement | `1 − agreement(fuzzy, teacher)` | Fraction of cases where fuzzy and teacher differ |
| Active rules | `count_active_rules(rulebook)` | Number of enabled rules |
| Active conditions | `count_rule_conditions(rulebook)` | Total antecedent conditions across enabled rules |

All three are expressed as minimisation objectives so dominance comparisons are uniform: `a` dominates `b` iff `a[i] ≤ b[i]` for all objectives and `a[i] < b[i]` for at least one.

---

## Algorithm

```
Initialise population P of size N
Evaluate objectives for each individual
For g = 1 to G:
    Q = generate offspring from P (selection, crossover, mutation)
    R = P ∪ Q  (combined population, size 2N)
    Fronts = fast_non_dominated_sort(R)
    P_new = []
    for front in Fronts:
        if |P_new| + |front| ≤ N:
            P_new += front
        else:
            crowding_distance = calculate_crowding_distance(front)
            sort front by crowding distance (descending)
            P_new += front[ : N − |P_new| ]
            break
    P = P_new
Return extract_pareto_front(P)
```

---

## Fast non-dominated sorting

For each individual `p`, compute:
- `S_p`: set of individuals that `p` dominates
- `n_p`: number of individuals that dominate `p`

`p` is in front 1 if `n_p = 0`. Subsequent fronts are found by removing front 1 from the dominance counts. Complexity: O(MN²) where M is the number of objectives and N is population size.

---

## Crowding distance

Crowding distance measures how isolated an individual is in objective space. Endpoints of each front get infinite distance. For intermediate individuals:

```
cd[i] += (f[sorted[j+1]] − f[sorted[j−1]]) / (f_max − f_min)
```

summed over all objectives. Higher crowding distance = more isolated = preferred during selection to maintain diversity.

---

## Selection (binary tournament)

Two individuals are drawn at random. The winner is the one with lower front rank. If tied on rank, the one with higher crowding distance wins (better diversity).

---

## Crossover (single-point)

For each pair of parents, with probability `pc`:
- Choose a random crossover point `k` in `[1, L-1]` where `L` = chromosome length.
- Child 1 = `parent1[:k] + parent2[k:]`
- Child 2 = `parent2[:k] + parent1[k:]`
- Both children are repaired.

---

## Mutation (uniform real)

For each gene, with probability `pm`, add Gaussian noise `N(0, 1.0)` and repair.

The repair function (`repair_chromosome`) enforces:
- MF parameter ordering (`a ≤ b ≤ c`)
- Feature-specific bounds from `constraints.py`
- Valid rule component ranges (feature index, term index, consequent index)

---

## Medical sanity constraints

MF parameters are kept within the term anchor ranges in `evolution/constraints.py`. These are provisional engineering bounds derived from plausible physiological ranges. They prevent the GA from discovering degenerate rulebooks that score well on teacher agreement but use clinically nonsensical membership functions.

**These bounds are not clinically authoritative.** They are labeled as provisional and require expert review before any clinical use.

---

## Chromosome encoding

See `docs/GENETIC_ALGORITHM.md` for the chromosome layout.

---

## Implementation functions

| Function | Purpose |
|----------|---------|
| `dominates(a, b)` | Returns True if `a` dominates `b` (minimisation) |
| `fast_non_dominated_sort(objectives)` | Returns list of fronts (each a list of indices) |
| `calculate_crowding_distance(objectives, front)` | Returns distance array |
| `select_parents(pop, objectives, rng)` | Binary tournament selection |
| `crossover(p1, p2, rng, pc)` | Single-point crossover with repair |
| `mutate(chrom, rng, pm)` | Per-gene Gaussian mutation with repair |
| `environmental_selection(combined, combined_obj, N)` | NSGA-II survivor selection |
| `run_nsga2(…)` | Main loop, returns `NSGA2Result` |
| `extract_pareto_front(objectives)` | Returns indices in front 1 |

---

## Viva questions

**Why Pareto rather than one answer?**
Because the trade-off between accuracy and simplicity depends on context. In resource-constrained settings a 6-rule card may be acceptable if it retains 85% agreement; in higher-stakes settings a 10-rule card at 92% may be required. The Pareto front surfaces all defensible operating points.

**How does crossover work on a mixed chromosome?**
The chromosome is a flat float array. Single-point crossover at any gene index produces two children that are both repaired. Repair restores MF ordering and valid discrete indices. This works because the chromosome is laid out in segments (MF params first, then rule genes), so crossover within a segment exchanges partial MF or rule information, while crossover at a segment boundary exchanges entire feature or rule blocks.

**What happens if mutation creates invalid MF parameters?**
`repair_chromosome` is called after every mutation. It sorts MF parameters, clips to feature bounds, and rounds discrete gene values to valid indices. Chromosomes that cannot be repaired within bounds are clamped.
