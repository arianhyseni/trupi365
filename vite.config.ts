import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // "v2" leaves behind the wrong files that some browsers kept from updates before 27/12/2026.
  build: { assetsDir: 'assets/v2' },
});
