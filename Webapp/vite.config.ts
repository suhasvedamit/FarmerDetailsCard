import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

import { cloudflare } from "@cloudflare/vite-plugin";

const PLACEHOLDER_GA_IDS = new Set(['G-XXXXXXXXXX', 'G-XXXXXXXX']);

function googleAnalyticsPlugin(measurementId: string): Plugin {
  const gaId = measurementId.trim();
  const isEnabled = Boolean(gaId) && !PLACEHOLDER_GA_IDS.has(gaId.toUpperCase());

  return {
    name: 'google-analytics-gtag',
    transformIndexHtml(html) {
      if (!isEnabled) return html;
      const safeJsonId = JSON.stringify(gaId);
      return {
        html,
        tags: [
          {
            tag: 'script',
            attrs: {
              async: true,
              src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`,
            },
            injectTo: 'head',
          },
          {
            tag: 'script',
            children: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', ${safeJsonId}, {
  send_page_view: false,
  allow_google_signals: false,
  allow_ad_personalization_signals: false
});`,
            injectTo: 'head',
          },
        ],
      };
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const gaMeasurementId = env.VITE_GA_MEASUREMENT_ID || process.env.VITE_GA_MEASUREMENT_ID || '';

  return {
    plugins: [react(), cloudflare(), googleAnalyticsPlugin(gaMeasurementId)],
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
  };
});