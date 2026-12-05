import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

import { cloudflare } from "@cloudflare/vite-plugin";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), cloudflare()],
  envPrefix: ['VITE_'],
  // Serve from root "/" for custom domain cardstudio.vedamit.com and clean SPA routes (/farmer, etc.)
  base: '/',
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          'pdfjs': ['pdfjs-dist'],
          'tesseract': ['tesseract.js'],
          'jspdf': ['jspdf'],
          'vendor-react': ['react', 'react-dom'],
          'vendor-supabase': ['@supabase/supabase-js'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
  optimizeDeps: {
    include: ['pdfjs-dist', 'tesseract.js', 'qrcode', 'jspdf']
  }
});