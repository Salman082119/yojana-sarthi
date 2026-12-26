import { useMemo, useState } from "react";
import SchemeCard from "./SchemeCard";
import NearMatchCard from "./NearMatchCard";
import { t } from "../utils/i18n";
import "../styles/components.css";

const QUICK_PROFILES = [
  {
    key: "student",
    icon: "🎓",
    hi: "छात्र (SC, UP)",
    en: "Student (SC, UP)",
    data: {
      age: "21",
      gender: "male",
      state: "Uttar Pradesh",
      residence: "rural",
      income: "100000",
      education: "hs",
      category: "sc",
      occupation: "student",
      bpl: true,
    },
  },
  {
    key: "farmer",
    icon: "🌾",
    hi: "किसान (Bihar)",
    en: "Farmer (Bihar)",
    data: {
      age: "40",
      gender: "male",
      state: "Bihar",
      residence: "rural",
      income: "120000",
      education: "school",
      category: "obc",
      occupation: "farmer",
      landOwner: true,
      bpl: true,
    },
  },
  {
    key: "senior",
    icon: "👵",
    hi: "वरिष्ठ नागरिक (65+)",
    en: "Senior Citizen (65+)",
    data: {
      age: "66",
      gender: "female",
      state: "All-India / Central Only",
      residence: "rural",
      income: "90000",
      education: "none",
      category: "ews",
      occupation: "unemployed",
      bpl: true,
    },
  },
];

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
  onQuickProfile,
  onCopyScheme,
  onWhatsAppScheme,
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
      return copy.sort(
        (a, b) =>
          (a.level === "central" ? -1 : 1) - (b.level === "central" ? -1 : 1) ||
          a.name.localeCompare(b.name)
      );
    }
    if (sortBy === "state") {
      return copy.sort(
        (a, b) =>
          (a.level === "state" ? -1 : 1) - (b.level === "state" ? -1 : 1) ||
          a.name.localeCompare(b.name)
      );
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

  function handleKpiClick(kind) {
    if (kind === "eligible") {
      setLevelFilter("all");
      document.getElementById("resultsArea")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (kind === "near") {
      setShowNear(true);
      setTimeout(() => {
        document.getElementById("nearArea")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 40);
    } else if (kind === "central") {
      setLevelFilter((prev) => (prev === "central" ? "all" : "central"));
    } else if (kind === "state") {
      setLevelFilter((prev) => (prev === "state" ? "all" : "state"));
    }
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
            {t(lang, "शेयर", "Share")}
          </button>
          <button type="button" id="printBtn" onClick={onPrint} disabled={!result}>
            {t(lang, "प्रिंट / PDF", "Print / PDF")}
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
            <button
              type="button"
              className={`kpi-card green kpi-btn${levelFilter === "all" ? " active" : ""}`}
              onClick={() => handleKpiClick("eligible")}
            >
              <div className="kpi-num">{rawMatches.length}</div>
              <div className="kpi-lbl">{t(lang, "पात्र", "Eligible")}</div>
            </button>
            <button
              type="button"
              className="kpi-card kpi-btn"
              onClick={() => handleKpiClick("near")}
            >
              <div className="kpi-num">{rawNear.length}</div>
              <div className="kpi-lbl">{t(lang, "करीब पास", "Almost Eligible")}</div>
            </button>
            <button
              type="button"
              className={`kpi-card kpi-btn${levelFilter === "central" ? " active" : ""}`}
              onClick={() => handleKpiClick("central")}
            >
              <div className="kpi-num">{centralCount}</div>
              <div className="kpi-lbl">{t(lang, "केंद्र", "Central")}</div>
            </button>
            <button
              type="button"
              className={`kpi-card kpi-btn${levelFilter === "state" ? " active" : ""}`}
              onClick={() => handleKpiClick("state")}
            >
              <div className="kpi-num">{stateCount}</div>
              <div className="kpi-lbl">{t(lang, "राज्य", "State")}</div>
            </button>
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
                <option value="match">{t(lang, "क्रम: बेस्ट मैच", "Sort: Best Match")}</option>
                <option value="az">{t(lang, "क्रम: A–Z", "Sort: A–Z")}</option>
                <option value="central">{t(lang, "क्रम: केंद्र पहले", "Sort: Central First")}</option>
                <option value="state">{t(lang, "क्रम: राज्य पहले", "Sort: State First")}</option>
              </select>
              {hasFilters && (
                <button type="button" className="filter-chip" onClick={resetFilters}>
                  ↺ {t(lang, "फ़िल्टर रीसेट", "Reset filters")}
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
                  {lvl === "all"
                    ? t(lang, "सभी स्तर", "All Levels")
                    : lvl === "central"
                      ? t(lang, "केंद्र", "Central")
                      : t(lang, "राज्य", "State")}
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
          <div className="empty-state empty-rich">
            <div className="hero-stats-strip">
              <div className="hero-stat">
                <strong>{schemeTotal === "..." ? "136" : schemeTotal}</strong>
                <span>{t(lang, "योजनाएं", "Schemes")}</span>
              </div>
              <div className="hero-stat">
                <strong>36</strong>
                <span>{t(lang, "राज्य / UT", "States & UTs")}</span>
              </div>
              <div className="hero-stat">
                <strong>4</strong>
                <span>{t(lang, "रेलवे योजनाएं", "Railways")}</span>
              </div>
            </div>
            <p className="empty-lead">
              {t(
                lang,
                'बाईं ओर फॉर्म भरें और "पात्रता जांचें" दबाएं।',
                'Fill the form on the left and press "Check Eligibility".'
              )}
            </p>
            {onQuickProfile && (
              <div className="quick-profiles">
                <div className="quick-profiles-lbl">
                  ⚡ {t(lang, "एक क्लिक में डेमो प्रोफ़ाइल देखें:", "Try a quick profile:")}
                </div>
                <div className="quick-profile-chips">
                  {QUICK_PROFILES.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      className="quick-profile-btn"
                      onClick={() => onQuickProfile(p.data)}
                    >
                      {p.icon} {t(lang, p.hi, p.en)}
                    </button>
                  ))}
                </div>
              </div>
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
                onCopyScheme={onCopyScheme}
                onWhatsAppScheme={onWhatsAppScheme}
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
                  onCopyScheme={onCopyScheme}
                  onWhatsAppScheme={onWhatsAppScheme}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
