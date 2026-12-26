import { useEffect, useState } from "react";
import SchemeCard from "../SchemeCard";

export default function BrowseModal({ isOpen, onClose, loadSchemes, isTracked, onToggleTrack }) {
  const [schemes, setSchemes] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [state, setState] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    loadSchemes()
      .then((all) => {
        if (!cancelled) setSchemes(all);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, loadSchemes]);

  if (!isOpen) return null;

  const categories = [...new Set(schemes.map((s) => s.category))].sort();
  const states = [
    ...new Set(schemes.filter((s) => s.level === "state" && s.state).map((s) => s.state)),
  ].sort();

  const filtered = schemes.filter((s) => {
    if (level && s.level !== level) return false;
    if (state && s.state !== state) return false;
    if (category && s.category !== category) return false;
    const q = search.trim().toLowerCase();
    if (
      q &&
      !(
        s.name.toLowerCase().includes(q) ||
        (s.name_hi || "").toLowerCase().includes(q) ||
        (s.description || "").toLowerCase().includes(q)
      )
    )
      return false;
    return true;
  });

  const hasActiveFilters = Boolean(search.trim() || category || level || state);

  function resetFilters() {
    setSearch("");
    setCategory("");
    setLevel("");
    setState("");
  }

  return (
    <div
      className="modal-backdrop open"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal large" role="dialog" aria-modal="true" aria-label="All Schemes">
        <button type="button" className="close" aria-label="Close" onClick={onClose}>
          &times;
        </button>
        <h3>सभी योजनाएं / All Schemes</h3>
        <div className="browse-controls">
          <input
            type="text"
            placeholder="Search schemes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Category: All</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">Level: All</option>
            <option value="central">Central</option>
            <option value="state">State</option>
          </select>
          <select value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">State: All</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="browse-head-row">
          <p className="browse-count">
            {filtered.length} scheme{filtered.length === 1 ? "" : "s"}
          </p>
          {hasActiveFilters && (
            <button type="button" className="reset-link-btn" onClick={resetFilters}>
              ↺ Reset filters
            </button>
          )}
        </div>
        <div className="modal-body">
          <div className="browse-list">
            {loading ? (
              <div className="empty-state">लोड हो रहा है… / Loading…</div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">कोई योजना नहीं मिली / No schemes found.</div>
            ) : (
              filtered.map((s) => (
                <SchemeCard key={s.id} scheme={s} isTracked={isTracked} onToggleTrack={onToggleTrack} />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
