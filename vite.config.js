import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normId = id.replace(/\\/g, '/');
          if (!normId.includes('/node_modules/')) return undefined;
          if (
            normId.includes('/node_modules/react/') ||
            normId.includes('/node_modules/react-dom/') ||
            normId.includes('/node_modules/scheduler/') ||
            normId.includes('/node_modules/react-router')
          ) {
            return 'vendor-react';
          }
          if (normId.includes('/node_modules/gsap/')) {
            return 'vendor-gsap';
          }
          if (normId.includes('/node_modules/appwrite/')) {
            return 'vendor-appwrite';
          }
          if (normId.includes('/node_modules/lucide-react/')) {
            return 'vendor-icons';
          }
          if (
            normId.includes('/node_modules/zod/') ||
            normId.includes('/node_modules/react-hook-form/') ||
            normId.includes('/node_modules/@hookform/')
          ) {
            return undefined;
          }
          if (normId.includes('/node_modules/dompurify/')) {
            return undefined;
          }
          if (
            normId.includes('/node_modules/@tiptap/') ||
            normId.includes('/node_modules/prosemirror') ||
            normId.includes('/node_modules/orderedmap/') ||
            normId.includes('/node_modules/rope-sequence/') ||
            normId.includes('/node_modules/w3c-keyname/') ||
            normId.includes('/node_modules/linkifyjs/')
          ) {
            return undefined;
          }
          return 'vendor-misc';
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});

