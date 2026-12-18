/**
 * Thin fetch wrapper for the Spring Boot backend.
 *
 * - Sends the session cookie on every request (`credentials: 'include'`).
 * - Uses `VITE_API_BASE_URL` when set, otherwise hits the same origin (the
 *   Vite dev proxy forwards /api & co. to the backend).
 * - Normalises errors into `ApiError` and keeps the JSON error body.
 * - Dispatches `auth:unauthorized` on 401 so the AuthProvider can log out.
 */

export const BASE_URL = import.meta.env?.VITE_API_BASE_URL ?? '';

export class ApiError extends Error {
  constructor(status, message, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export async function request(path, { method = 'GET', body, headers = {}, signal } = {}) {
  const init = {
    method,
    credentials: 'include',
    headers: { ...headers },
    signal,
  };

  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  const res = await fetch(`${BASE_URL}${path}`, init);

  if (res.status === 401) {
    window.dispatchEvent(new Event('auth:unauthorized'));
  }

  if (!res.ok) {
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, data?.message || res.statusText, data);
  }

  if (res.status === 204) return null;

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return res.json();

  return res.text();
}

export const http = {
  get: (path, opts) => request(path, { ...opts }),
  post: (path, body, opts) => request(path, { method: 'POST', body, ...opts }),
  put: (path, body, opts) => request(path, { method: 'PUT', body, ...opts }),
  del: (path, opts) => request(path, { method: 'DELETE', ...opts }),
};
