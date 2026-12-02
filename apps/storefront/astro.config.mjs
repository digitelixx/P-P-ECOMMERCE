import { defineConfig } from 'astro/config';

const adminProxy = {
  target: 'http://localhost:5173',
  changeOrigin: true,
  ws: true,
};

export default defineConfig({
  output: 'static',
  vite: {
    server: {
      proxy: {
        '/admin': adminProxy,
        '/superadmin': adminProxy,
        '/@vite': adminProxy,
        '/@react-refresh': adminProxy,
        '/src/main.tsx': adminProxy,
        '/src/App.tsx': adminProxy,
        '/src/styles': adminProxy,
        '/src/lib': adminProxy,
        '/src/pages/admin': adminProxy,
        '/node_modules/.vite': adminProxy,
      },
    },
  },
});
