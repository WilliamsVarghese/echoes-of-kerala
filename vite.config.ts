import { defineConfig } from 'vite'

export default defineConfig({
  server: { host: '127.0.0.1', port: 5180 },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@dimforge/')) return 'physics'
          if (id.includes('/node_modules/@recast-navigation/')) return 'navigation'
          if (id.includes('/node_modules/three/')) return 'three'
        },
      },
    },
  },
})
