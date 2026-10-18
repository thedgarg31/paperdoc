import numpy as np

from app.evolution.nsga2 import dominates, fast_non_dominated_sort, calculate_crowding_distance
from app.evolution.chromosome import repair_chromosome, decode_chromosome, initialize_population


def test_dominance():
    a = np.array([1.0, 2.0, 3.0])
    b = np.array([2.0, 3.0, 4.0])
    assert dominates(a, b)
    assert not dominates(b, a)


def test_non_dominated_front():
    obj = np.array([[1, 3], [2, 2], [3, 1], [2, 3]])
    fronts = fast_non_dominated_sort(obj)
    assert 0 in fronts[0]


def test_crowding_distance_inf_endpoints():
    obj = np.array([[1, 5], [2, 4], [3, 3], [4, 2], [5, 1]], dtype=float)
    front = list(range(5))
    cd = calculate_crowding_distance(obj, front)
    assert cd[0] == np.inf
    assert cd[4] == np.inf


def test_decode_valid_rulebook():
    pop = initialize_population(3, seed=1)
    rb = decode_chromosome(repair_chromosome(pop[0]))
    assert "rules" in rb and len(rb["rules"]) > 0
