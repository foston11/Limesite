import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The site is served from the root of the custom domain (foston-1120.net).
// Use '/chrome/' instead if the custom domain is removed and Pages falls back to /<repo>/.
// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [react()],
})
