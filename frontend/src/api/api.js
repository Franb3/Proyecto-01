// URL base del backend. Se define en el archivo .env como VITE_API_URL
// Si no existe, se usa localhost como valor por defecto
// para que el proyecto funcione "out of the box" en desarrollo.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

/* *
 * Wrapper sobre fetch que centraliza el manejo de errores: si la
 * respuesta no es "ok", lanza un Error con el mensaje que mandó el
 * backend, para que los componentes puedan mostrarlo directamente.
 *
 * @param {string} path - ruta relativa, ej: "/api/art"
 * @param {RequestInit} options - opciones estándar de fetch
 * @returns {Promise<any>} el cuerpo de la respuesta ya parseado como JSON
 */
async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Ocurrió un error inesperado");
  }

  return data;
}

/* *
 * Arma los headers de autenticación cuando hay un token disponible.
 * @param {string|null} token
 */
const authHeaders = (token) => (token ? { Authorization: `Bearer ${token}` } : {});

// --- Obras de arte (CRUD) ---

/* *
 * Lista obras paginadas. Devuelve { items, page, limit, total, totalPages }.
 *
 * @param {{ page?: number, limit?: number, search?: string, sort?: "recent"|"likes", owner?: string }} params
 * @param {string|null} token - si hay sesión, se manda para que el backend calcule "likedByMe"
 */
export const getArts = (params = {}, token) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, value);
    }
  });
  const queryString = query.toString();
  return request(`/api/art${queryString ? `?${queryString}` : ""}`, {
    headers: authHeaders(token),
  });
};

export const createArt = (formData, token) =>
  request("/api/art", {
    method: "POST",
    headers: authHeaders(token), // No se pone Content-Type: el navegador lo arma solo con FormData
    body: formData,
  });

export const updateArt = (id, formData, token) =>
  request(`/api/art/${id}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: formData,
  });

export const deleteArt = (id, token) =>
  request(`/api/art/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });

/* *
 * Alterna el "me gusta" del usuario logueado sobre una obra.
 * Requiere sesión iniciada (el backend responde 401 si no hay token).
 */
export const toggleLike = (id, token) =>
  request(`/api/art/${id}/like`, {
    method: "PUT",
    headers: authHeaders(token),
  });

// --- Usuarios ---

export const registerUser = (username, email, password) =>
  request("/api/users/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password }),
  });

export const loginUser = (email, password) =>
  request("/api/users/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

/* *
 * Arma la URL completa de una imagen guardada en el backend.
 * @param {string} imageUrl - ruta relativa que manda la API, ej: "/uploads/archivo.jpg"
 */
export const resolveImageUrl = (imageUrl) => `${API_URL}${imageUrl}`;
