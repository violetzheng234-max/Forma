import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

function deepseekProxy(apiKey) {
  const handle = async (req, res, next) => {
    const path = req.url?.split('?')[0]
    if (path !== '/api/coach' || req.method !== 'POST') return next()

    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    let payload
    try {
      payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
    } catch {
      res.statusCode = 400
      res.end(JSON.stringify({ error: 'Invalid JSON' }))
      return
    }

    if (!apiKey) {
      res.statusCode = 503
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'DeepSeek API key is not configured' }))
      return
    }

    try {
      const upstream = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: payload.model || 'deepseek-chat',
          messages: payload.messages || [],
          temperature: payload.temperature ?? 0.5,
          stream: true,
        }),
      })

      if (!upstream.ok) {
        const errText = await upstream.text()
        res.statusCode = upstream.status
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ error: errText.slice(0, 500) }))
        return
      }

      res.statusCode = 200
      res.setHeader('Content-Type', 'text/event-stream')
      res.setHeader('Cache-Control', 'no-cache')
      res.setHeader('Connection', 'keep-alive')

      const reader = upstream.body.getReader()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        res.write(Buffer.from(value))
      }
      res.end()
    } catch (err) {
      if (!res.headersSent) {
        res.statusCode = 502
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ error: err.message || 'DeepSeek request failed' }))
      } else {
        res.end()
      }
    }
  }

  return {
    name: 'deepseek-proxy',
    configureServer(server) {
      server.middlewares.use(handle)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handle)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), deepseekProxy(env.DEEPSEEK_API_KEY)],
    optimizeDeps: {
      exclude: ['@mediapipe/tasks-vision'],
    },
    server: {
      host: '127.0.0.1',
      port: 5173,
      allowedHosts: ['.trycloudflare.com'],
    },
  }
})
