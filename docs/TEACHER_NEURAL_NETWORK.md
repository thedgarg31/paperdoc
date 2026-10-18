# Teacher Neural Network

## Purpose

The teacher is a multiclass feedforward neural network trained on the maternal health risk dataset. It acts as the reference model whose decisions the fuzzy student tries to imitate.

**Important:** The teacher is the reference for distillation fidelity, not an independently clinically validated predictor. Teacher-student agreement measures how faithfully the fuzzy rulebook imitates the teacher, not how accurately the rulebook predicts health outcomes independently.

---

## Architecture

```
Input layer:  6 features (z-score normalised)
         ↓
Hidden layer: n_hidden neurons, tanh activation
         ↓
Output layer: 3 neurons, softmax activation
         ↓
Classes: [low risk, mid risk, high risk]
```

One hidden layer is sufficient for this dataset (~1,000 rows, 6 features, 3 classes).

---

## Implementation — `ml-service/app/teacher/network.py`

### Weight initialisation

Xavier initialisation for tanh activation:

```
W ~ N(0, sqrt(2 / n_in))
b = 0
```

### Forward pass

```
z1 = X @ W1 + b1
a1 = tanh(z1)
z2 = a1 @ W2 + b2
probs = softmax(z2)
```

Numerically stable softmax subtracts the row maximum before exponentiation.

### Loss

Multiclass cross-entropy:

```
L = -mean( log( probs[i, y[i]] ) )
```

A small epsilon (1e-12) prevents log(0).

### Backpropagation

```
dz2 = probs.copy(); dz2[arange(n), y] -= 1; dz2 /= n
dW2 = a1.T @ dz2
db2 = sum(dz2, axis=0)
da1 = dz2 @ W2.T
dz1 = da1 * (1 - tanh(z1)^2)          # tanh derivative
dW1 = X.T @ dz1
db1 = sum(dz1, axis=0)
```

### Parameter update (SGD with mini-batches)

```
W = W - lr * dW
b = b - lr * db
```

Mini-batch size defaults to 32. Batches are shuffled each epoch with a seeded RNG.

---

## Functions

| Function | Signature | Purpose |
|----------|-----------|---------|
| `initialize_parameters` | `(n_input, n_hidden, n_output, seed)` | Xavier init, returns `{W1,b1,W2,b2}` |
| `forward_pass` | `(X, params)` | Returns `(probs, cache)` |
| `compute_loss` | `(probs, y)` | Cross-entropy scalar |
| `backward_pass` | `(cache, y, params)` | Returns gradient dict |
| `update_parameters` | `(params, grads, lr)` | SGD step, returns new params |
| `train_model` | `(X_train,y_train,X_val,y_val,…)` | Full training loop, returns `(params, history)` |
| `predict_proba` | `(X, params)` | Softmax probabilities |
| `predict` | `(X, params)` | Argmax class indices |
| `save_model` | `(path, params, meta)` | JSON serialisation |
| `load_model` | `(path)` | Returns `(params, meta)` |

---

## Hyperparameter experiment

Study the effect of learning rate and hidden-layer size:

| Config | lr | hidden | train_loss (final) | val_loss (final) | test accuracy |
|--------|----|--------|--------------------|-----------------|---------------|
| A | 0.01 | 8 | — | — | — |
| B | 0.05 | 16 | — | — | — |
| C | 0.10 | 32 | — | — | — |

*(Fill with actual numbers after running `scripts/run_experiment.py`.)*

Hyperparameters must be selected on validation loss. Test-set results are reported once, after the final configuration is fixed.

---

## Evaluation metrics

Measured on the held-out test split:

- Accuracy
- Macro precision, recall, F1
- Confusion matrix (3 × 3)
- High-risk recall (class 2)
- High-risk false negatives

High-risk recall is the primary safety metric. A model that misses true high-risk cases poses greater harm than one that over-refers.

---

## Serialisation format

```json
{
  "meta": {
    "runId": "...",
    "hiddenSize": 16,
    "learningRate": 0.05,
    "epochs": 150,
    "seed": 42,
    "preprocess": { "feature_means": [...], "feature_stds": [...], ... }
  },
  "W1": [[...]],
  "b1": [[...]],
  "W2": [[...]],
  "b2": [[...]]
}
```

The preprocessing state is embedded in the artifact so the model can be reloaded without the original split files.
