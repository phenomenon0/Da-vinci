import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 3001,
    strictPort: false,
    allowedHosts: [
      'changes-script-diploma-toward.trycloudflare.com',
      '.trycloudflare.com'
    ],
    hmr: {
      clientPort: 443,
      host: 'changes-script-diploma-toward.trycloudflare.com'
    }
  },
  preview: {
    host: '0.0.0.0',
    port: 3001
  }
})
