import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./hooks/useAuth";
import { apiGet, apiPost, apiPut, apiPatch, apiDelete } from "./utils/api";
import { useModal } from "./hooks/useModal";
import { useDocChecklist } from "./hooks/useDocChecklist";
import { escapeHtml, t } from "./utils/i18n";
import Header from "./components/Header";
import EligibilityForm from "./components/EligibilityForm";
import ResultsPanel from "./components/ResultsPanel";
import Footer from "./components/Footer";
import AuthModal from "./components/modals/AuthModal";
import BrowseModal from "./components/modals/BrowseModal";
import HistoryModal from "./components/modals/HistoryModal";
import ApplicationsModal from "./components/modals/ApplicationsModal";
import AdminModal from "./components/modals/AdminModal";
import CompareModal from "./components/modals/CompareModal";

const EMPTY_FORM = {
  age: "",
  gender: null,
  state: "All-India / Central Only",
  residence: null,
  income: "",
  education: "",
  familySize: "",
  landSizeAcres: "",
  category: null,
  occupation: "farmer",
  landOwner: false,
  bpl: false,
  disability: false,
  widow: false,
  noPucca: false,
};

// Email links deep-link with #reset?token=... or #verify?token=..., so the auth
// modal must open on load even though the user never clicked "Login".
function opensAuthFromHash() {
  const hash = window.location.hash || "";
  return hash.startsWith("#reset?") || hash.startsWith("#verify?");
}

// The service worker is a progressive enhancement: it only works on a secure
// origin, so registration is skipped on plain-http LAN addresses.
function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const isSecure =
    location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (!isSecure) return;
  window.addEventListener(
    "load",
    () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    },
    { once: true }
  );
}

export default function App() {
  const { token, user, isAdmin, login, register, logout } = useAuth();

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [result, setResult] = useState(null);
  const [isChecking, setIsChecking] = useState(false);
  const [schemeTotal, setSchemeTotal] = useState("...");
  const [appsCache, setAppsCache] = useState([]);
  const [error, setError] = useState("");
  const [verifyNote, setVerifyNote] = useState("");
  const [toast, setToast] = useState(null);
  const [showTop, setShowTop] = useState(false);
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem("ys_lang") || "both";
    } catch {
      return "both";
    }
  });
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("ys_theme") || "light";
    } catch {
      return "light";
    }
  });
  const [compareList, setCompareList] = useState([]);
  const [familyProfiles, setFamilyProfiles] = useState(() => {
    try {
      const raw = localStorage.getItem("ys_family_profiles");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const toastTimerRef = useRef(null);
  const prefsHydratedRef = useRef(false);
  const { checkedMap, isDocChecked, toggleDoc, replaceChecklist } = useDocChecklist();

  const handleSaveProfiles = useCallback(
    (next) => {
      setFamilyProfiles(next);
      try {
        localStorage.setItem("ys_family_profiles", JSON.stringify(next));
      } catch {
        // ignore
      }
      if (token) {
        apiPut("/api/preferences", { family_profiles: next }).catch(() => {});
      }
    },
    [token]
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("ys_theme", theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const changeLang = useCallback((nextLang) => {
    setLang(nextLang);
    try {
      localStorage.setItem("ys_lang", nextLang);
    } catch {
      // ignore
    }
  }, []);

  const showToast = useCallback((text, type = "info") => {
    setToast({ text, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const authModal = useModal(opensAuthFromHash());
  const browseModal = useModal();
  const historyModal = useModal();
  const applicationsModal = useModal();
  const adminModal = useModal();
  const compareModal = useModal();
  const printAreaRef = useRef(null);
  const schemesCacheRef = useRef(null);

  const updateField = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const applyFormPatch = useCallback((patch) => {
    setFormData((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleCompare = useCallback(
    (scheme) => {
      setCompareList((prev) => {
        if (prev.some((s) => s.id === scheme.id)) {
          return prev.filter((s) => s.id !== scheme.id);
        }
        if (prev.length >= 3) {
          showToast("Max 3 schemes compare kar sakte hain.", "info");
          return prev;
        }
        return [...prev, scheme];
      });
    },
    [showToast]
  );

  const isCompared = useCallback(
    (schemeId) => compareList.some((s) => s.id === schemeId),
    [compareList]
  );

  // Stable identity: the modals put this in effect dependency lists, so a new
  // function on every render would refetch in a loop.
  const loadSchemes = useCallback(async () => {
    if (schemesCacheRef.current) return schemesCacheRef.current;
    const data = await apiGet("/api/schemes");
    schemesCacheRef.current = data.schemes;
    return data.schemes;
  }, []);

  const loadApplicationsSilently = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiGet("/api/applications");
      setAppsCache(data.applications || []);
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    registerServiceWorker();
    let cancelled = false;
    // Priming the cache here means the Browse/History modals usually render
    // from the ref without a second round trip.
    apiGet("/api/schemes")
      .then((data) => {
        if (cancelled) return;
        schemesCacheRef.current = data.schemes;
        setSchemeTotal(data.total);
      })
      .catch(() => {
        if (!cancelled) setSchemeTotal("?");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!token) {
      prefsHydratedRef.current = false;
      return;
    }
    let cancelled = false;
    apiGet("/api/applications")
      .then((data) => {
        if (!cancelled) setAppsCache(data.applications || []);
      })
      .catch(() => {});
    apiGet("/api/preferences")
      .then((prefs) => {
        if (cancelled) return;
        if (prefs.doc_checklist && Object.keys(prefs.doc_checklist).length > 0) {
          replaceChecklist(prefs.doc_checklist);
        }
        if (Array.isArray(prefs.family_profiles) && prefs.family_profiles.length > 0) {
          setFamilyProfiles(prefs.family_profiles);
          try {
            localStorage.setItem("ys_family_profiles", JSON.stringify(prefs.family_profiles));
          } catch {
            // ignore
          }
        }
        prefsHydratedRef.current = true;
      })
      .catch(() => {
        prefsHydratedRef.current = true;
      });
    return () => {
      cancelled = true;
    };
  }, [token, replaceChecklist]);

  useEffect(() => {
    if (!token || !prefsHydratedRef.current) return;
    const timer = setTimeout(() => {
      apiPut("/api/preferences", { doc_checklist: checkedMap }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [token, checkedMap]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    function onScroll() {
      setShowTop(window.scrollY > 420);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key !== "Escape") return;
      if (compareModal.isOpen) compareModal.close();
      else if (adminModal.isOpen) adminModal.close();
      else if (applicationsModal.isOpen) applicationsModal.close();
      else if (historyModal.isOpen) historyModal.close();
      else if (browseModal.isOpen) browseModal.close();
      else if (authModal.isOpen) authModal.close();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [compareModal, adminModal, applicationsModal, historyModal, browseModal, authModal]);

  function handleLogout() {
    logout();
    setAppsCache([]);
    setVerifyNote("");
  }

  async function resendVerification() {
    setVerifyNote("");
    try {
      await apiPost("/api/auth/resend-verification", {});
      setVerifyNote("Verification link bhej diya. Apna inbox check karein.");
    } catch (e) {
      setVerifyNote(e.message || "Link nahi bheja ja saka. Thodi der baad try karein.");
    }
  }

  async function runCheck(overrideData) {
    setIsChecking(true);
    setError("");
    try {
      const source = overrideData || formData;
      const payload = { ...source };
      Object.keys(payload).forEach((k) => {
        if (payload[k] === "" || payload[k] === null) payload[k] = null;
      });
      const data = await apiPost("/api/check", payload);
      setResult(data);
      if (window.innerWidth < 960) {
        setTimeout(() => {
          document.getElementById("resultsSection")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      }
      showToast(`${data.count} eligible scheme${data.count === 1 ? "" : "s"} found!`, "success");
    } catch {
      setError("Server se connect nahi ho paya. Backend chalu hai check karein.");
      setResult(null);
      showToast("Server se connect nahi ho paya.", "error");
    } finally {
      setIsChecking(false);
    }
  }

  async function toggleTrack(schemeId) {
    if (!token) {
      authModal.open();
      return { needsLogin: true };
    }
    const idx = appsCache.findIndex((a) => a.scheme_id === schemeId);
    const wasTracked = idx !== -1;
    try {
      if (wasTracked) {
        await apiDelete(`/api/applications/${encodeURIComponent(schemeId)}`);
      } else {
        await apiPost("/api/applications", { scheme_id: schemeId, status: "saved" });
      }
      await loadApplicationsSilently();
      showToast(wasTracked ? "Removed from tracking." : "Added to My Applications!", "success");
      return { tracked: !wasTracked };
    } catch (e) {
      showToast(e.message || "Could not update tracking.", "error");
      return { error: e.message };
    }
  }

  function isTracked(schemeId) {
    return appsCache.some((a) => a.scheme_id === schemeId);
  }

  async function changeAppStatus(schemeId, status) {
    try {
      await apiPatch(`/api/applications/${encodeURIComponent(schemeId)}`, { status });
      await loadApplicationsSilently();
      showToast("Application status updated.", "success");
    } catch (e) {
      showToast(e.message || "Status update nahi hua.", "error");
    }
  }

  async function deleteApp(schemeId) {
    try {
      await apiDelete(`/api/applications/${encodeURIComponent(schemeId)}`);
      await loadApplicationsSilently();
      showToast("Removed from applications.", "info");
    } catch (e) {
      showToast(e.message || "Delete nahi hua.", "error");
    }
  }

  function rerunCheck(inputData) {
    const nextData = {
      age: inputData.age ?? "",
      gender: inputData.gender ?? null,
      state: inputData.state || "All-India / Central Only",
      residence: inputData.residence ?? null,
      income: inputData.income ?? "",
      education: inputData.education || "",
      familySize: inputData.familySize ?? "",
      landSizeAcres: inputData.landSizeAcres ?? "",
      category: inputData.category ?? null,
      occupation: inputData.occupation || "farmer",
      landOwner: !!inputData.landOwner,
      bpl: !!inputData.bpl,
      disability: !!inputData.disability,
      widow: !!inputData.widow,
      noPucca: !!inputData.noPucca,
    };
    setFormData(nextData);
    historyModal.close();
    window.scrollTo({ top: 0, behavior: "smooth" });
    runCheck(nextData);
  }

  function buildShareText() {
    const lines = ["योजना सारथी — पात्र योजनाएं / Eligible Schemes:"];
    if (!result || result.count === 0) lines.push("कोई योजना नहीं मिली / No schemes matched.");
    else {
      result.matches.forEach((m) => {
        lines.push(`• ${m.name}${m.official_link ? " — " + m.official_link : ""}`);
      });
    }
    return lines.join("\n");
  }

  function whatsappShare() {
    const countLabel = schemeTotal && schemeTotal !== "..." && schemeTotal !== "?" ? schemeTotal : "132";
    const text = result
      ? buildShareText()
      : `योजना सारथी — Check your eligibility for ${countLabel}+ Indian Government Schemes:\nhttps://yojana-sarthi-t9bc.onrender.com`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  function buildSingleSchemeText(scheme) {
    const lines = [
      `${scheme.name}${scheme.name_hi ? ` (${scheme.name_hi})` : ""}`,
      scheme.description ? `\n${scheme.description}` : "",
      scheme.ministry ? `\nMinistry/Dept: ${scheme.ministry}` : "",
      Array.isArray(scheme.documents) && scheme.documents.length
        ? `\nDocuments: ${scheme.documents.slice(0, 5).join(", ")}`
        : "",
      scheme.official_link ? `\nOfficial Portal: ${scheme.official_link}` : "",
    ];
    return lines.filter(Boolean).join("");
  }

  function copyScheme(scheme) {
    const text = buildSingleSchemeText(scheme);
    if (!navigator.clipboard) {
      showToast("Clipboard available nahi hai.", "error");
      return;
    }
    navigator.clipboard
      .writeText(text)
      .then(() => showToast("Scheme details copied!", "success"))
      .catch(() => showToast("Copy failed.", "error"));
  }

  function whatsappScheme(scheme) {
    const text = buildSingleSchemeText(scheme);
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  function handleQuickProfile(data) {
    const nextData = { ...EMPTY_FORM, ...data };
    setFormData(nextData);
    runCheck(nextData);
  }

  function shareResults() {
    if (!result) return;
    const text = buildShareText();
    if (navigator.share) {
      navigator.share({ title: "Yojana Saarthi — Eligible Schemes", text }).catch(() => {});
    } else {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          showToast("Results copied to clipboard!", "success");
        })
        .catch(() => {
          showToast("Clipboard copy failed.", "error");
        });
    }
  }

  function printResults() {
    if (!result) return;
    const head = `
      <h1>योजना सारथी — Eligible Schemes (पात्र योजनाएं)</h1>
      <p class="p-sub">Checked on ${escapeHtml(new Date().toLocaleDateString("en-IN"))} at ${escapeHtml(new Date().toLocaleTimeString("en-IN"))} — ${escapeHtml(result.count)} eligible, ${escapeHtml(result.nearCount)} almost eligible.</p>`;
    const list = result.matches.length
      ? result.matches
          .map(
            (m) => `
            <div class="p-scheme">
              <h3>${escapeHtml(m.name)}${m.name_hi ? " (" + escapeHtml(m.name_hi) + ")" : ""}</h3>
              <p>${escapeHtml(m.description)}</p>
              <p><b>Ministry:</b> ${escapeHtml(m.ministry)} &nbsp;•&nbsp; <b>Level:</b> ${m.level === "central" ? "Central" : escapeHtml(m.state)}</p>
              <p>Official portal: <a href="${escapeHtml(m.official_link)}">${escapeHtml(m.official_link)}</a></p>
            </div>`
          )
          .join("")
      : `<p>कोई योजना नहीं मिली। / No schemes matched this time.</p>`;
    const foot = `<p class="p-foot">This is a general guidance tool — always verify eligibility on the official portal before applying.</p>`;
    if (printAreaRef.current) {
      printAreaRef.current.innerHTML = head + list + foot;
      window.print();
    }
  }

  return (
    <>
      <Header
        user={user}
        isAdmin={isAdmin}
        lang={lang}
        onLangChange={changeLang}
        theme={theme}
        onToggleTheme={toggleTheme}
        onAuth={authModal.open}
        onBrowse={browseModal.open}
        onApplications={applicationsModal.open}
        onHistory={historyModal.open}
        onAdmin={adminModal.open}
        onLogout={handleLogout}
      />

      {token && user && user.email_verified === false && (
        <div className="verify-banner">
          <span>Email abhi verify nahi hua hai. Inbox mein verification link check karein.</span>
          <button type="button" onClick={resendVerification}>
            Resend verification link
          </button>
          {verifyNote && <span className="verify-note">{verifyNote}</span>}
        </div>
      )}

      <div className="disclaimer">
        <b>{t(lang, "जानकारी हेतु", "For information only")}:</b>{" "}
        {t(
          lang,
          "यह टूल एक सामान्य मार्गदर्शक है। आवेदन से पहले आधिकारिक पोर्टल पर पात्रता की पुष्टि करें।",
          "This is a guidance tool — always verify on the scheme's official portal before applying."
        )}
      </div>

      <main className="page-main">
        <EligibilityForm
          formData={formData}
          lang={lang}
          profiles={familyProfiles}
          onSaveProfiles={handleSaveProfiles}
          onChange={updateField}
          onApplyPatch={applyFormPatch}
          onReset={() => {
            setFormData(EMPTY_FORM);
            setResult(null);
            setError("");
            showToast("Form reset ho gaya.", "info");
          }}
          onSubmit={() => runCheck()}
          onToast={showToast}
          isChecking={isChecking}
        />

        <ResultsPanel
          result={result}
          schemeTotal={schemeTotal}
          isChecking={isChecking}
          error={error}
          lang={lang}
          onShare={shareResults}
          onWhatsAppShare={whatsappShare}
          onPrint={printResults}
          onBrowse={browseModal.open}
          onQuickProfile={handleQuickProfile}
          onCopyScheme={copyScheme}
          onWhatsAppScheme={whatsappScheme}
          isTracked={isTracked}
          onToggleTrack={toggleTrack}
          isDocChecked={isDocChecked}
          onToggleDoc={toggleDoc}
          isCompared={isCompared}
          onToggleCompare={toggleCompare}
          token={token}
        />
      </main>

      <Footer />
      <div id="printArea" ref={printAreaRef} />

      {compareList.length > 0 && (
        <div className="compare-bar">
          <span>
            <b>{compareList.length}</b> scheme{compareList.length === 1 ? "" : "s"} selected
          </span>
          <div className="compare-bar-actions">
            <button type="button" className="empty-cta" style={{ marginTop: 0 }} onClick={compareModal.open}>
              Compare now →
            </button>
            <button type="button" className="filter-chip" onClick={() => setCompareList([])}>
              Clear
            </button>
          </div>
        </div>
      )}

      {showTop && (
        <button
          type="button"
          className={`back-to-top${compareList.length > 0 ? " shifted" : ""}`}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          title="Back to top"
        >
          ↑
        </button>
      )}

      {toast && (
        <div className="toast-wrap" role="status" aria-live="polite">
          <div className={`toast ${toast.type}`}>{toast.text}</div>
        </div>
      )}

      {compareModal.isOpen && (
        <CompareModal
          isOpen={compareModal.isOpen}
          onClose={compareModal.close}
          schemes={compareList}
          onRemove={(id) => setCompareList((prev) => prev.filter((s) => s.id !== id))}
        />
      )}

      {authModal.isOpen && (
        <AuthModal
          isOpen={authModal.isOpen}
          onClose={authModal.close}
          onLogin={login}
          onRegister={register}
        />
      )}
      {browseModal.isOpen && (
        <BrowseModal
          isOpen={browseModal.isOpen}
          onClose={browseModal.close}
          loadSchemes={loadSchemes}
          isTracked={isTracked}
          onToggleTrack={toggleTrack}
        />
      )}
      {historyModal.isOpen && (
        <HistoryModal
          isOpen={historyModal.isOpen}
          onClose={historyModal.close}
          token={token}
          onRerun={rerunCheck}
          loadSchemes={loadSchemes}
        />
      )}
      {applicationsModal.isOpen && (
        <ApplicationsModal
          isOpen={applicationsModal.isOpen}
          onClose={applicationsModal.close}
          appsCache={appsCache}
          onLoadApps={loadApplicationsSilently}
          onChangeStatus={changeAppStatus}
          onDelete={deleteApp}
        />
      )}
      {adminModal.isOpen && (
        <AdminModal isOpen={adminModal.isOpen} onClose={adminModal.close} token={token} />
      )}
    </>
  );
}
