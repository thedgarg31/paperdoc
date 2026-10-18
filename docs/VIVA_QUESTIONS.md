# Viva Questions and Answers

Prepared answers for expected examination questions on PaperDoc.

---

## Neural network

**Q: Why use a single hidden layer?**
The maternal health risk dataset has ~1,000 rows and 6 features. A single hidden layer with 16–32 neurons has sufficient capacity for this problem, is fast to train, and avoids overfitting on a small dataset.

**Q: Explain backpropagation.**
Backpropagation computes gradients of the loss with respect to weights by applying the chain rule layer by layer from output to input. For the output layer: `dL/dz2 = (probs − one_hot(y)) / n`. For the hidden layer: gradient flows back through W2, then through the tanh derivative `(1 − tanh²(z1))`. Each gradient is used to update the corresponding weight matrix by `W = W − lr × dW`.

**Q: Why tanh activation for the hidden layer?**
Tanh is centred at zero, which helps gradient flow compared to sigmoid. For a small dataset with standardised inputs it works well. ReLU could also be used but tanh was chosen for mathematical simplicity in the documented backprop equations.

**Q: What factors affect backpropagation performance?**
Learning rate (too high → oscillation; too low → slow convergence), hidden layer size (too small → underfitting; too large → overfitting on small datasets), batch size (larger batches → smoother gradients; smaller batches → noisier but more frequent updates), weight initialisation (poor initialisation causes vanishing/exploding gradients), and number of epochs.

---

## Fuzzy inference

**Q: Why centroid defuzzification?**
Centroid (centre of mass) integrates the entire shape of the aggregated output fuzzy set. It is differentiable, widely accepted, and naturally balances the contributions of multiple simultaneously firing rules. Alternatives (height method, mean of maxima) discard information about the fuzzy set shape.

**Q: What happens when two rules fire simultaneously?**
Both rules contribute clipped output MFs. The aggregation step takes the pointwise maximum over all fired output fuzzy sets. The centroid of this combined set lies between the individual rule outputs, weighted by their activation strengths. A rule with higher activation contributes more to the final crisp output.

**Q: How does fuzzification work?**
Each crisp input value is evaluated against each linguistic term's membership function. The result is a degree of membership in [0, 1] for every (feature, term) pair. For example, SystolicBP = 138 mmHg may have 0.26 membership in "high" and 0.0 in "normal" and "low", depending on the MF parameters.

---

## Genetic algorithm and NSGA-II

**Q: Why a Pareto front rather than a single answer?**
Different deployment contexts require different trade-offs between accuracy and simplicity. A 6-rule card may be acceptable in a high-volume screening scenario; a 10-rule card may be required when high-risk recall is critical. NSGA-II produces the full efficient frontier and lets the user choose their operating point rather than encoding that decision in a weight parameter.

**Q: How does crossover work on a mixed chromosome?**
The chromosome is a flat float array containing both continuous MF parameters and discrete rule genes. Single-point crossover swaps the suffix of one chromosome with the suffix of another at a random position. Both children are immediately repaired: discrete genes are rounded to valid indices, continuous genes are clipped to physiological bounds, and MF ordering is enforced. Because the chromosome layout is fixed and repair is deterministic, decoding always yields a valid rulebook.

**Q: How does mutation work?**
For each gene in the chromosome, with probability `pm`, Gaussian noise `N(0, 1)` is added. The chromosome is then repaired. This allows the search to escape local optima while ensuring all candidates remain valid.

**Q: What does dominance mean in NSGA-II?**
Solution `a` dominates solution `b` if `a` is at least as good as `b` on all objectives and strictly better on at least one. In minimisation: `a ≤ b` component-wise and `a ≠ b`. The Pareto front is the set of solutions not dominated by any other solution.

**Q: Why track crowding distance?**
Crowding distance measures how isolated a solution is in objective space. By preferring solutions with higher crowding distance when fronts are equal rank, NSGA-II maintains a diverse spread across the Pareto front, avoiding convergence to a small cluster.

---

## Project-level

**Q: Why call this decision support rather than diagnosis?**
The system provides a risk score to support a referral decision. Diagnosis requires clinical examination, patient history, and professional judgment. Labeling it as "diagnosis support" would imply clinical validation and accuracy standards that this prototype has not met.

**Q: Why does your card score lower than the network?**
Compressing 6 continuous inputs and a learned weight matrix into 6–12 simple IF-THEN rules necessarily loses information. The Pareto front quantifies this cost honestly: every point on the curve shows exactly how much teacher agreement is sacrificed for each rule removed.

**Q: How do you prevent the GA from cheating?**
The medical sanity constraints in `evolution/constraints.py` define per-feature, per-term anchor ranges. Membership function parameters that drift outside these ranges are clipped during repair. This prevents the GA from, for example, setting "high SystolicBP" to start at 60 mmHg merely because it happens to improve teacher agreement on this dataset.

**Q: How do you handle small dataset risk (overfitting)?**
Stratified splits ensure each class is proportionally represented. Preprocessing is fitted on the training split only. Validation loss monitors overfitting during training. Test results are reported once after all hyperparameter decisions are fixed. NSGA-II uses train+validation data; the test set is never used during evolution.
