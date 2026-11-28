import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';

function serveOnnxAssets(): Plugin {
  return {
    name: 'serve-onnx-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = req.url || '';
        const cleanUrl = rawUrl.split('?')[0];
        if (cleanUrl.startsWith('/ort-wasm')) {
          const fileName = path.basename(cleanUrl);
          const filePath = path.resolve(__dirname, 'node_modules/onnxruntime-web/dist', fileName);
          if (fs.existsSync(filePath)) {
            const ext = path.extname(fileName);
            if (ext === '.wasm') {
              res.setHeader('Content-Type', 'application/wasm');
            } else if (ext === '.mjs' || ext === '.js') {
              res.setHeader('Content-Type', 'application/javascript');
            }
            res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
            res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
            return fs.createReadStream(filePath).pipe(res);
          }
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = req.url || '';
        const cleanUrl = rawUrl.split('?')[0];
        if (cleanUrl.startsWith('/ort-wasm')) {
          const fileName = path.basename(cleanUrl);
          const filePath = path.resolve(__dirname, 'node_modules/onnxruntime-web/dist', fileName);
          if (fs.existsSync(filePath)) {
            const ext = path.extname(fileName);
            if (ext === '.wasm') {
              res.setHeader('Content-Type', 'application/wasm');
            } else if (ext === '.mjs' || ext === '.js') {
              res.setHeader('Content-Type', 'application/javascript');
            }
            res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
            res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
            return fs.createReadStream(filePath).pipe(res);
          }
        }
        next();
      });
    },
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      if (fs.existsSync(distDir)) {
        const srcDir = path.resolve(__dirname, 'node_modules/onnxruntime-web/dist');
        const files = ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'];
        for (const file of files) {
          const srcFile = path.join(srcDir, file);
          const dstFile = path.join(distDir, file);
          if (fs.existsSync(srcFile)) {
            fs.copyFileSync(srcFile, dstFile);
          }
        }
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), serveOnnxAssets()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    exclude: ['onnxruntime-web'],
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
