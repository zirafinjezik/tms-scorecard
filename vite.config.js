import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Base is left as '/' for Vercel. If you ever deploy to a subpath
// (e.g. GitHub Pages under /tms-scorecard/), set base accordingly.
export default defineConfig({
  plugins: [react()],
})
