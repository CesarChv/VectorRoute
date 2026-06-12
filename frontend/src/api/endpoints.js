import { api } from "./client.js";

/* Configuración del cliente (modo de mapa, centro inicial) */
export const fetchConfig = () => api("/api/config");

/* API de mapas propia (modo procedural) */
export const fetchMapData = () => api("/api/map");

export const searchPlaces = (term, lang = "es") =>
  api(`/api/places?search=${encodeURIComponent(term)}&lang=${encodeURIComponent(lang)}`);

/* Rutas */
export const calculateRoutes = (waypoints, maxOptions = 3) =>
  api("/api/routes/calculate", {
    method: "POST",
    body: {
      waypoints: waypoints.map((w) => ({ lat: w.lat, lng: w.lng, name: w.name })),
      maxOptions,
    },
  });

export const fetchRouteHistory = () => api("/api/routes");
export const fetchRouteDetail = (id) => api(`/api/routes/${id}`);
export const deleteRoute = (id) => api(`/api/routes/${id}`, { method: "DELETE" });

/* Autenticación */
export const register = (email, userName, password) =>
  api("/api/auth/register", { method: "POST", body: { email, userName, password } });

export const login = (email, password) =>
  api("/api/auth/login", { method: "POST", body: { email, password } });
