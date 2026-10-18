import { Card } from "../../components/Card";

const ALGO_STEPS = [
  ["1. Validate & split", "Load maternal health CSV → stratified 70/15/15 split → z-score normalisation fitted on train only."],
  ["2. Train teacher", "NumPy feedforward network (6→hidden→3): forward pass, cross-entropy loss, backprop, SGD mini-batches."],
  ["3. Fuzzy student", "Mamdani inference: triangular/trapezoidal MFs → fuzzify → AND-min rule activation → max aggregation → centroid defuzzify → class."],
  ["4. NSGA-II", "Chromosome encodes MF params + rule activation bits. Three objectives: disagreement, active rules, active conditions. Produces Pareto front."],
  ["5. Evaluate", "Teacher vs student agreement, high-risk recall, false-negative count, disagreement analysis, robustness noise test."],
  ["6. Export card", "Selected Pareto candidate → one-page ReportLab PDF in English or Hindi. Printable, works offline."],
];

export default function AboutPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <header>
        <h1 className="text-2xl font-semibold text-navy">About PaperDoc</h1>
        <p className="text-sm text-slate-600 mt-1">
          Educational research prototype — Soft Computing and Applications coursework.
        </p>
      </header>

      <Card title="Problem">
        <p className="text-sm text-slate-700">
          Millions of community health workers have no reliable internet or device access. Existing
          AI tools require a phone and a data plan. PaperDoc turns a neural network into a printable
          A4 card that works with pen and paper.
        </p>
      </Card>

      <Card title="System workflow">
        <ol className="space-y-3">
          {ALGO_STEPS.map(([title, desc]) => (
            <li key={title} className="text-sm">
              <span className="font-semibold text-navy">{title}</span>
              <span className="text-slate-600"> — {desc}</span>
            </li>
          ))}
        </ol>
      </Card>

      <Card title="Team — initial ownership">
        <ul className="space-y-3 text-sm">
          <li>
            <strong>Daksh Garg</strong>
            <br />
            <span className="text-slate-600">
              Fuzzy inference engine (membership functions, inference pipeline, centroid defuzzification),
              React frontend, Express API, MongoDB persistence, PDF card generation, integration.
            </span>
          </li>
          <li>
            <strong>Shriya Dwivedi</strong>
            <br />
            <span className="text-slate-600">
              Dataset sourcing and provenance, preprocessing pipeline, teacher neural network (NumPy),
              backpropagation, hyperparameter experiments, evaluation metrics.
            </span>
          </li>
          <li>
            <strong>Anant Arora</strong>
            <br />
            <span className="text-slate-600">
              Chromosome encoding, NSGA-II (non-dominated sorting, crowding distance, selection,
              crossover, mutation), medical sanity constraints, disagreement analysis, robustness testing.
            </span>
          </li>
        </ul>
      </Card>

      <Card title="Algorithm implementation notes">
        <ul className="text-sm text-slate-600 list-disc list-inside space-y-1">
          <li>Neural network implemented with NumPy only (no TensorFlow, PyTorch, or sklearn)</li>
          <li>Fuzzy engine implemented from scratch (no scikit-fuzzy)</li>
          <li>NSGA-II implemented from scratch (no DEAP or pymoo)</li>
          <li>Libraries used only for data loading, plotting, serving, and PDF rendering</li>
        </ul>
      </Card>

      <Card title="Limitations and disclaimer">
        <ul className="text-sm text-slate-600 list-disc list-inside space-y-1">
          <li>Educational research prototype — not clinically validated</li>
          <li>Teacher-student agreement is distillation fidelity, not independent clinical accuracy</li>
          <li>Medical sanity constraints are provisional engineering bounds, not clinical thresholds</li>
          <li>Hindi PDF requires an optional Devanagari font file</li>
          <li>Never use the generated card as the sole basis for a clinical decision</li>
        </ul>
        <p className="text-xs text-slate-400 mt-3">
          All referral decisions should involve a qualified health worker. This tool is for
          decision support only.
        </p>
      </Card>
    </div>
  );
}
