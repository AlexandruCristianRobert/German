import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { tutor, whisperReady } from './local/tutor.ts'

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), 'SPRACHWERK_')
  return {
    base: './',
    define: { __LOCAL_SPEECH__: mode === 'development' && whisperReady(env) },
    worker: { format: 'es' },
    // These dependencies first appear inside workers. Prebundle them
    // so the dev server never reloads during a learner's first run.
    optimizeDeps: { include: ['sql.js','yaml','quickjs-emscripten-core','@jitl/quickjs-wasmfile-release-sync'] },
    server: { host: '127.0.0.1', port: 5178, strictPort: true, cors: false,
      fs: {deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.voice/**']},
      watch: {ignored:['**/.voice/**', '**/test-results/**']},
      headers: { 'Content-Security-Policy': "frame-ancestors 'none'" } },
    plugins: [react(), {
      name: 'local-tutor',
      apply: 'serve',
      configureServer(server) {
        if (server.httpServer) server.middlewares.use(tutor(server.httpServer,env))
      },
    }],
  }
})
