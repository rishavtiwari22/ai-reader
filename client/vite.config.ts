import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  /**
   * Phone mode (`npm run dev:phone`, i.e. `vite --mode phone`):
   * - HTTPS on the local network, so the in-app camera (getUserMedia) is allowed.
   * - No dev WebSocket (so no HMR): mobile browsers drop the socket whenever the app goes to
   *   the background (e.g. while taking a photo), and Vite reloads the page when it reconnects,
   *   wiping the photo that was just taken. `hmr: false` alone still opens the socket.
   */
  const phone = mode === 'phone';
  return {
    plugins: [react(), tailwindcss(), ...(phone ? [basicSsl()] : [])],
    server: {
      port: 5173,
      host: phone ? true : undefined,
      ws: phone ? false : undefined,
      // In development the React app calls /api/* on its own origin and Vite forwards it to Express.
      proxy: { '/api': env.API_PROXY_TARGET || 'http://localhost:5050' },
    },
  };
});
