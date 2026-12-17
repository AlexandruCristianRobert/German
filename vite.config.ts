import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { tutor } from './local/tutor.ts'

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), 'SPRACHWERK_')
  return {
    base: './',
    // The dependency first appears inside a module worker. Prebundle it up
    // front so Vite does not reload the page during a learner's first query.
    optimizeDeps: { include: ['sql.js'] },
    server: { host: '127.0.0.1', port: 5178, strictPort: true, cors: false,
      fs: {deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.voice/**']},
      watch: {ignored:['**/.voice/**', '**/test-results/**']},
      headers: { 'Content-Security-Policy': "frame-ancestors 'none'" } },
    plugins: [react(), {
      name: 'local-tutor',
      apply: 'serve',
      configureServer(server) {
        Object.assign(process.env, env)
        if (server.httpServer) server.middlewares.use(tutor(server.httpServer))
      },
    }],
  }
})
