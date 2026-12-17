import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: false,
  },
  preview: {
    port: 4173,
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /[\\/]node_modules[\\/](react|react-dom|react-router-dom|react-router)[\\/]/,
              priority: 40,
            },
            {
              name: 'charts-vendor',
              test: /[\\/]node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor)[\\/]/,
              priority: 30,
            },
            {
              name: 'motion-vendor',
              test: /[\\/]node_modules[\\/](motion|framer-motion)[\\/]/,
              priority: 25,
            },
            {
              name: 'forms-vendor',
              test: /[\\/]node_modules[\\/](react-hook-form|@hookform|zod)[\\/]/,
              priority: 20,
            },
            {
              name: 'query-vendor',
              test: /[\\/]node_modules[\\/](@tanstack|axios|react-hot-toast)[\\/]/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
});
