import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { searchEvents } from "../api";
import { buildSearchParams, sortSearchResults } from "../features/search/model";
import { getKnownCanonicalProjects, initAliases } from "../features/work-impact/lib/aliases";
import { useLangState, type Lang } from "../i18n";
import type { SearchResult } from "../types";

const copy = {
  en: {
    title: "Cross-ledger search",
    subtitle: "Bounded, submit-driven search across Agent Ledger and Health Ledger.",
    query: "Query",
    queryPlaceholder: "summary, kind, actor, commands, files, plan, runtime...",
    source: "Source",
    sourceAll: "All",
    sourceAgentLedger: "Agent Ledger",
    sourceHealthLedger: "Health Ledger",
    date: "Date",
    search: "Search",
    searching: "Searching...",
    noResults: "No results",
    unknownTime: "unknown time",
    event: "event",
    advancedFilters: "Advanced Filters",
    filterLabels: {
      project: "project",
      kind: "kind",
      model: "model",
      tool: "tool",
      mcp_server: "mcp server",
      service: "service",
      run: "run",
      event: "event",
      ok: "ok",
    } as Record<string, string>,
  },
  qc: {
    title: "Recherche multi-registres",
    subtitle: "Recherche bornee et lancee sur demande dans le Registre d agents et le Registre de sante.",
    query: "Requete",
    queryPlaceholder: "resume, type, acteur, commandes, fichiers, plan, runtime...",
    source: "Source",
    sourceAll: "Tous",
    sourceAgentLedger: "Registre d agents",
    sourceHealthLedger: "Registre de sante",
    date: "Date",
    search: "Rechercher",
    searching: "Recherche en cours...",
    noResults: "Aucun resultat",
    unknownTime: "heure inconnue",
    event: "evenement",
    advancedFilters: "Filtres avancés",
    filterLabels: {
      project: "projet",
      kind: "type",
      model: "modele",
      tool: "outil",
      mcp_server: "serveur mcp",
      service: "service",
      run: "execution",
      event: "evenement",
      ok: "ok",
    } as Record<string, string>,
  },
} satisfies Record<Lang, Record<string, unknown>>;

const SEARCH_PAGE_SIZE = 100;

export function SearchPage({ setLoading: setLoadingProp }: { setLoading: (loading: boolean) => void }) {
  const [lang] = useLangState();
  const t = copy[lang];
  const [params, setParams] = useSearchParams();
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const activeRequest = useRef<AbortController | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [projects, setProjects] = useState<string[]>(() => getKnownCanonicalProjects());

  // Sync project dropdown with canonical aliased project list (BUILTIN_ALIASES + /projects/aliases)
  useEffect(() => {
    const controller = new AbortController();
    const apiBase = (import.meta.env.VITE_MONITOR_API_BASE ?? "https://api.vaultwares.ca").replace(/\/$/, "");
    initAliases(apiBase, controller.signal)
      .then(() => setProjects(getKnownCanonicalProjects()))
      .catch(() => setProjects(getKnownCanonicalProjects()));
    return () => controller.abort();
  }, []);

  const defaultStartDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  }, []);

  const defaultEndDate = useMemo(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  }, []);

  // Redirect/set default parameters on initial visit
  useEffect(() => {
    if (![...params.keys()].length) {
      setParams({
        source: "agent-ledger",
        start_date: defaultStartDate,
        end_date: defaultEndDate
      });
    }
  }, [params, setParams, defaultStartDate, defaultEndDate]);

  useEffect(() => {
    setLoadingProp(loading);
  }, [loading, setLoadingProp]);

  useEffect(() => {
    if (![...params.keys()].length) {
      setLoadingProp(false);
      return;
    }
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    setError("");
    const pagedParams = new URLSearchParams(params);
    pagedParams.set("limit", String(SEARCH_PAGE_SIZE));
    pagedParams.set("offset", "0");
    searchEvents(pagedParams, controller.signal)
      .then((body) => {
        const items = sortSearchResults(body.items);
        setResults(items);
        setHasMore(items.length === SEARCH_PAGE_SIZE);
      })
      .catch((reason: Error) => reason.name !== "AbortError" && setError(reason.message))
      .finally(() => activeRequest.current === controller && setLoading(false));
    return () => controller.abort();
  }, [params]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore || ![...params.keys()].length) return;
    setLoadingMore(true);
    const pagedParams = new URLSearchParams(params);
    pagedParams.set("limit", String(SEARCH_PAGE_SIZE));
    pagedParams.set("offset", String(results.length));
    searchEvents(pagedParams)
      .then((body) => {
        const nextItems = sortSearchResults(body.items);
        setResults((prev) => [...prev, ...nextItems]);
        setHasMore(nextItems.length === SEARCH_PAGE_SIZE);
      })
      .catch((reason: Error) => reason.name !== "AbortError" && setError(reason.message))
      .finally(() => setLoadingMore(false));
  }, [hasMore, loading, loadingMore, params, results.length]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || loading) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: "300px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMore, loadMore, loading]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const newParams: Record<string, string> = {};
    for (const [key, value] of formData.entries()) {
      const valStr = String(value).trim();
      if (valStr && valStr !== "all") {
        newParams[key] = valStr;
      }
    }
    setParams(buildSearchParams(newParams));
  }

  return (
    <main className="view-stack">
      {/* Title block matching LedgerPage and ServicesPage */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-4 border-b border-[var(--border)] mb-6">
        <div>
          <h1 className="text-[28px] font-extrabold m-0 mb-2 tracking-tight">
            {t.title}
          </h1>
          <p className="m-0 text-[var(--muted)] text-[13px]">
            {t.subtitle}
          </p>
        </div>
      </div>

      <form className="mb-6 flex flex-col gap-4" onSubmit={submit}>
        {/* First Row: Query, Project, Source, Date, and Search Button */}
        <div className="flex flex-wrap gap-4 items-end">
          <label className="flex-1 min-w-[200px] flex flex-col gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">{t.query}</span>
            <input 
              name="q" 
              defaultValue={params.get("q") ?? ""} 
              placeholder={t.queryPlaceholder}
              className="bg-[var(--card)] border border-[var(--border)] rounded-md px-3.5 py-2 text-[13px] text-white focus:outline-none focus:border-[var(--accent)]"
            />
          </label>

          <label className="w-[180px] flex flex-col gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">{t.filterLabels.project}</span>
            <select 
              name="project" 
              defaultValue={params.get("project") ?? "all"}
              className="bg-[var(--card)] border border-[var(--border)] rounded-md px-3 py-2 text-[13px] text-white focus:outline-none focus:border-[var(--accent)] cursor-pointer"
            >
              <option value="all">All</option>
              {projects.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>

          <label className="w-[160px] flex flex-col gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">{t.source}</span>
            <select 
              name="source" 
              defaultValue={params.get("source") ?? "agent-ledger"}
              className="bg-[var(--card)] border border-[var(--border)] rounded-md px-3 py-2 text-[13px] text-white focus:outline-none focus:border-[var(--accent)] cursor-pointer"
            >
              <option value="all">{t.sourceAll}</option>
              <option value="agent-ledger">{t.sourceAgentLedger}</option>
              <option value="health-ledger">{t.sourceHealthLedger}</option>
            </select>
          </label>

          <label className="w-[140px] flex flex-col gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">Start Date</span>
            <input 
              type="date" 
              name="start_date" 
              defaultValue={params.get("start_date") ?? defaultStartDate}
              className="bg-[var(--card)] border border-[var(--border)] rounded-md px-3.5 py-2 text-[13px] text-white focus:outline-none focus:border-[var(--accent)] cursor-pointer"
            />
          </label>

          <label className="w-[140px] flex flex-col gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">End Date</span>
            <input 
              type="date" 
              name="end_date" 
              defaultValue={params.get("end_date") ?? defaultEndDate}
              className="bg-[var(--card)] border border-[var(--border)] rounded-md px-3.5 py-2 text-[13px] text-white focus:outline-none focus:border-[var(--accent)] cursor-pointer"
            />
          </label>

          <button 
            className="bg-[var(--accent)] text-[var(--vault-console-bg)] font-extrabold px-6 py-2 rounded-md text-[13px] uppercase tracking-wider hover:opacity-90 active:scale-95 transition-all self-end h-[38px] cursor-pointer" 
            type="submit"
          >
            {t.search}
          </button>
        </div>

        {/* Collapsible Advanced Filters Section */}
        <details className="border border-[var(--border)] rounded-lg bg-[var(--card)] p-4">
          <summary className="cursor-pointer text-[11px] font-bold uppercase tracking-wider text-[var(--muted)] hover:text-white select-none">
            {t.advancedFilters}
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-4">
            {/* Kind dropdown */}
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">{t.filterLabels.kind}</span>
              <select 
                name="kind" 
                defaultValue={params.get("kind") ?? "all"}
                className="bg-[var(--vault-console-bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[13px] text-white cursor-pointer"
              >
                <option value="all">All</option>
                <option value="code-change">code-change</option>
                <option value="plan">plan</option>
                <option value="verification">verification</option>
                <option value="commands">commands</option>
                <option value="handoff">handoff</option>
                <option value="general">general</option>
              </select>
            </label>

            {/* Status (ok) dropdown */}
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">{t.filterLabels.ok}</span>
              <select 
                name="ok" 
                defaultValue={params.get("ok") ?? "all"}
                className="bg-[var(--vault-console-bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[13px] text-white cursor-pointer"
              >
                <option value="all">All</option>
                <option value="true">True (Success)</option>
                <option value="false">False (Failure)</option>
              </select>
            </label>

            {/* Model dropdown */}
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">{t.filterLabels.model}</span>
              <select 
                name="model" 
                defaultValue={params.get("model") ?? "all"}
                className="bg-[var(--vault-console-bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[13px] text-white cursor-pointer"
              >
                <option value="all">All</option>
                <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                <option value="gpt-4o">gpt-4o</option>
                <option value="claude-3-5-sonnet-v2">claude-3-5-sonnet-v2</option>
              </select>
            </label>

            {/* Text Inputs */}
            {["tool", "mcp_server", "service", "run", "event"].map((field) => (
              <label key={field} className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">{t.filterLabels[field] ?? field.replace(/_/g, " ")}</span>
                <input 
                  name={field} 
                  defaultValue={params.get(field) ?? ""} 
                  className="bg-[var(--vault-console-bg)] border border-[var(--border)] rounded-md px-3.5 py-2 text-[13px] text-white focus:outline-none focus:border-[var(--accent)]"
                />
              </label>
            ))}
          </div>
        </details>
      </form>

      {loading && <div className="page-state">{t.searching}</div>}
      {error && <div className="error-line">{error}</div>}
      {!loading && !error && params.size > 0 && results.length === 0 && <div className="page-state">{t.noResults}</div>}

      <section className="search-results">
        {results.map((result, index) => (
          <details className="result-item" key={`${result.source}-${result.timestamp}-${index}`}>
            <summary>
              <strong>{result.project ?? result.service_name ?? result.service_id ?? result.source}</strong>
              <span>{result.source} · {result.timestamp ? new Date(result.timestamp).toLocaleString() : t.unknownTime}</span>
              <p>{result.summary ?? result.event_type ?? result.kind ?? t.event}</p>
            </summary>
            <pre className="json-block">{JSON.stringify(result, null, 2)}</pre>
          </details>
        ))}
        {results.length > 0 && (
          <div ref={sentinelRef} className="py-4 flex justify-center">
            {loadingMore ? (
              <span className="text-xs text-[var(--muted)] font-mono">
                {t.searching}
              </span>
            ) : hasMore ? (
              <button
                type="button"
                onClick={loadMore}
                className="px-4 py-1.5 rounded-md border border-[var(--border)] bg-[var(--card)] text-xs font-mono text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
              >
                {lang === "qc" ? "Charger 100 de plus" : "Load 100 more"}
              </button>
            ) : null}
          </div>
        )}
      </section>
    </main>
  );
}
