import { useCallback, useState } from "react";
import { STATES } from "../utils/states";
import {
  GENDER_OPTIONS,
  RESIDENCE_OPTIONS,
  CATEGORY_OPTIONS,
  EDUCATION_OPTIONS,
  OCCUPATION_OPTIONS,
} from "../utils/constants";
import { splitLabel, t } from "../utils/i18n";
import "../styles/form.css";

const AGE_CHIPS = ["22", "35", "50", "62"];
const INCOME_CHIPS = [
  { label: "₹1L", value: "100000" },
  { label: "₹2.5L", value: "250000" },
  { label: "₹5L", value: "500000" },
  { label: "₹8L", value: "800000" },
];
const PROFILES_KEY = "ys_family_profiles";

function loadProfiles() {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function parseSmartQuery(text) {
  const q = text.toLowerCase();
  const patch = {};
  const ageMatch = q.match(/\b(\d{2})\b/);
  if (ageMatch && Number(ageMatch[1]) >= 10 && Number(ageMatch[1]) <= 99) patch.age = ageMatch[1];
  const lakhMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|l)\b/);
  if (lakhMatch) patch.income = String(Math.round(Number(lakhMatch[1]) * 100000));
  if (/\b(kisan|farmer|kheti)\b/.test(q)) {
    patch.occupation = "farmer";
    patch.landOwner = true;
  } else if (/\b(student|padhai|college|school|vidyarthi)\b/.test(q)) {
    patch.occupation = "student";
  } else if (/\b(mazdoor|labor|labour)\b/.test(q)) {
    patch.occupation = "laborer";
  } else if (/\b(unemployed|berozgar|jobless)\b/.test(q)) {
    patch.occupation = "unemployed";
  } else if (/\b(homemaker|grihini|housewife)\b/.test(q)) {
    patch.occupation = "homemaker";
  } else if (/\b(business|self|vyapar)\b/.test(q)) {
    patch.occupation = "self_employed";
  }
  if (/\b(mahila|female|woman|beti|girl|aurat)\b/.test(q)) patch.gender = "female";
  else if (/\b(purush|male|man|ladka)\b/.test(q)) patch.gender = "male";
  if (/\b(rural|gaon|village|gramin)\b/.test(q)) patch.residence = "rural";
  else if (/\b(urban|city|shahar|shahari)\b/.test(q)) patch.residence = "urban";
  if (/\bbpl\b/.test(q)) patch.bpl = true;
  if (/\bwidow|vidhwa\b/.test(q)) patch.widow = true;
  if (/\bdivyang|disab|handicap\b/.test(q)) patch.disability = true;
  if (/\b(no pucca|kaccha|kachha|ghar nahi)\b/.test(q)) patch.noPucca = true;
  if (/\bsc\b/.test(q)) patch.category = "sc";
  else if (/\bst\b/.test(q)) patch.category = "st";
  else if (/\bobc\b/.test(q)) patch.category = "obc";
  else if (/\bews\b/.test(q)) patch.category = "ews";
  else if (/\bgeneral\b/.test(q)) patch.category = "general";
  const matchedState = STATES.find(
    (s) => s !== "All-India / Central Only" && q.includes(s.toLowerCase())
  );
  if (matchedState) patch.state = matchedState;
  else if (/\bup\b/.test(q)) patch.state = "Uttar Pradesh";
  else if (/\bmp\b/.test(q)) patch.state = "Madhya Pradesh";
  else if (/\bap\b/.test(q)) patch.state = "Andhra Pradesh";
  else if (/\bjk|j&k\b/.test(q)) patch.state = "Jammu & Kashmir";
  else if (/\bdelhi\b/.test(q)) patch.state = "Delhi (NCT)";
  return patch;
}

export default function EligibilityForm({
  formData,
  lang = "both",
  profiles: externalProfiles,
  onSaveProfiles,
  onChange,
  onApplyPatch,
  onReset,
  onSubmit,
  onToast,
  isChecking,
}) {
  const showLandSize = formData.landOwner || formData.occupation === "farmer";
  const [localProfiles, setLocalProfiles] = useState(loadProfiles);
  const profiles = externalProfiles || localProfiles;
  const [profileName, setProfileName] = useState("");
  const [smartText, setSmartText] = useState("");

  const filledChecks = [
    Boolean(formData.age),
    Boolean(formData.gender),
    Boolean(formData.residence),
    Boolean(formData.income),
    Boolean(formData.category),
    Boolean(formData.education),
  ];
  const filledCount = filledChecks.filter(Boolean).length;
  const pct = Math.round((filledCount / filledChecks.length) * 100);

  const handlePill = useCallback(
    (key, value) => {
      onChange(key, value);
    },
    [onChange]
  );

  function saveProfile() {
    const label = profileName.trim();
    if (!label) {
      onToast && onToast("Profile naam daalein (e.g. Papa, Self).", "error");
      return;
    }
    const next = [...profiles.filter((p) => p.name.toLowerCase() !== label.toLowerCase()), { name: label, data: { ...formData } }];
    if (onSaveProfiles) onSaveProfiles(next);
    else setLocalProfiles(next);
    setProfileName("");
    try {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(next));
    } catch {
      // ignore quota error
    }
    onToast && onToast(`Profile "${label}" saved!`, "success");
  }

  function removeProfile(name) {
    const next = profiles.filter((p) => p.name !== name);
    if (onSaveProfiles) onSaveProfiles(next);
    else setLocalProfiles(next);
    try {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function handleSmartFill(e) {
    e.preventDefault();
    const patch = parseSmartQuery(smartText);
    const keys = Object.keys(patch);
    if (!keys.length) {
      onToast && onToast('Try: "UP kisan 35 1 lakh BPL"', "info");
      return;
    }
    if (onApplyPatch) onApplyPatch(patch);
    else keys.forEach((k) => onChange(k, patch[k]));
    onToast && onToast(`Auto-filled ${keys.length} field${keys.length === 1 ? "" : "s"}!`, "success");
    setSmartText("");
  }

  return (
    <section className="ledger">
      <div className="ledger-head">
        <div>
          <h2>{t(lang, "अपनी जानकारी भरें", "Your Details")}</h2>
          <p className="sub">{t(lang, "पात्रता जांचने के लिए भरें", "Fill in your details to check eligibility")}</p>
        </div>
        {onReset && (
          <button type="button" className="reset-link-btn" onClick={onReset}>
            ↺ Reset
          </button>
        )}
      </div>

      <form className="smart-bar" onSubmit={handleSmartFill}>
        <input
          type="text"
          placeholder='Quick fill: "UP kisan 35 1 lakh BPL"'
          value={smartText}
          onChange={(e) => setSmartText(e.target.value)}
        />
        <button type="submit">Fill</button>
      </form>

      <div className="profiles-box">
        <div className="profiles-save-row">
          <input
            type="text"
            placeholder="Save profile (e.g. Self, Parents)"
            value={profileName}
            onChange={(e) => setProfileName(e.target.value)}
          />
          <button type="button" onClick={saveProfile}>
            Save
          </button>
        </div>
        {profiles.length > 0 && (
          <div className="quick-chips">
            {profiles.map((p) => (
              <span key={p.name} className="profile-chip">
                <button
                  type="button"
                  className="profile-load"
                  onClick={() => {
                    onApplyPatch ? onApplyPatch(p.data) : Object.entries(p.data).forEach(([k, v]) => onChange(k, v));
                    onToast && onToast(`Loaded "${p.name}"`, "info");
                  }}
                >
                  {p.name}
                </button>
                <button type="button" className="profile-del" aria-label={`Remove ${p.name}`} onClick={() => removeProfile(p.name)}>
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="progress-wrap">
        <div className="progress-meta">
          <span>Profile completeness</span>
          <span className="mono">{filledCount}/6</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="age">{t(lang, "आयु (वर्ष)", "Age (years)")}</label>
        <input
          type="number"
          id="age"
          min="0"
          max="120"
          placeholder="e.g. 28"
          value={formData.age}
          onChange={(e) => onChange("age", e.target.value)}
        />
        <div className="quick-chips">
          {AGE_CHIPS.map((val) => (
            <button
              key={val}
              type="button"
              className={`quick-chip${String(formData.age) === val ? " active" : ""}`}
              onClick={() => onChange("age", val)}
            >
              {val} yrs
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label>{t(lang, "लिंग", "Gender")}</label>
        <div className="radio-row">
          {GENDER_OPTIONS.map((g) => (
            <button
              key={g.value}
              type="button"
              className={`pill${formData.gender === g.value ? " active" : ""}`}
              data-val={g.value}
              onClick={() => handlePill("gender", g.value)}
            >
              {splitLabel(lang, g.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="state">{t(lang, "राज्य / केंद्र शासित प्रदेश", "State or UT")}</label>
        <select id="state" value={formData.state} onChange={(e) => onChange("state", e.target.value)}>
          {STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label>{t(lang, "क्षेत्र", "Residence Area")}</label>
        <div className="radio-row">
          {RESIDENCE_OPTIONS.map((r) => (
            <button
              key={r.value}
              type="button"
              className={`pill${formData.residence === r.value ? " active" : ""}`}
              onClick={() => handlePill("residence", r.value)}
            >
              {splitLabel(lang, r.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="income">{t(lang, "वार्षिक पारिवारिक आय", "Annual Family Income")}</label>
        <div className="input-wrap">
          <span className="input-prefix">₹</span>
          <input
            type="number"
            id="income"
            min="0"
            placeholder="e.g. 120000"
            value={formData.income}
            onChange={(e) => onChange("income", e.target.value)}
          />
        </div>
        <div className="quick-chips">
          {INCOME_CHIPS.map((chip) => (
            <button
              key={chip.value}
              type="button"
              className={`quick-chip${String(formData.income) === chip.value ? " active" : ""}`}
              onClick={() => onChange("income", chip.value)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="education">{t(lang, "शिक्षा", "Education")}</label>
        <select
          id="education"
          value={formData.education}
          onChange={(e) => onChange("education", e.target.value)}
        >
          <option value="">{t(lang, "— चुनें —", "— Select —")}</option>
          {EDUCATION_OPTIONS.map((ed) => (
            <option key={ed.value} value={ed.value}>
              {splitLabel(lang, ed.label)}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="familySize">{t(lang, "परिवार के सदस्य", "Family Size (members)")}</label>
        <input
          type="number"
          id="familySize"
          min="1"
          max="30"
          placeholder="e.g. 4"
          value={formData.familySize}
          onChange={(e) => onChange("familySize", e.target.value)}
        />
      </div>

      {showLandSize && (
        <div className="field">
          <label htmlFor="landSizeAcres">{t(lang, "कृषि भूमि (एकड़ में)", "Agricultural Land (acres)")}</label>
          <input
            type="number"
            id="landSizeAcres"
            min="0"
            step="0.1"
            placeholder="e.g. 1.5"
            value={formData.landSizeAcres}
            onChange={(e) => onChange("landSizeAcres", e.target.value)}
          />
        </div>
      )}

      <div className="field">
        <label>{t(lang, "श्रेणी", "Category")}</label>
        <div className="radio-row">
          {CATEGORY_OPTIONS.map((c) => (
            <button
              key={c.value}
              type="button"
              className={`pill${formData.category === c.value ? " active" : ""}`}
              onClick={() => handlePill("category", c.value)}
            >
              {splitLabel(lang, c.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="occupation">{t(lang, "व्यवसाय", "Occupation")}</label>
        <select
          id="occupation"
          value={formData.occupation}
          onChange={(e) => onChange("occupation", e.target.value)}
        >
          {OCCUPATION_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {splitLabel(lang, o.label)}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label>{t(lang, "अतिरिक्त जानकारी", "Additional details")}</label>
        <div className="check-grid">
          <label className="check-inline">
            <input
              type="checkbox"
              id="landOwner"
              checked={formData.landOwner}
              onChange={(e) => onChange("landOwner", e.target.checked)}
            />
            {t(lang, "कृषि भूमि है", "Owns agricultural land")}
          </label>
          <label className="check-inline">
            <input
              type="checkbox"
              id="bpl"
              checked={formData.bpl}
              onChange={(e) => onChange("bpl", e.target.checked)}
            />
            BPL {t(lang, "राशन कार्ड", "Ration Card")}
          </label>
          <label className="check-inline">
            <input
              type="checkbox"
              id="disability"
              checked={formData.disability}
              onChange={(e) => onChange("disability", e.target.checked)}
            />
            {t(lang, "दिव्यांग", "Person with disability")}
          </label>
          <label className="check-inline">
            <input
              type="checkbox"
              id="widow"
              checked={formData.widow}
              onChange={(e) => onChange("widow", e.target.checked)}
            />
            {t(lang, "विधवा", "Widow")}
          </label>
          <label className="check-inline">
            <input
              type="checkbox"
              id="noPucca"
              checked={formData.noPucca}
              onChange={(e) => onChange("noPucca", e.target.checked)}
            />
            {t(lang, "पक्का घर नहीं है", "No pucca house")}
          </label>
        </div>
      </div>

      <button type="button" className="submit-btn" id="checkBtn" onClick={onSubmit} disabled={isChecking}>
        {isChecking
          ? t(lang, "जांच रहे हैं...", "Checking...")
          : t(lang, "पात्रता जांचें", "Check Eligibility")}
      </button>
    </section>
  );
}
