import { narrativeServer } from './server/narrative.ts'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    react(),
    narrativeServer(loadEnv(mode, process.cwd(), 'NARRATIVE_')),
    ...(mode === 'standalone' ? [viteSingleFile()] : []),
  ],
  build: { outDir: mode === 'standalone' ? 'dist/offline' : 'dist', chunkSizeWarningLimit: 1200 },
  worker: { format: 'es' },
}))
