import { http } from './client';

export const authApi = {
  /** Current logged-in user (UserResponse) or 401 when anonymous. */
  me: (signal) => http.get('/api/auth/me', { signal }),

  /** Returns { url: "/oauth2/authorization/github" }. */
  loginUrl: () => http.get('/api/auth/login'),

  /** POST /api/auth/logout -> 204. */
  logout: () => http.post('/api/auth/logout'),
};
