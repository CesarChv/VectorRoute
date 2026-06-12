import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";

/** Inicio de sesión / registro contra /api/auth. Con sesión activa muestra el usuario. */
export default function AuthPanel({ onAuthChanged }) {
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
          <h3>Cuenta</h3>
          <button
            className="link danger"
            data-tip="Cierra la sesión en este navegador"
            onClick={() => {
              logout();
              onAuthChanged?.();
            }}
          >
            Salir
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
      setErr(ex.message || "No se pudo iniciar sesión.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sb-sec">
      <div className="sb-sec-head">
        <h3>Cuenta</h3>
        <div className="seg">
          <button className={mode === "login" ? "on" : ""} onClick={() => setMode("login")}>
            Entrar
          </button>
          <button className={mode === "register" ? "on" : ""} onClick={() => setMode("register")}>
            Crear
          </button>
        </div>
      </div>
      <form className="auth-form" onSubmit={submit}>
        <div className="field">
          <label>Email</label>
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
            <label>Nombre de usuario</label>
            <input value={userName} onChange={(e) => setUserName(e.target.value)} required />
          </div>
        )}
        <div className="field">
          <label>Contraseña</label>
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
          {busy ? "Un momento…" : mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
        </button>
        <div className="auth-hint mut">
          Con sesión iniciada, cada cálculo se guarda en tu historial.
        </div>
      </form>
    </section>
  );
}
