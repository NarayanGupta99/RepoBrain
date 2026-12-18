import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * DevPilot frontend — Vite config.
 *
 * The app is served from http://localhost:3000 (matches the backend's default
 * `app.frontend-url` so the GitHub OAuth success redirect lands on
 * /auth/callback). All /api, /oauth2 and /login traffic is proxied to the
 * Spring Boot backend so the whole app shares one origin and the
 * SameSite=Lax session cookie just works.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendTarget = env.VITE_BACKEND_PROXY_TARGET || 'http://localhost:8080';

  return {
    plugins: [react()],
    server: {
      port: 3000,
      strictPort: true,
      proxy: {
        '/api': { target: backendTarget, changeOrigin: true },
        '/oauth2': { target: backendTarget, changeOrigin: true },
        '/login/oauth2': { target: backendTarget, changeOrigin: true },
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            markdown: ['react-markdown', 'remark-gfm', 'rehype-highlight'],
          },
        },
      },
    },
  };
});
