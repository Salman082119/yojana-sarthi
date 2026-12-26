import { useEffect, useRef, useState } from "react";
import { LANG_OPTIONS, t } from "../utils/i18n";

export default function Header({
  user,
  isAdmin,
  lang = "both",
  onLangChange,
  theme = "dark",
  onToggleTheme,
  onAuth,
  onBrowse,
  onApplications,
  onHistory,
  onAdmin,
  onLogout,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function onEsc(e) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [menuOpen]);

  const runMenuAction = (fn) => {
    setMenuOpen(false);
    if (fn) fn();
  };

  return (
    <header>
      <div className="header-row">
        <div className="brand">
          <div className="emblem">यो</div>
          <div>
            <h1>
              {lang === "en" ? "Yojana Saarthi" : "योजना सारथी"}{" "}
              {lang === "both" && (
                <span style={{ fontSize: "15px", fontWeight: 400, color: "#c9bfa0" }}>Yojana Saarthi</span>
              )}
            </h1>
            <p className="tagline">
              {t(lang, "सरकारी योजना पात्रता रजिस्टर", "Government Scheme Eligibility Register")}
            </p>
          </div>
        </div>
        <div className="header-actions">
          {onToggleTheme && (
            <button
              type="button"
              className="theme-btn"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              title="Switch Light / Dark theme"
            >
              {theme === "light" ? "🌙 Dark" : "☀️ Light"}
            </button>
          )}
          {onLangChange && (
            <select
              className="lang-select"
              aria-label="Language"
              value={lang}
              onChange={(e) => onLangChange(e.target.value)}
            >
              {LANG_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}
          <button type="button" className="nav-btn" onClick={onBrowse}>
            {t(lang, "सभी योजनाएं", "All Schemes")}
          </button>
          <div className="auth-box">
            {user && user.name ? (
              <div className="user-menu-wrap" ref={menuRef}>
                <button
                  type="button"
                  className="user-menu-trigger"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                >
                  <span className="user-avatar" aria-hidden="true">
                    {String(user.name).trim().charAt(0).toUpperCase() || "U"}
                  </span>
                  <span className="user-name-text">{user.name}</span>
                  <span aria-hidden="true">{menuOpen ? "▲" : "▾"}</span>
                </button>
                {menuOpen && (
                  <div className="user-dropdown" role="menu">
                    <div className="user-dropdown-head">
                      <b>{user.name}</b>
                      {user.email && <small>{user.email}</small>}
                    </div>
                    <button type="button" role="menuitem" onClick={() => runMenuAction(onApplications)}>
                      📋 {t(lang, "मेरे आवेदन", "My Applications")}
                    </button>
                    <button type="button" role="menuitem" onClick={() => runMenuAction(onHistory)}>
                      🕘 {t(lang, "मेरा इतिहास", "My History")}
                    </button>
                    {isAdmin && (
                      <button type="button" role="menuitem" onClick={() => runMenuAction(onAdmin)}>
                        🛡️ {t(lang, "एडमिन", "Admin")}
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      className="logout-item"
                      onClick={() => runMenuAction(onLogout)}
                    >
                      ↪ {t(lang, "लॉगआउट", "Logout")}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <button type="button" onClick={() => onAuth("login")}>
                  {t(lang, "लॉगिन", "Login")}
                </button>
                <button type="button" onClick={() => onAuth("register")}>
                  {t(lang, "रजिस्टर", "Register")}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
