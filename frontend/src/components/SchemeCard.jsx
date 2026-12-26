import { useState } from "react";

export default function SchemeCard({ scheme, isTracked, onToggleTrack, showStamp = false }) {
  const [checkedDocs, setCheckedDocs] = useState({});

  const levelTag =
    scheme.level === "central" ? (
      <span className="tag central">Central</span>
    ) : (
      <span className="tag state">{scheme.state}</span>
    );
  const hasScore = typeof scheme.score === "number";
  const score = hasScore ? <span className="match-chip">{scheme.score}% Match</span> : null;

  const docItems = scheme.documents || [];
  const checkedCount = docItems.filter((_, i) => checkedDocs[i]).length;

  const docs = docItems.length ? (
    <details className="scheme-dets">
      <summary>
        📄 आवश्यक दस्तावेज़ / Required Documents ({checkedCount}/{docItems.length})
      </summary>
      <ul className="doc-check-list">
        {docItems.map((d, i) => (
          <li key={i}>
            <label className={`doc-check-item${checkedDocs[i] ? " checked" : ""}`}>
              <input
                type="checkbox"
                checked={!!checkedDocs[i]}
                onChange={() => setCheckedDocs((prev) => ({ ...prev, [i]: !prev[i] }))}
              />
              <span>{d}</span>
            </label>
          </li>
        ))}
      </ul>
    </details>
  ) : null;

  const steps = (scheme.steps || []).length ? (
    <details className="scheme-dets">
      <summary>➜ आवेदन कैसे करें / How to Apply</summary>
      <ol className="dets-list">
        {scheme.steps.map((st, i) => (
          <li key={i}>{st}</li>
        ))}
      </ol>
    </details>
  ) : null;

  let trackBtn = null;
  if (onToggleTrack) {
    const tracked = isTracked ? isTracked(scheme.id) : false;
    trackBtn = (
      <button
        type="button"
        className={`track-btn${tracked ? " tracked" : ""}`}
        data-scheme={scheme.id}
        onClick={() => onToggleTrack(scheme.id)}
      >
        {tracked ? "✓ Tracked" : "+ Track"}
      </button>
    );
  }

  return (
    <div className="scheme-card">
      <div className="scheme-top">
        <div>
          <div className="tags">
            {levelTag}
            <span className="tag category">{scheme.category}</span>
            {score}
          </div>
          <h3 className="scheme-name">{scheme.name}</h3>
          <p className="scheme-name-hi">{scheme.name_hi || ""}</p>
        </div>
        {showStamp && (
          <div className="stamp">
            <span>
              पात्र
              <br />
              ELIGIBLE
            </span>
          </div>
        )}
      </div>
      {hasScore && (
        <div className="match-bar" aria-label={`Match score ${scheme.score}%`}>
          <div className="match-bar-fill" style={{ width: `${Math.min(100, Math.max(0, scheme.score))}%` }} />
        </div>
      )}
      <p className="scheme-desc">{scheme.description}</p>
      <p className="scheme-meta">
        <b>Ministry/Dept:</b> {scheme.ministry}
      </p>
      {docs}
      {steps}
      <div className="card-actions">
        <a className="scheme-link" href={scheme.official_link} target="_blank" rel="noopener noreferrer">
          Official Portal ↗
        </a>
        {trackBtn}
      </div>
    </div>
  );
}
