export default async function handler(request) {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 })
  }

  const apiKey = process.env.DEEPSEEK_API_KEY
  if (!apiKey) {
    return Response.json({ error: 'DeepSeek API key is not configured' }, { status: 503 })
  }

  let payload
  try {
    payload = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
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
      return Response.json({ error: errText.slice(0, 500) }, { status: upstream.status })
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (err) {
    return Response.json({ error: err.message || 'DeepSeek request failed' }, { status: 502 })
  }
}
