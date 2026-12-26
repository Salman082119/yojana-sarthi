import { t } from "../utils/i18n";
import { extractBenefitBadge } from "../utils/helpers";

export default function SchemeCard({
  scheme,
  isTracked,
  onToggleTrack,
  isDocChecked,
  onToggleDoc,
  isCompared,
  onToggleCompare,
  lang = "both",
  showStamp = false,
}) {
  const levelTag =
    scheme.level === "central" ? (
      <span className="tag central">Central</span>
    ) : (
      <span className="tag state">{scheme.state}</span>
    );
  const hasScore = typeof scheme.score === "number";
  const score = hasScore ? <span className="match-chip">{scheme.score}% Match</span> : null;
  const benefit = extractBenefitBadge(scheme.description);

  const docItems = scheme.documents || [];
  const checkedCount = docItems.filter((_, i) => (isDocChecked ? isDocChecked(scheme.id, i) : false)).length;

  const docs = docItems.length ? (
    <details className="scheme-dets">
      <summary>
        📄 {t(lang, "आवश्यक दस्तावेज़", "Required Documents")} ({checkedCount}/{docItems.length})
      </summary>
      <ul className="doc-check-list">
        {docItems.map((d, i) => {
          const checked = isDocChecked ? isDocChecked(scheme.id, i) : false;
          return (
            <li key={i}>
              <label className={`doc-check-item${checked ? " checked" : ""}`}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleDoc && onToggleDoc(scheme.id, i)}
                />
                <span>{d}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </details>
  ) : null;

  const steps = (scheme.steps || []).length ? (
    <details className="scheme-dets">
      <summary>➜ {t(lang, "आवेदन कैसे करें", "How to Apply")}</summary>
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
            {benefit && <span className="benefit-badge">{benefit}</span>}
            {score}
          </div>
          <h3 className="scheme-name">{lang === "hi" && scheme.name_hi ? scheme.name_hi : scheme.name}</h3>
          {lang !== "en" && scheme.name_hi && (
            <p className="scheme-name-hi">{lang === "hi" ? scheme.name : scheme.name_hi}</p>
          )}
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
        <div className="card-btn-group">
          {onToggleCompare && (
            <button
              type="button"
              className={`cmp-btn${isCompared ? " active" : ""}`}
              onClick={() => onToggleCompare(scheme)}
            >
              {isCompared ? "✓ Comparing" : "⇄ Compare"}
            </button>
          )}
          {trackBtn}
        </div>
      </div>
    </div>
  );
}
