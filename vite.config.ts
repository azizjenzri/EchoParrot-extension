import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'https://app.echoparrot.com',
        changeOrigin: true,
        secure: true
      }
    }
  },
  preview: {
    port: 3000
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@components': resolve(__dirname, 'src/components'),
      '@utils': resolve(__dirname, 'src/utils')
    }
  },
  build: {
    outDir: 'dist',
    // Matches manifest-chrome.json's minimum_chrome_version (88) / manifest-firefox.json's
    // strict_min_version (109.0) and tsconfig.app.json's target - documents the contract
    // explicitly instead of relying on Vite's implicit default.
    target: 'es2020',
    sourcemap: true,
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'index.html'),
        background: resolve(__dirname, 'src/background/background.ts'),
        content: resolve(__dirname, 'src/content/content.ts')
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === 'content.css') return '[name].[ext]';
          return 'assets/[name].[ext]';
        }
      }
    }
  }
});
