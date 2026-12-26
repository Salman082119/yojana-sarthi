import { useMemo, useState } from "react";
import SchemeCard from "./SchemeCard";
import NearMatchCard from "./NearMatchCard";
import { t } from "../utils/i18n";
import "../styles/components.css";

function SkeletonCards() {
  return (
    <div className="scheme-grid" aria-label="Loading results">
      {[1, 2, 3].map((n) => (
        <div className="skeleton-card" key={n}>
          <div className="skeleton-line short" />
          <div className="skeleton-line title" />
          <div className="skeleton-line" />
          <div className="skeleton-line short" />
        </div>
      ))}
    </div>
  );
}

export default function ResultsPanel({
  result,
  schemeTotal,
  isChecking,
  error,
  lang = "both",
  onShare,
  onWhatsAppShare,
  onPrint,
  onBrowse,
  isTracked,
  onToggleTrack,
  isDocChecked,
  onToggleDoc,
  isCompared,
  onToggleCompare,
}) {
  const [levelFilter, setLevelFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("match");
  const [showNear, setShowNear] = useState(true);

  const rawMatches = useMemo(() => (result?.matches ? result.matches : []), [result]);
  const rawNear = useMemo(() => (result?.nearMatches ? result.nearMatches : []), [result]);

  const categories = useMemo(() => {
    const all = [...rawMatches, ...rawNear].map((s) => s.category).filter(Boolean);
    return [...new Set(all)].sort();
  }, [rawMatches, rawNear]);

  const filterList = (list) => {
    const q = query.trim().toLowerCase();
    return list.filter((s) => {
      if (levelFilter !== "all" && s.level !== levelFilter) return false;
      if (categoryFilter !== "all" && s.category !== categoryFilter) return false;
      if (
        q &&
        !(
          s.name.toLowerCase().includes(q) ||
          (s.name_hi || "").toLowerCase().includes(q) ||
          (s.description || "").toLowerCase().includes(q) ||
          (s.ministry || "").toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    });
  };

  const sortList = (list) => {
    const copy = [...list];
    if (sortBy === "az") return copy.sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === "central") {
      return copy.sort((a, b) => (a.level === "central" ? -1 : 1) - (b.level === "central" ? -1 : 1) || a.name.localeCompare(b.name));
    }
    if (sortBy === "state") {
      return copy.sort((a, b) => (a.level === "state" ? -1 : 1) - (b.level === "state" ? -1 : 1) || a.name.localeCompare(b.name));
    }
    return copy;
  };

  const filteredMatches = sortList(filterList(rawMatches));
  const filteredNear = sortList(filterList(rawNear));
  const centralCount = rawMatches.filter((s) => s.level === "central").length;
  const stateCount = rawMatches.filter((s) => s.level === "state").length;
  const hasFilters = levelFilter !== "all" || categoryFilter !== "all" || query.trim() !== "";

  function resetFilters() {
    setLevelFilter("all");
    setCategoryFilter("all");
    setQuery("");
  }

  return (
    <section id="resultsSection">
      <div className="results-head">
        <h2>{t(lang, "पात्र योजनाएं", "Eligible Schemes")}</h2>
        <div className="result-actions">
          {onWhatsAppShare && (
            <button type="button" className="wa-btn" onClick={onWhatsAppShare}>
              WhatsApp
            </button>
          )}
          <button type="button" id="shareBtn" onClick={onShare} disabled={!result}>
            Share
          </button>
          <button type="button" id="printBtn" onClick={onPrint} disabled={!result}>
            Print / PDF
          </button>
          {result && (
            <span className="results-count mono" id="resultsCount">
              {filteredMatches.length} MATCH{filteredMatches.length === 1 ? "" : "ES"}
            </span>
          )}
        </div>
      </div>
      <p className="results-sub">
        Live results from the database — <span id="schemeTotal">{schemeTotal}</span> schemes loaded.
      </p>

      {result && !isChecking && (
        <>
          <div className="kpi-strip">
            <div className="kpi-card green">
              <div className="kpi-num">{rawMatches.length}</div>
              <div className="kpi-lbl">Eligible</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-num">{rawNear.length}</div>
              <div className="kpi-lbl">Almost Eligible</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-num">{centralCount}</div>
              <div className="kpi-lbl">Central</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-num">{stateCount}</div>
              <div className="kpi-lbl">State</div>
            </div>
          </div>

          <div className="filter-bar">
            <div className="filter-search-row">
              <input
                type="text"
                className="filter-search"
                placeholder="Filter matched schemes…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select
                className="sort-select"
                aria-label="Sort schemes"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="match">Sort: Best Match</option>
                <option value="az">Sort: A–Z</option>
                <option value="central">Sort: Central First</option>
                <option value="state">Sort: State First</option>
              </select>
              {hasFilters && (
                <button type="button" className="filter-chip" onClick={resetFilters}>
                  ↺ Reset filters
                </button>
              )}
            </div>
            <div className="filter-chips">
              {["all", "central", "state"].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`filter-chip${levelFilter === lvl ? " active" : ""}`}
                  onClick={() => setLevelFilter(lvl)}
                >
                  {lvl === "all" ? "All Levels" : lvl === "central" ? "Central" : "State"}
                </button>
              ))}
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`filter-chip${categoryFilter === cat ? " active" : ""}`}
                  onClick={() => setCategoryFilter(categoryFilter === cat ? "all" : cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <div id="resultsArea">
        {isChecking ? (
          <SkeletonCards />
        ) : error ? (
          <div className="empty-state">{error}</div>
        ) : !result ? (
          <div className="empty-state">
            {t(
              lang,
              'बाईं ओर फॉर्म भरें और "पात्रता जांचें" दबाएं।',
              'Fill the form on the left and press "Check Eligibility".'
            )}
            {onBrowse && (
              <div>
                <button type="button" className="empty-cta" onClick={onBrowse}>
                  Browse all {schemeTotal === "..." ? "" : `${schemeTotal} `}schemes →
                </button>
              </div>
            )}
          </div>
        ) : filteredMatches.length === 0 ? (
          <div className="empty-state">
            {hasFilters
              ? "Is filter mein koi eligible scheme nahi mili. Filters reset karke dekhein."
              : t(lang, "आपकी जानकारी के अनुसार कोई योजना मेल नहीं खाई।", "No schemes matched your details.")}
          </div>
        ) : (
          <div className="scheme-grid">
            {filteredMatches.map((s) => (
              <SchemeCard
                key={s.id}
                scheme={s}
                showStamp
                lang={lang}
                isTracked={isTracked}
                onToggleTrack={onToggleTrack}
                isDocChecked={isDocChecked}
                onToggleDoc={onToggleDoc}
                isCompared={isCompared ? isCompared(s.id) : false}
                onToggleCompare={onToggleCompare}
              />
            ))}
          </div>
        )}
      </div>

      {!isChecking && filteredNear.length > 0 && (
        <div id="nearArea" className="near-area">
          <button
            type="button"
            className="near-toggle-btn"
            onClick={() => setShowNear((v) => !v)}
            aria-expanded={showNear}
          >
            <div>
              <strong>{t(lang, "करीब पास हुईं", "Almost Eligible")}</strong>
              <div style={{ fontSize: "12px", color: "#a79c7d", marginTop: "2px" }}>
                1–2 conditions short — click to {showNear ? "hide" : "view"}
              </div>
            </div>
            <span className="near-count mono">
              {filteredNear.length} {showNear ? "▲" : "▼"}
            </span>
          </button>
          {showNear && (
            <div className="scheme-grid" style={{ marginTop: "14px" }}>
              {filteredNear.map((s) => (
                <NearMatchCard
                  key={s.id}
                  scheme={s}
                  lang={lang}
                  isTracked={isTracked}
                  onToggleTrack={onToggleTrack}
                  isDocChecked={isDocChecked}
                  onToggleDoc={onToggleDoc}
                  isCompared={isCompared ? isCompared(s.id) : false}
                  onToggleCompare={onToggleCompare}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
