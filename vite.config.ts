import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative paths, so the built files work from any folder of any static host.
  base: './',
  plugins: [react()],
  build: {
    // The polyfill would add a fetch() call; the app makes no requests of its own.
    modulePreload: false,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
