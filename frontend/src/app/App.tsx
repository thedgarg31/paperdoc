import { Routes, Route, NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Database, BrainCircuit, Layers, GitBranch,
  AlertTriangle, Shield, FileText, FlaskConical, Info,
  Activity, ChevronRight, type LucideIcon,
} from "lucide-react";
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

const nav: Array<{
  path: string;
  label: string;
  icon: LucideIcon;
  group: string;
}> = [
  { path: "/",              label: "Dashboard",      icon: LayoutDashboard, group: "Overview" },
  { path: "/dataset",       label: "Dataset",        icon: Database,        group: "Workflow" },
  { path: "/teacher",       label: "Teacher Model",  icon: BrainCircuit,    group: "Workflow" },
  { path: "/fuzzy",         label: "Fuzzy Engine",   icon: Layers,          group: "Workflow" },
  { path: "/evolution",     label: "Evolution Lab",  icon: GitBranch,       group: "Workflow" },
  { path: "/disagreements", label: "Disagreements",  icon: AlertTriangle,   group: "Analysis" },
  { path: "/robustness",    label: "Robustness",     icon: Shield,          group: "Analysis" },
  { path: "/card",          label: "Printable Card", icon: FileText,        group: "Export" },
  { path: "/experiments",   label: "Experiments",    icon: FlaskConical,    group: "History" },
  { path: "/about",         label: "About",          icon: Info,            group: "Info" },
];

const groups = ["Overview", "Workflow", "Analysis", "Export", "History", "Info"] as const;

function NavItem({
  path,
  label,
  icon: Icon,
  exact,
}: {
  path: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}) {
  return (
    <NavLink
      to={path}
      end={exact}
      className={({ isActive }) =>
        [
          "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
          isActive
            ? "bg-white/10 text-white nav-active-glow"
            : "text-slate-400 hover:text-slate-200 hover:bg-white/5",
        ].join(" ")
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            size={16}
            strokeWidth={isActive ? 2.5 : 2}
            className={isActive ? "text-accent-light" : "text-slate-500"}
          />
          <span className="flex-1 leading-none">{label}</span>
          {isActive && <ChevronRight size={12} className="text-accent-light opacity-60" />}
        </>
      )}
    </NavLink>
  );
}

export default function App() {
  const location = useLocation();

  const pageLabel =
    location.pathname === "/"
      ? "Dashboard"
      : location.pathname
          .replace(/^\//, "")
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");

  return (
    <div className="min-h-screen flex bg-surface">
      <aside className="w-64 bg-navy flex flex-col shrink-0 fixed h-full z-20 shadow-xl">
        <div className="px-5 pt-6 pb-5 border-b border-white/10">
          <NavLink to="/" className="flex items-center gap-3" end>
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
              <Activity size={16} className="text-white" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-white font-semibold text-base tracking-tight leading-tight">
                PaperDoc
              </h1>
              <p className="text-slate-400 text-[10px]">Maternal Health AI</p>
            </div>
          </NavLink>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto" aria-label="Main">
          {groups.map((group) => {
            const items = nav.filter((n) => n.group === group);
            if (!items.length) return null;
            return (
              <div key={group}>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest px-3 mb-1">
                  {group}
                </p>
                <div className="space-y-0.5">
                  {items.map((item) => (
                    <NavItem
                      key={item.path}
                      path={item.path}
                      label={item.label}
                      icon={item.icon}
                      exact={item.path === "/"}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="px-4 py-4 border-t border-white/10">
          <div className="bg-white/5 rounded-lg p-3">
            <p className="text-[10px] text-slate-400 leading-relaxed">
              ⚕️ Decision support only.
              <br />
              Not for diagnosis. Research prototype.
            </p>
          </div>
        </div>
      </aside>

      <main className="flex-1 ml-64 min-h-screen flex flex-col">
        <header className="bg-white border-b border-slate-100 sticky top-0 z-10 px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <NavLink to="/" className="text-slate-400 hover:text-navy transition-colors">
              PaperDoc
            </NavLink>
            <ChevronRight size={14} className="text-slate-300" />
            <span className="text-navy font-medium">{pageLabel}</span>
          </div>
          <span className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full font-medium">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            Live
          </span>
        </header>

        <div className="flex-1 p-8">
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
            <Route path="*" element={<DashboardPage />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
