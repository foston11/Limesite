import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages serves project sites from /<repo>/; local dev stays at /.
const base = process.env.GITHUB_ACTIONS ? '/Limesite/' : '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react()],
})
