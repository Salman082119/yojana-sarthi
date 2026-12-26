import { useState } from "react";
import { APP_STATUS_LABELS, APP_STATUS_OPTIONS } from "../../utils/constants";
import { apiPatch } from "../../utils/api";

export default function ApplicationsModal({
  isOpen,
  onClose,
  appsCache,
  onLoadApps,
  onChangeStatus,
  onDelete,
}) {
  const [filter, setFilter] = useState("");
  const [editingNotes, setEditingNotes] = useState(null);
  const [noteText, setNoteText] = useState("");
  const [msg, setMsg] = useState("");

  if (!isOpen) return null;

  async function refresh() {
    await onLoadApps();
  }

  function startEditNotes(app) {
    setEditingNotes(app.scheme_id);
    setNoteText(app.notes || "");
    setMsg("");
  }

  async function saveNotes(app) {
    try {
      await apiPatch(`/api/applications/${app.scheme_id}`, { notes: noteText });
      setMsg("Notes saved.");
      setEditingNotes(null);
      await onLoadApps();
      setTimeout(() => setMsg(""), 2000);
    } catch (e) {
      setMsg(e.message || "Failed to save notes.");
    }
  }

  const list = filter ? appsCache.filter((a) => a.status === filter) : appsCache;

  return (
    <div
      className="modal-backdrop open"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal large" role="dialog" aria-modal="true" aria-label="My Applications">
        <button type="button" className="close" aria-label="Close" onClick={onClose}>
          &times;
        </button>
        <h3>My Applications / मेरी ट्रैक की गई योजनाएँ</h3>
        <div className="app-filters">
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">Status: All</option>
            {APP_STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <button className="btn ghost" onClick={refresh}>
            Refresh
          </button>
        </div>
        {msg && <div className="app-msg">{msg}</div>}
        <div className="modal-body">
          {list.length === 0 ? (
            <div className="empty-state">
              No tracked schemes yet - use "+ Track" on any scheme card.
              <br />
              अभी कोई ट्रैक की गई योजना नहीं - किसी योजना कार्ड पर "+ Track" दबाकर जोड़ें।
            </div>
          ) : (
            list.map((a) => (
              <div className="app-card" key={a.id}>
                <div className="scheme-top">
                  <div>
                    <div className="tags">
                      <span className="tag category">{a.category || ""}</span>
                      <span className={`app-status ${a.status}`}>
                        {APP_STATUS_LABELS[a.status] || a.status}
                      </span>
                    </div>
                    <h3 className="scheme-name">{a.name}</h3>
                    <p className="scheme-name-hi">{a.name_hi || ""}</p>
                  </div>
                </div>
                {editingNotes === a.scheme_id ? (
                  <div className="app-notes-edit">
                    <textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Add notes..." />
                    <div className="app-notes-actions">
                      <button className="btn" onClick={() => saveNotes(a)}>
                        Save
                      </button>
                      <button className="btn ghost" onClick={() => setEditingNotes(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="app-notes-row">
                    {a.notes ? <p className="app-notes">Note: {a.notes}</p> : <p className="app-notes muted">No notes</p>}
                    <button className="btn ghost small" onClick={() => startEditNotes(a)}>
                      Edit notes
                    </button>
                  </div>
                )}
                <div className="app-actions">
                  <select value={a.status} onChange={(e) => onChangeStatus(a.scheme_id, e.target.value)}>
                    {APP_STATUS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <button className="btn danger" onClick={() => onDelete(a.scheme_id)}>
                    Remove
                  </button>
                  <a
                    className="scheme-link"
                    href={a.official_link || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ marginTop: 0 }}
                  >
                    Official Portal →
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
