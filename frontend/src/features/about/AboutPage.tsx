import { Card } from "../../components/Card";
import { Info, Code2, Users, AlertTriangle, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const WORKFLOW = [
  { step: "1", title: "Validate & Split", body: "Load maternal health CSV → stratified 70/15/15 split → z-score normalisation fitted on train only (no leakage)." },
  { step: "2", title: "Train Teacher", body: "NumPy feedforward network (6→hidden→3): forward pass, cross-entropy loss, backprop, SGD mini-batches. No ML libraries." },
  { step: "3", title: "Fuzzy Student", body: "Mamdani inference: triangular/trapezoidal MFs → fuzzify → AND-min rule activation → max aggregation → centroid defuzzify → class." },
  { step: "4", title: "NSGA-II Evolution", body: "Chromosome = MF params + rule bits. Three objectives: disagreement, active rules, active conditions. Produces Pareto front." },
  { step: "5", title: "Evaluate", body: "Teacher vs student agreement, high-risk recall, false-negative count, disagreement analysis, robustness noise test." },
  { step: "6", title: "Export Card", body: "Selected Pareto candidate → one-page ReportLab PDF in English or Hindi. Printable, works offline — no phone, no internet." },
];

export default function AboutPage() {
  return (
    <div className="space-y-6 max-w-3xl page-enter">
      <div className="page-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center">
            <Info size={20} className="text-slate-600" />
          </div>
          <div>
            <h1 className="section-title">About PaperDoc</h1>
            <p className="text-sm text-slate-500 mt-0.5">Soft Computing and Applications coursework — educational research prototype</p>
          </div>
        </div>
      </div>

      <Card title="Problem Statement">
        <p className="text-sm text-slate-700 leading-relaxed">
          Millions of community health workers have no reliable internet or device access. Existing AI tools require a phone and a data plan. PaperDoc turns a neural network into a printable A4 card that works with pen and paper — <span className="font-medium text-navy">no battery, no connectivity, no cost to deploy.</span>
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <p className="font-semibold text-navy mb-1">The pitch</p>
            <p className="text-xs text-slate-600">A Pareto curve showing how much accuracy each rule buys — not just one accuracy number.</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <p className="font-semibold text-navy mb-1">The output</p>
            <p className="text-xs text-slate-600">A printable card with IF-THEN rules a health worker can apply without any technology.</p>
          </div>
        </div>
      </Card>

      <Card title="System Workflow" action={<Code2 size={16} className="text-slate-400" />}>
        <div className="space-y-3 mt-1">
          {WORKFLOW.map(({ step, title, body }) => (
            <div key={step} className="flex gap-4">
              <div className="w-6 h-6 bg-navy rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0 mt-0.5">{step}</div>
              <div>
                <p className="text-sm font-semibold text-navy">{title}</p>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Team" action={<Users size={16} className="text-slate-400" />}>
        <div className="space-y-4">
          {[
            { name: "Daksh Garg", initials: "DG", color: "bg-violet-100 text-violet-700", role: "Fuzzy Engine, Full-Stack, PDF Cards", areas: ["Triangular/trapezoidal MFs", "Mamdani inference pipeline", "React frontend (all 10 pages)", "Express API + MongoDB", "PDF card generation (EN/HI)"] },
            { name: "Shriya Dwivedi", initials: "SD", color: "bg-blue-100 text-blue-700", role: "Dataset, Preprocessing, Teacher Network", areas: ["Column normalisation & validation", "Stratified splits (no leakage)", "NumPy neural network from scratch", "Backpropagation & SGD", "All classification metrics"] },
            { name: "Anant Arora", initials: "AA", color: "bg-teal-100 text-teal-700", role: "NSGA-II, Chromosome, Evaluation", areas: ["Chromosome encoding (MF + rule bits)", "Fast non-dominated sorting", "Crowding distance & tournament selection", "Medical sanity constraints", "Disagreement & robustness analysis"] },
          ].map(({ name, initials, color, role, areas }) => (
            <div key={name} className="flex gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className={`w-10 h-10 ${color} rounded-full flex items-center justify-center text-sm font-bold shrink-0`}>{initials}</div>
              <div>
                <p className="font-semibold text-navy text-sm">{name}</p>
                <p className="text-xs text-slate-500 mb-2">{role}</p>
                <div className="flex flex-wrap gap-1.5">
                  {areas.map(a => <span key={a} className="text-[10px] bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{a}</span>)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Algorithm Notes" action={<Code2 size={16} className="text-slate-400" />}>
        <ul className="space-y-2 text-sm text-slate-600">
          {[
            "Neural network — NumPy only. No TensorFlow, PyTorch, or scikit-learn.",
            "Fuzzy engine — implemented from scratch. No scikit-fuzzy.",
            "NSGA-II — implemented from scratch. No DEAP or pymoo.",
            "Libraries used only for data loading, plotting, API serving, and PDF rendering.",
          ].map(item => (
            <li key={item} className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 bg-accent rounded-full mt-1.5 shrink-0" />
              {item}
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Limitations & Disclaimer">
        <div className="flex items-start gap-3 mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl">
          <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800 leading-relaxed">
            <strong>Educational research prototype.</strong> Not clinically validated. Never use the generated card as the sole basis for a clinical decision. All referral decisions must involve a qualified health worker.
          </p>
        </div>
        <ul className="space-y-2 text-xs text-slate-600">
          {[
            "Teacher-student agreement measures distillation fidelity, not independent clinical accuracy",
            "Medical sanity constraints are provisional engineering bounds, not clinical thresholds",
            "Hindi PDF requires an optional Devanagari font file (NotoSansDevanagari-Regular.ttf)",
            "Robustness test uses synthetic Gaussian noise — not proof of real device robustness",
          ].map(item => (
            <li key={item} className="flex items-start gap-2">
              <span className="w-1 h-1 bg-slate-400 rounded-full mt-1.5 shrink-0" />
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-4 pt-4 border-t border-slate-100">
          <Link to="/" className="text-xs text-accent font-medium flex items-center gap-1 hover:text-accent-dark">
            <ArrowRight size={12} /> Back to Dashboard
          </Link>
        </div>
      </Card>
    </div>
  );
}
