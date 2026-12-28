import { defineConfig } from 'vite'
import { checkRelease } from './scripts/release.ts'

export default defineConfig({
  plugins: [
    {
      name: 'check-public-files',
      apply: 'build',
      async buildStart() {
        await checkRelease('public')
      },
    },
  ],
  server: {
    host: '127.0.0.1',
    port: 5180,
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key,pfx,p12,bundle,log}',
        '**/.git/**',
        '.dev.vars*',
        '.npmrc',
        '**/.wrangler/**',
        '**/.colab-backups/**',
        '*.local.ipynb',
        '**/.vite/*.{md,txt,py}',
      ],
    },
  },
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
