import { Suspense, lazy, useEffect, useState, type ComponentType, type ReactNode } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ViewTransition } from "./components/ViewTransition";
import { getServices } from "./api";
import { LangProvider, useLangState } from "./i18n";
import { IconActivity, IconBarChart, IconClock, IconDatabase, IconFingerprint, IconPieChart, IconSearch, IconServer, IconSparkle, IconTerminal, IconZap } from "./icons";

type PageProps = { setLoading: (loading: boolean) => void };

// Each tab is a file of its own, downloaded when it is first opened.
function page<Name extends string>(load: () => Promise<Record<Name, ComponentType<PageProps>>>, name: Name) {
  return lazy(async () => ({ default: (await load())[name] }));
}
const ResourcesPage = page(() => import("./pages/ResourcesPage"), "ResourcesPage");
const AiStatsPage = page(() => import("./pages/AiStatsPage"), "AiStatsPage");
const LedgerPage = page(() => import("./pages/LedgerPage"), "LedgerPage");
const ModelRunsPage = page(() => import("./pages/ModelRunsPage"), "ModelRunsPage");
const PersonalStatsPage = page(() => import("./pages/PersonalStatsPage"), "PersonalStatsPage");
const SearchPage = page(() => import("./pages/SearchPage"), "SearchPage");
const ServicesPage = page(() => import("./pages/ServicesPage"), "ServicesPage");
const StoryPage = page(() => import("./pages/StoryPage"), "StoryPage");
const WorkImpactPage = page(() => import("./pages/WorkImpactPage"), "WorkImpactPage");
const IdentitiesPage = page(() => import("./pages/IdentitiesPage"), "IdentitiesPage");
const TimelineEvolutionPage = page(() => import("./pages/TimelineEvolutionPage"), "TimelineEvolutionPage");

const copy = {
  en: { story: "The Story", timeline: "Evolution Timeline", workImpact: "Work Impact", personalStats: "Personal Stats", aiStats: "AI Stats", modelRuns: "Model Runs", identities: "Identities", ledger: "The Ledger", search: "Search", services: "Services", resources: "Resources", status: "System status", online: "API online", degraded: "API degraded", language: "Language" },
  qc: { story: "Le Récit", timeline: "Ligne temporelle", workImpact: "Impact du travail", personalStats: "Stats personnelles", aiStats: "Stats IA", modelRuns: "Exécutions", identities: "Identités", ledger: "Le Registre", search: "Recherche", services: "Services", resources: "Ressources", status: "Etat du systeme", online: "API en ligne", degraded: "API degradee", language: "Langue" },
};
const nav: Array<{ to: string; label: keyof typeof copy.en; icon: ReactNode }> = [
  { to: "/story", label: "story", icon: <IconSparkle /> },
  { to: "/timeline", label: "timeline", icon: <IconClock /> },
  { to: "/work-impact", label: "workImpact", icon: <IconBarChart /> },
  { to: "/personal-stats", label: "personalStats", icon: <IconActivity /> },
  { to: "/ai-stats", label: "aiStats", icon: <IconTerminal /> },
  { to: "/model-runs", label: "modelRuns", icon: <IconZap /> },
  { to: "/identities", label: "identities", icon: <IconFingerprint /> },
  { to: "/ledger", label: "ledger", icon: <IconDatabase /> },
  { to: "/search", label: "search", icon: <IconSearch /> },
  { to: "/services", label: "services", icon: <IconServer /> },
  { to: "/resources", label: "resources", icon: <IconPieChart /> },
];

function Logo() {
  return <img src="/logo-256.webp" alt="Vault Monitor Logo" className="w-full h-full object-contain" />;
}

function Shell() {
  const [lang, setLang] = useLangState();
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("vault-monitor-sidebar-collapsed") === "1");
  const [pageLoading, setPageLoading] = useState(true);
  const t = copy[lang];
  const location = useLocation();
  const navLabel = t[nav.find((item) => item.to === location.pathname)?.label ?? "workImpact"];
  useEffect(() => {
    const controller = new AbortController();
    getServices(controller.signal).then(() => setApiOnline(true)).catch((reason: Error) => reason.name !== "AbortError" && setApiOnline(false));
    return () => controller.abort();
  }, []);
  useEffect(() => {
    localStorage.setItem("vault-monitor-sidebar-collapsed", collapsed ? "1" : "0");
  }, [collapsed]);
  useEffect(() => {
    setPageLoading(true);
  }, [location.pathname]);
  return <div className={`app-shell ${collapsed ? "collapsed" : ""}`}>
    <aside className="warm-rail vwsq-warm-rail">
      <div className="warm-rail-inner">
        <div className="brand-block">
          <div className="brand-mark"><Logo /></div>
          <div className="brand-text" title="VaultWares' Advanced Unified Ledger Telemetry Monitor"><strong>V.A.U.L.T. Monitor</strong></div>
          <button className="collapse-toggle" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle Sidebar" title="Toggle Sidebar">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={collapsed ? "M9 18l6-6-6-6" : "M15 18l-6-6 6-6"} /></svg>
          </button>
        </div>

        <div className="rail-header">
          <div className="rail-label">Command deck</div>
          <div className="rail-status" title={apiOnline === false ? t.degraded : t.online}>
            <div className="rail-status-line">
              <span className={`status-led ${apiOnline === true ? "healthy" : apiOnline === false ? "offline" : "stale"}`} />
              <strong>{apiOnline === false ? t.degraded : t.online}</strong>
            </div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Main navigation">{nav.map((item) => <NavLink key={item.to} to={item.to} className={({ isActive }) => isActive ? "active" : ""} title={t[item.label]}><span>{item.icon}</span><span>{t[item.label]}</span></NavLink>)}</nav>
        <div className="locale-toggle" aria-label={t.language}><button className={lang === "en" ? "active" : ""} onClick={() => setLang("en")}>EN</button><button className={lang === "qc" ? "active" : ""} onClick={() => setLang("qc")}>QC</button></div>
      </div>
    </aside>
    <section className="monitor-stage vwsq-console-shell">
      <ViewTransition token={location.pathname} label={navLabel} loading={pageLoading} />
      <Suspense fallback={null}>
      <Routes>
        <Route path="/story" element={<StoryPage setLoading={setPageLoading} />} />
        <Route path="/timeline" element={<TimelineEvolutionPage setLoading={setPageLoading} />} />
        <Route path="/work-impact" element={<WorkImpactPage setLoading={setPageLoading} />} />
        <Route path="/personal-stats" element={<PersonalStatsPage setLoading={setPageLoading} />} />
        <Route path="/ai-stats" element={<AiStatsPage setLoading={setPageLoading} />} />
        <Route path="/model-runs" element={<ModelRunsPage setLoading={setPageLoading} />} />
        <Route path="/identities" element={<IdentitiesPage setLoading={setPageLoading} />} />
        <Route path="/ledger" element={<LedgerPage setLoading={setPageLoading} />} />
        <Route path="/search" element={<SearchPage setLoading={setPageLoading} />} />
        <Route path="/services" element={<ServicesPage setLoading={setPageLoading} />} />
        <Route path="/resources" element={<ResourcesPage setLoading={setPageLoading} />} />
        <Route path="/" element={<Navigate replace to="/work-impact" />} />
        <Route path="/health" element={<Navigate replace to="/services" />} />
        <Route path="/agents" element={<Navigate replace to="/ledger" />} />
        <Route path="/logs" element={<Navigate replace to="/services" />} />
        <Route path="*" element={<Navigate replace to="/work-impact" />} />
      </Routes>
      </Suspense>
    </section>
  </div>;
}

export default function App() {
  return <LangProvider><Shell /></LangProvider>;
}
