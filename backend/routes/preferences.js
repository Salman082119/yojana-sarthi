// routes/preferences.js
// Cloud-synced per-user preferences (document checklist + saved family profiles).

const express = require("express");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");
const { makeLimiter } = require("../middleware/rateLimit");

const router = express.Router();
const prefsLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  message: "Too many preference updates. Please slow down.",
});

// GET /api/preferences
router.get("/", prefsLimiter, requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT doc_checklist, family_profiles, updated_at FROM user_preferences WHERE user_id = $1",
      [req.userId]
    );
    if (result.rows.length === 0) {
      return res.json({ doc_checklist: {}, family_profiles: [] });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load preferences." });
  }
});

// PUT /api/preferences
router.put("/", prefsLimiter, requireAuth, async (req, res) => {
  const { doc_checklist, family_profiles } = req.body || {};
  const hasDocs = doc_checklist && typeof doc_checklist === "object" && !Array.isArray(doc_checklist);
  const hasProfiles = Array.isArray(family_profiles);
  if (!hasDocs && !hasProfiles) {
    return res.status(400).json({ error: "Provide doc_checklist object or family_profiles array." });
  }

  try {
    const existing = await pool.query(
      "SELECT doc_checklist, family_profiles FROM user_preferences WHERE user_id = $1",
      [req.userId]
    );
    const nextDocs = hasDocs ? doc_checklist : existing.rows[0]?.doc_checklist || {};
    const nextProfiles = hasProfiles
      ? family_profiles.slice(0, 20)
      : existing.rows[0]?.family_profiles || [];

    const result = await pool.query(
      `INSERT INTO user_preferences (user_id, doc_checklist, family_profiles, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         doc_checklist = $2,
         family_profiles = $3,
         updated_at = NOW()
       RETURNING doc_checklist, family_profiles, updated_at`,
      [req.userId, JSON.stringify(nextDocs), JSON.stringify(nextProfiles)]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not save preferences." });
  }
});

module.exports = router;
