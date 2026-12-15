import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/K-Chess/',
  test: { environment: 'jsdom', setupFiles: './src/test/setup.ts' },
})