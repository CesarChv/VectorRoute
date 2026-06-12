import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext.jsx";

/** Inicio de sesión / registro contra /api/auth. Con sesión activa muestra el usuario. */
export default function AuthPanel({ onAuthChanged }) {
  const { t } = useTranslation();
  const { user, login, register, logout } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) {
    return (
      <section className="sb-sec">
        <div className="sb-sec-head">
          <h3>{t("auth.title")}</h3>
          <button
            className="link danger"
            data-tip={t("auth.logoutTip")}
            onClick={() => {
              logout();
              onAuthChanged?.();
            }}
          >
            {t("auth.logout")}
          </button>
        </div>
        <div className="auth-user">
          <span className="auth-avatar">{user.userName.slice(0, 1).toUpperCase()}</span>
          <div>
            <div className="wp-name">{user.userName}</div>
            <div className="wp-coord mut">{user.email}</div>
          </div>
        </div>
      </section>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(email, userName, password);
      onAuthChanged?.();
    } catch (ex) {
      // el backend manda un código estable; se traduce aquí, con su mensaje como respaldo
      setErr(t(`errors.${ex.code}`, { defaultValue: ex.message || t("auth.fail") }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sb-sec">
      <div className="sb-sec-head">
        <h3>{t("auth.title")}</h3>
        <div className="seg">
          <button className={mode === "login" ? "on" : ""} onClick={() => setMode("login")}>
            {t("auth.loginTab")}
          </button>
          <button className={mode === "register" ? "on" : ""} onClick={() => setMode("register")}>
            {t("auth.registerTab")}
          </button>
        </div>
      </div>
      <form className="auth-form" onSubmit={submit}>
        <div className="field">
          <label>{t("auth.email")}</label>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        {mode === "register" && (
          <div className="field">
            <label>{t("auth.userName")}</label>
            <input value={userName} onChange={(e) => setUserName(e.target.value)} required />
          </div>
        )}
        <div className="field">
          <label>{t("auth.password")}</label>
          <input
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={mode === "register" ? 8 : undefined}
          />
        </div>
        {err && <div className="err">{err}</div>}
        <button className="btn-primary" disabled={busy}>
          {busy ? t("auth.busy") : mode === "login" ? t("auth.login") : t("auth.register")}
        </button>
        <div className="auth-hint mut">{t("auth.hint")}</div>
      </form>
    </section>
  );
}
