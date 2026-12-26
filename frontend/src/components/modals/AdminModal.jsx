import { useCallback, useEffect, useState } from "react";
import "../../styles/admin.css";

function BarsFor({ rows, labelKey }) {
  if (!rows || !rows.length) return <p className="app-notes">No data yet.</p>;
  const max = Math.max(...rows.map((r) => r.n));
  return rows.map((r, i) => {
    const w = Math.max(2, Math.round((r.n / max) * 100));
    return (
      <div className="bar-row" key={i}>
        <span className="barlabel">{r[labelKey] || "-"}</span>
        <span className="barwrap">
          <span className="bar" style={{ width: `${w}%` }} />
        </span>
        <span className="barval">{r.n}</span>
      </div>
    );
  });
}

const EMPTY_SCHEME_FORM = {
  id: "",
  name: "",
  name_hi: "",
  level: "central",
  state: "",
  category: "Agriculture",
  ministry: "",
  description: "",
  official_link: "https://www.myscheme.gov.in",
};

function exportCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function AdminModal({ isOpen, onClose, token }) {
  const [tab, setTab] = useState("stats");
  const [data, setData] = useState(null);
  const [users, setUsers] = useState([]);
  const [apps, setApps] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [newScheme, setNewScheme] = useState(EMPTY_SCHEME_FORM);

  const authHeaders = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  const fetchStats = useCallback(async () => {
    const res = await fetch("/api/admin/stats", { headers: { Authorization: `Bearer ${token}` } });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || "Access denied.");
    return d;
  }, [token]);

  const fetchUsers = useCallback(async () => {
    const res = await fetch("/api/admin/users", { headers: { Authorization: `Bearer ${token}` } });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || "Failed to load users.");
    setUsers(d.users || []);
  }, [token]);

  const fetchApps = useCallback(async () => {
    const res = await fetch("/api/admin/applications", { headers: { Authorization: `Bearer ${token}` } });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || "Failed to load applications.");
    setApps(d.applications || []);
  }, [token]);

  const fetchSchemes = useCallback(async () => {
    const res = await fetch("/api/admin/schemes", { headers: { Authorization: `Bearer ${token}` } });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || "Failed to load schemes.");
    setSchemes(d.schemes || []);
  }, [token]);

  useEffect(() => {
    if (!(isOpen && token)) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    setMsg("");
    fetchStats()
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    fetchUsers().catch(() => {});
    fetchApps().catch(() => {});
    fetchSchemes().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, token, fetchStats, fetchUsers, fetchApps, fetchSchemes]);

  async function updateUser(id, updates) {
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify(updates),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Update failed.");
      setUsers((prev) => prev.map((u) => (u.id === id ? d.user : u)));
      setMsg("User updated.");
      setTimeout(() => setMsg(""), 2000);
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function deleteUser(id) {
    if (!confirm("Delete this user? This cannot be undone.")) return;
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Delete failed.");
      setUsers((prev) => prev.filter((u) => u.id !== id));
      setMsg("User deleted.");
      setTimeout(() => setMsg(""), 2000);
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function updateApp(id, updates) {
    try {
      const res = await fetch(`/api/admin/applications/${id}`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify(updates),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Update failed.");
      setApps((prev) => prev.map((a) => (a.id === id ? { ...a, ...d.application } : a)));
      setMsg("Application updated.");
      setTimeout(() => setMsg(""), 2000);
    } catch (e) {
      setMsg(e.message);
    }
  }

  function startEditScheme(s) {
    setEditingId(s.id);
    setNewScheme({
      id: s.id,
      name: s.name || "",
      name_hi: s.name_hi || "",
      level: s.level || "central",
      state: s.state || "",
      category: s.category || "Agriculture",
      ministry: s.ministry || "",
      description: s.description || "",
      official_link: s.official_link || "https://www.myscheme.gov.in",
    });
    setMsg("");
  }

  function cancelEditScheme() {
    setEditingId(null);
    setNewScheme(EMPTY_SCHEME_FORM);
  }

  async function saveScheme(e) {
    e.preventDefault();
    if (!newScheme.id.trim() || !newScheme.name.trim()) {
      setMsg("Scheme ID and Name are required.");
      return;
    }
    try {
      const isEdit = Boolean(editingId);
      const url = isEdit
        ? `/api/admin/schemes/${encodeURIComponent(editingId)}`
        : "/api/admin/schemes";
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: authHeaders,
        body: JSON.stringify(newScheme),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Could not save scheme.");
      setSchemes((prev) =>
        (isEdit ? prev.map((s) => (s.id === editingId ? d.scheme : s)) : [...prev, d.scheme]).sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );
      setEditingId(null);
      setNewScheme(EMPTY_SCHEME_FORM);
      setMsg(isEdit ? "Scheme updated!" : "Scheme added!");
      setTimeout(() => setMsg(""), 2500);
    } catch (err) {
      setMsg(err.message);
    }
  }

  async function removeScheme(id) {
    if (!confirm(`Delete scheme "${id}"?`)) return;
    try {
      const res = await fetch(`/api/admin/schemes/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Delete failed.");
      setSchemes((prev) => prev.filter((s) => s.id !== id));
      setMsg("Scheme deleted.");
      setTimeout(() => setMsg(""), 2000);
    } catch (err) {
      setMsg(err.message);
    }
  }

  if (!isOpen) return null;

  const needsLogin = !token;
  const viewLoading = loading && !needsLogin && tab === "stats";
  const viewError = needsLogin ? "Login required." : error;

  return (
    <div
      className="modal-backdrop open"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal large" role="dialog" aria-modal="true" aria-label="Admin Dashboard">
        <button type="button" className="close" aria-label="Close" onClick={onClose}>
          &times;
        </button>
        <h3>Admin Dashboard</h3>
        <div className="admin-tabs">
          <button className={tab === "stats" ? "active" : ""} onClick={() => setTab("stats")}>
            Analytics
          </button>
          <button className={tab === "users" ? "active" : ""} onClick={() => setTab("users")}>
            Users
          </button>
          <button className={tab === "apps" ? "active" : ""} onClick={() => setTab("apps")}>
            Applications
          </button>
          <button className={tab === "schemes" ? "active" : ""} onClick={() => setTab("schemes")}>
            Schemes
          </button>
        </div>
        {msg && <div className="admin-msg">{msg}</div>}
        <div className="modal-body">
          <div id="adminContent">
            {tab === "stats" && (
              <>
                {viewLoading ? (
                  <div className="empty-state">Loading...</div>
                ) : viewError ? (
                  <div className="empty-state">{viewError}</div>
                ) : data ? (
                  <>
                    <div className="admin-grid">
                      <div className="stat-card">
                        <div className="num">{data.users}</div>
                        <div className="lbl">Users</div>
                      </div>
                      <div className="stat-card">
                        <div className="num">{data.checks}</div>
                        <div className="lbl">Eligibility checks</div>
                      </div>
                      <div className="stat-card">
                        <div className="num">{data.applications}</div>
                        <div className="lbl">Tracked applications</div>
                      </div>
                      <div className="stat-card">
                        <div className="num">{data.schemes}</div>
                        <div className="lbl">Schemes</div>
                      </div>
                    </div>
                    <div className="admin-section">
                      <h4>Checks - last 7 days</h4>
                      <BarsFor rows={data.trend} labelKey="day" />
                    </div>
                    <div className="admin-section">
                      <h4>Most matched schemes</h4>
                      <BarsFor rows={data.topSchemes} labelKey="name" />
                    </div>
                    <div className="admin-section">
                      <h4>State-wise checks</h4>
                      <BarsFor rows={data.topStates} labelKey="state" />
                    </div>
                    <div className="admin-section">
                      <h4>Category-wise checks</h4>
                      <BarsFor rows={data.topCategories} labelKey="category" />
                    </div>
                  </>
                ) : null}
              </>
            )}

            {tab === "users" && (
              <div className="admin-table-wrap">
                {users.length > 0 && (
                  <div style={{ marginBottom: "10px", textAlign: "right" }}>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() =>
                        exportCsv(
                          "yojana-users.csv",
                          ["ID", "Name", "Email", "Role", "Verified", "Joined"],
                          users.map((u) => [u.id, u.name, u.email, u.role, u.email_verified, u.created_at])
                        )
                      }
                    >
                      ⬇ Export CSV
                    </button>
                  </div>
                )}
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Verified</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>{u.name}</td>
                        <td>{u.email}</td>
                        <td>
                          <select value={u.role} onChange={(e) => updateUser(u.id, { role: e.target.value })}>
                            <option value="user">user</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td>
                          <select value={u.email_verified ? "yes" : "no"} onChange={(e) => updateUser(u.id, { email_verified: e.target.value === "yes" })}>
                            <option value="yes">Yes</option>
                            <option value="no">No</option>
                          </select>
                        </td>
                        <td>{u.created_at ? new Date(u.created_at).toLocaleDateString() : "-"}</td>
                        <td>
                          <button className="admin-btn danger" onClick={() => deleteUser(u.id)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {users.length === 0 && <div className="empty-state">No users.</div>}
              </div>
            )}

            {tab === "apps" && (
              <div className="admin-table-wrap">
                {apps.length > 0 && (
                  <div style={{ marginBottom: "10px", textAlign: "right" }}>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() =>
                        exportCsv(
                          "yojana-applications.csv",
                          ["ID", "User", "Email", "Scheme", "Status", "Notes", "Updated"],
                          apps.map((a) => [a.id, a.user_name, a.user_email, a.scheme_name, a.status, a.notes || "", a.updated_at])
                        )
                      }
                    >
                      ⬇ Export CSV
                    </button>
                  </div>
                )}
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Scheme</th>
                      <th>Status</th>
                      <th>Notes</th>
                      <th>Updated</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {apps.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <div>{a.user_name}</div>
                          <div className="muted">{a.user_email}</div>
                        </td>
                        <td>{a.scheme_name}</td>
                        <td>
                          <select value={a.status} onChange={(e) => updateApp(a.id, { status: e.target.value })}>
                            <option value="saved">saved</option>
                            <option value="applied">applied</option>
                            <option value="documents_pending">documents_pending</option>
                            <option value="approved">approved</option>
                            <option value="rejected">rejected</option>
                          </select>
                        </td>
                        <td>
                          <input
                            className="admin-input"
                            defaultValue={a.notes || ""}
                            onBlur={(e) => {
                              if (e.target.value !== (a.notes || "")) updateApp(a.id, { notes: e.target.value });
                            }}
                            placeholder="Notes..."
                          />
                        </td>
                        <td>{a.updated_at ? new Date(a.updated_at).toLocaleString() : "-"}</td>
                        <td>-</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {apps.length === 0 && <div className="empty-state">No applications.</div>}
              </div>
            )}

            {tab === "schemes" && (
              <>
                <form className="admin-scheme-form" onSubmit={saveScheme}>
                  <input
                    className="admin-input"
                    placeholder="ID (e.g. up_new_scheme)"
                    disabled={Boolean(editingId)}
                    value={newScheme.id}
                    onChange={(e) => setNewScheme((p) => ({ ...p, id: e.target.value }))}
                  />
                  <input
                    className="admin-input"
                    placeholder="Scheme Name (English)"
                    value={newScheme.name}
                    onChange={(e) => setNewScheme((p) => ({ ...p, name: e.target.value }))}
                  />
                  <input
                    className="admin-input"
                    placeholder="Hindi Name (optional)"
                    value={newScheme.name_hi}
                    onChange={(e) => setNewScheme((p) => ({ ...p, name_hi: e.target.value }))}
                  />
                  <select
                    className="admin-input"
                    value={newScheme.level}
                    onChange={(e) => setNewScheme((p) => ({ ...p, level: e.target.value }))}
                  >
                    <option value="central">central</option>
                    <option value="state">state</option>
                  </select>
                  {newScheme.level === "state" && (
                    <input
                      className="admin-input"
                      placeholder="State name"
                      value={newScheme.state}
                      onChange={(e) => setNewScheme((p) => ({ ...p, state: e.target.value }))}
                    />
                  )}
                  <input
                    className="admin-input"
                    placeholder="Category"
                    value={newScheme.category}
                    onChange={(e) => setNewScheme((p) => ({ ...p, category: e.target.value }))}
                  />
                  <input
                    className="admin-input"
                    placeholder="Ministry / Dept"
                    value={newScheme.ministry}
                    onChange={(e) => setNewScheme((p) => ({ ...p, ministry: e.target.value }))}
                  />
                  <input
                    className="admin-input"
                    placeholder="Official URL"
                    value={newScheme.official_link}
                    onChange={(e) => setNewScheme((p) => ({ ...p, official_link: e.target.value }))}
                  />
                  <input
                    className="admin-input"
                    style={{ gridColumn: "1 / -1" }}
                    placeholder="Short description"
                    value={newScheme.description}
                    onChange={(e) => setNewScheme((p) => ({ ...p, description: e.target.value }))}
                  />
                  <button type="submit" className="btn">
                    {editingId ? "Save Changes" : "+ Add Scheme"}
                  </button>
                  {editingId && (
                    <button type="button" className="btn ghost" onClick={cancelEditScheme}>
                      Cancel Edit
                    </button>
                  )}
                  {schemes.length > 0 && (
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() =>
                        exportCsv(
                          "yojana-schemes.csv",
                          ["ID", "Name", "Hindi Name", "Level", "State", "Category", "Ministry", "Official Link"],
                          schemes.map((s) => [s.id, s.name, s.name_hi || "", s.level, s.state || "", s.category, s.ministry || "", s.official_link || ""])
                        )
                      }
                    >
                      ⬇ Export CSV
                    </button>
                  )}
                </form>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Level</th>
                        <th>State</th>
                        <th>Category</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {schemes.map((s) => (
                        <tr key={s.id}>
                          <td className="mono">{s.id}</td>
                          <td>{s.name}</td>
                          <td>{s.level}</td>
                          <td>{s.state || "-"}</td>
                          <td>{s.category}</td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <button
                              type="button"
                              className="admin-btn"
                              style={{ marginRight: "6px" }}
                              onClick={() => startEditScheme(s)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="admin-btn danger"
                              onClick={() => removeScheme(s.id)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {schemes.length === 0 && <div className="empty-state">No schemes.</div>}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
