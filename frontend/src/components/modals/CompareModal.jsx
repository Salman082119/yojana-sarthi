export default function CompareModal({ isOpen, onClose, schemes, onRemove }) {
  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop open"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal large" role="dialog" aria-modal="true" aria-label="Compare Schemes">
        <button type="button" className="close" aria-label="Close" onClick={onClose}>
          &times;
        </button>
        <h3>योजना तुलना / Compare Schemes ({schemes.length})</h3>
        <div className="modal-body">
          {schemes.length === 0 ? (
            <div className="empty-state">Select 2–3 schemes using the Compare button on cards.</div>
          ) : (
            <div className="compare-table-wrap">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th>Field</th>
                    {schemes.map((s) => (
                      <th key={s.id}>
                        <div>{s.name}</div>
                        <button
                          type="button"
                          className="compare-rm-btn"
                          onClick={() => onRemove(s.id)}
                        >
                          Remove
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><b>Hindi Name</b></td>
                    {schemes.map((s) => (
                      <td key={s.id}>{s.name_hi || "—"}</td>
                    ))}
                  </tr>
                  <tr>
                    <td><b>Level / State</b></td>
                    {schemes.map((s) => (
                      <td key={s.id}>{s.level === "central" ? "Central" : s.state || "State"}</td>
                    ))}
                  </tr>
                  <tr>
                    <td><b>Category</b></td>
                    {schemes.map((s) => (
                      <td key={s.id}>{s.category}</td>
                    ))}
                  </tr>
                  <tr>
                    <td><b>Match</b></td>
                    {schemes.map((s) => (
                      <td key={s.id}>{typeof s.score === "number" ? `${s.score}%` : "—"}</td>
                    ))}
                  </tr>
                  <tr>
                    <td><b>Benefit</b></td>
                    {schemes.map((s) => (
                      <td key={s.id}>{s.description}</td>
                    ))}
                  </tr>
                  <tr>
                    <td><b>Ministry</b></td>
                    {schemes.map((s) => (
                      <td key={s.id}>{s.ministry || "—"}</td>
                    ))}
                  </tr>
                  <tr>
                    <td><b>Documents</b></td>
                    {schemes.map((s) => (
                      <td key={s.id}>
                        {(s.documents || []).length ? (
                          <ul className="compare-doc-list">
                            {s.documents.map((d, i) => (
                              <li key={i}>{d}</li>
                            ))}
                          </ul>
                        ) : (
                          "—"
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td><b>Portal</b></td>
                    {schemes.map((s) => (
                      <td key={s.id}>
                        <a
                          className="scheme-link"
                          href={s.official_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ marginTop: 0 }}
                        >
                          Official Portal ↗
                        </a>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
