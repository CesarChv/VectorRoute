/* Cliente HTTP mínimo: añade el JWT si existe y normaliza errores ProblemDetails. */

const TOKEN_KEY = "vectorroute.token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    /** Código estable del backend (EMAIL_TAKEN, INVALID_CREDENTIALS…) para traducir el mensaje. */
    this.code = code;
  }
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let detail = response.statusText;
    let code;
    try {
      const problem = await response.json();
      detail = problem.detail || problem.title || detail;
      code = problem.code;
    } catch {
      /* cuerpo no JSON */
    }
    throw new ApiError(response.status, detail, code);
  }
  if (response.status === 204) return null;
  return response.json();
}
