// routes/admin.js
// Analytics dashboard and management for admin users.

const express = require("express");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

async function requireAdmin(req, res, next) {
  if (!req.userId) return res.status(401).json({ error: "Login required." });
  try {
    const result = await pool.query("SELECT role FROM users WHERE id = $1", [req.userId]);
    if ((result.rows[0] || {}).role !== "admin") {
      return res.status(403).json({ error: "Admin access required." });
    }
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not verify admin access." });
  }
}

// GET /api/admin/stats
router.get("/stats", requireAuth, requireAdmin, async (req, res) => {
  try {
    const [users, checks, apps, schemes, trendResult, topResult, stateResult, catResult] = await Promise.all([
      pool.query("SELECT COUNT(*)::int AS total FROM users"),
      pool.query("SELECT COUNT(*)::int AS total FROM eligibility_checks"),
      pool.query("SELECT COUNT(*)::int AS total FROM applications"),
      pool.query("SELECT COUNT(*)::int AS total FROM schemes"),
      pool.query(
        `SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS day, COUNT(*)::int AS n
           FROM eligibility_checks
           WHERE created_at >= NOW() - INTERVAL '7 days'
           GROUP BY day ORDER BY day`
      ),
      pool.query(
        `SELECT m.id AS scheme_id, s.name, COUNT(*)::int AS n
           FROM eligibility_checks e
           CROSS JOIN LATERAL jsonb_array_elements_text(e.matched_scheme_ids) AS m(id)
           JOIN schemes s ON s.id = m.id
           GROUP BY m.id, s.name ORDER BY n DESC LIMIT 10`
      ),
      pool.query(
        `SELECT (e.input_data->>'state') AS state, COUNT(*)::int AS n
           FROM eligibility_checks e
           WHERE e.input_data->>'state' IS NOT NULL
           GROUP BY state ORDER BY n DESC LIMIT 10`
      ),
      pool.query(
        `SELECT (e.input_data->>'category') AS category, COUNT(*)::int AS n
           FROM eligibility_checks e
           WHERE e.input_data->>'category' IS NOT NULL
           GROUP BY category ORDER BY n DESC LIMIT 10`
      ),
    ]);

    res.json({
      users: users.rows[0].total,
      checks: checks.rows[0].total,
      applications: apps.rows[0].total,
      schemes: schemes.rows[0].total,
      trend: trendResult.rows,
      topSchemes: topResult.rows,
      topStates: stateResult.rows,
      topCategories: catResult.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load analytics." });
  }
});

// GET /api/admin/users - list all users
router.get("/users", requireAuth, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, email, role, email_verified, created_at FROM users ORDER BY created_at DESC"
    );
    res.json({ users: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load users." });
  }
});

// PUT /api/admin/users/:id - update user role or verification status
router.put("/users/:id", requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { role, email_verified } = req.body;

  try {
    const updates = [];
    const values = [];
    let idx = 1;

    if (role && (role === "admin" || role === "user")) {
      updates.push(`role = $${idx++}`);
      values.push(role);
    }
    if (typeof email_verified === "boolean") {
      updates.push(`email_verified = $${idx++}`);
      values.push(email_verified);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: "Nothing to update." });
    }

    values.push(id);
    const result = await pool.query(
      `UPDATE users SET ${updates.join(", ")} WHERE id = $${idx} RETURNING id, name, email, role, email_verified, created_at`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found." });
    }

    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update user." });
  }
});

// DELETE /api/admin/users/:id - delete user
router.delete("/users/:id", requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  if (id === String(req.userId)) {
    return res.status(400).json({ error: "Cannot delete your own account." });
  }
  try {
    const result = await pool.query("DELETE FROM users WHERE id = $1 RETURNING id", [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found." });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete user." });
  }
});

// GET /api/admin/applications - list all applications
router.get("/applications", requireAuth, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.id, a.user_id, a.scheme_id, a.status, a.notes, a.created_at, a.updated_at,
              u.name as user_name, u.email as user_email,
              s.name as scheme_name
       FROM applications a
       JOIN users u ON u.id = a.user_id
       JOIN schemes s ON s.id = a.scheme_id
       ORDER BY a.updated_at DESC`
    );
    res.json({ applications: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load applications." });
  }
});

// PUT /api/admin/applications/:id - update application status/notes
router.put("/applications/:id", requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { status, notes } = req.body;
  const validStatuses = ["saved", "applied", "documents_pending", "approved", "rejected"];

  try {
    const updates = [];
    const values = [];
    let idx = 1;

    if (status && validStatuses.includes(status)) {
      updates.push(`status = $${idx++}`);
      values.push(status);
    }
    if (notes !== undefined) {
      updates.push(`notes = $${idx++}`);
      values.push(notes);
    }
    updates.push(`updated_at = NOW()`);

    values.push(id);
    const result = await pool.query(
      `UPDATE applications SET ${updates.join(", ")} WHERE id = $${idx} RETURNING id, status, notes, updated_at`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Application not found." });
    }

    res.json({ application: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update application." });
  }
});

// GET /api/admin/schemes - list all schemes
router.get("/schemes", requireAuth, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM schemes ORDER BY name ASC");
    res.json({ schemes: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load schemes." });
  }
});

// POST /api/admin/schemes - add a new scheme
router.post("/schemes", requireAuth, requireAdmin, async (req, res) => {
  const { id, name, name_hi, level, state, ministry, category, description, official_link, criteria, documents, steps } =
    req.body || {};
  const cleanId = String(id || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "_");
  if (!cleanId || !name || !level || !category) {
    return res.status(400).json({ error: "id, name, level, and category are required." });
  }
  if (level !== "central" && level !== "state") {
    return res.status(400).json({ error: "level must be 'central' or 'state'." });
  }
  const safeState = level === "state" ? (state || null) : null;
  const safeCriteria =
    criteria && typeof criteria === "object" && !Array.isArray(criteria)
      ? criteria
      : safeState
        ? { states: [safeState] }
        : {};
  const safeDocs = Array.isArray(documents)
    ? documents.map((d) => String(d).trim()).filter(Boolean)
    : [];
  const safeSteps = Array.isArray(steps)
    ? steps.map((st) => String(st).trim()).filter(Boolean)
    : [];
  try {
    const result = await pool.query(
      `INSERT INTO schemes (id, name, name_hi, level, state, ministry, category, description, official_link, criteria, documents, steps)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        cleanId,
        String(name).trim(),
        name_hi ? String(name_hi).trim() : null,
        level,
        safeState,
        ministry ? String(ministry).trim() : null,
        String(category).trim(),
        description ? String(description).trim() : "",
        official_link ? String(official_link).trim() : "https://www.myscheme.gov.in",
        JSON.stringify(safeCriteria),
        safeDocs,
        JSON.stringify(safeSteps),
      ]
    );
    res.status(201).json({ scheme: result.rows[0] });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "A scheme with this ID already exists." });
    }
    console.error(err);
    res.status(500).json({ error: "Could not create scheme." });
  }
});

// PUT /api/admin/schemes/:id - update an existing scheme
router.put("/schemes/:id", requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { name, name_hi, level, state, ministry, category, description, official_link, criteria, documents, steps } =
    req.body || {};
  const updates = [];
  const values = [];
  let idx = 1;
  if (name !== undefined) {
    updates.push(`name = $${idx++}`);
    values.push(String(name).trim());
  }
  if (name_hi !== undefined) {
    updates.push(`name_hi = $${idx++}`);
    values.push(name_hi ? String(name_hi).trim() : null);
  }
  if (level === "central" || level === "state") {
    updates.push(`level = $${idx++}`);
    values.push(level);
  }
  if (state !== undefined) {
    updates.push(`state = $${idx++}`);
    values.push(state ? String(state).trim() : null);
  }
  if (ministry !== undefined) {
    updates.push(`ministry = $${idx++}`);
    values.push(ministry ? String(ministry).trim() : null);
  }
  if (category !== undefined) {
    updates.push(`category = $${idx++}`);
    values.push(String(category).trim());
  }
  if (description !== undefined) {
    updates.push(`description = $${idx++}`);
    values.push(String(description).trim());
  }
  if (official_link !== undefined) {
    updates.push(`official_link = $${idx++}`);
    values.push(String(official_link).trim());
  }
  if (criteria && typeof criteria === "object" && !Array.isArray(criteria)) {
    updates.push(`criteria = $${idx++}`);
    values.push(JSON.stringify(criteria));
  }
  if (Array.isArray(documents)) {
    updates.push(`documents = $${idx++}`);
    values.push(documents.map((d) => String(d).trim()).filter(Boolean));
  }
  if (Array.isArray(steps)) {
    updates.push(`steps = $${idx++}`);
    values.push(JSON.stringify(steps.map((st) => String(st).trim()).filter(Boolean)));
  }
  if (updates.length === 0) {
    return res.status(400).json({ error: "Nothing to update." });
  }
  try {
    values.push(id);
    const result = await pool.query(
      `UPDATE schemes SET ${updates.join(", ")} WHERE id = $${idx} RETURNING *`,
      values
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Scheme not found." });
    }
    res.json({ scheme: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update scheme." });
  }
});

// DELETE /api/admin/schemes/:id - delete a scheme
router.delete("/schemes/:id", requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query("DELETE FROM schemes WHERE id = $1 RETURNING id", [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Scheme not found." });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete scheme." });
  }
});

module.exports = router;
