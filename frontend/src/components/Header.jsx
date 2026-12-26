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
            <div className="lang-switch" role="group" aria-label="Language">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={lang === opt.value ? "active" : ""}
                  onClick={() => onLangChange(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
          <button type="button" className="nav-btn" onClick={onBrowse}>
            {t(lang, "सभी योजनाएं", "All Schemes")}
          </button>
          <div className="auth-box">
            {user && user.name ? (
              <>
                <span className="userchip">Hi, {user.name}</span>
                <button onClick={onApplications}>My Applications</button>
                <button onClick={onHistory}>My History</button>
                {isAdmin && <button onClick={onAdmin}>Admin</button>}
                <button onClick={onLogout}>Logout</button>
              </>
            ) : (
              <>
                <button onClick={() => onAuth("login")}>Login</button>
                <button onClick={() => onAuth("register")}>Register</button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
