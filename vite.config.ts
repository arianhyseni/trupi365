import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// "app" builds the pages that go inside the Android app.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // "v2" leaves behind the wrong files that some browsers kept from updates before 27/12/2026.
  build: { assetsDir: 'assets/v2', outDir: mode === 'app' ? 'dist-app' : 'dist' },
}));
