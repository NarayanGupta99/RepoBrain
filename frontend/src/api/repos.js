import { http } from './client';

export const reposApi = {
  /**
   * List the user's repositories.
   * refresh=true re-syncs from the GitHub API; refresh=false uses stored rows.
   */
  list: (refresh = true, signal) => http.get(`/api/repos?refresh=${refresh}`, { signal }),

  /** Single repository. */
  get: (id) => http.get(`/api/repos/${id}`),

  /** Indexing status (IndexStatusResponse). Note: backend serialises it as `Id`. */
  status: (id) => http.get(`/api/repos/${id}/status`),

  /** Start (async) indexing. Returns 202 + RepositoryResponse. */
  index: (id) => http.post(`/api/repos/${id}/index`),
};
