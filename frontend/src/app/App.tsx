import { Routes, Route, NavLink } from "react-router-dom";
import DashboardPage from "../features/dashboard/DashboardPage";
import DatasetPage from "../features/dataset/DatasetPage";
import TeacherPage from "../features/teacher/TeacherPage";
import FuzzyPage from "../features/fuzzy/FuzzyPage";
import EvolutionPage from "../features/evolution/EvolutionPage";
import DisagreementsPage from "../features/disagreements/DisagreementsPage";
import RobustnessPage from "../features/robustness/RobustnessPage";
import PrintableCardPage from "../features/printable-card/PrintableCardPage";
import ExperimentsPage from "../features/experiments/ExperimentsPage";
import AboutPage from "../features/about/AboutPage";

const nav = [
  ["", "Dashboard"],
  ["dataset", "Dataset"],
  ["teacher", "Teacher"],
  ["fuzzy", "Fuzzy"],
  ["evolution", "Evolution"],
  ["disagreements", "Disagreements"],
  ["robustness", "Robustness"],
  ["card", "Printable Card"],
  ["experiments", "Experiments"],
  ["about", "About"],
] as const;

export default function App() {
  return (
    <div className="min-h-screen flex">
      <aside className="w-64 bg-navy text-slate-100 p-4 shrink-0">
        <h1 className="text-lg font-semibold tracking-tight">PaperDoc</h1>
        <p className="text-xs text-slate-300 mt-1 mb-6">Referral decision support (research)</p>
        <nav className="space-y-1">
          {nav.map(([path, label]) => (
            <NavLink
              key={path}
              to={path ? `/${path}` : "/"}
              end={path === ""}
              className={({ isActive }) =>
                `block rounded px-3 py-2 text-sm ${isActive ? "bg-accent text-white" : "hover:bg-navy-light"}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <p className="text-[10px] text-slate-400 mt-8 leading-snug">
          Not for diagnosis. Seek qualified health workers for clinical decisions.
        </p>
      </aside>
      <main className="flex-1 p-6 md:p-8 overflow-auto">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/dataset" element={<DatasetPage />} />
          <Route path="/teacher" element={<TeacherPage />} />
          <Route path="/fuzzy" element={<FuzzyPage />} />
          <Route path="/evolution" element={<EvolutionPage />} />
          <Route path="/disagreements" element={<DisagreementsPage />} />
          <Route path="/robustness" element={<RobustnessPage />} />
          <Route path="/card" element={<PrintableCardPage />} />
          <Route path="/experiments" element={<ExperimentsPage />} />
          <Route path="/about" element={<AboutPage />} />
        </Routes>
      </main>
    </div>
  );
}
