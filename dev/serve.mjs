// Zero-dependency dev server: serves the repo root with CORS + no-cache.
//   node dev/serve.mjs [port]   → http://localhost:8787/  (harness)
// The extension is also reachable from the online editor at http://localhost:8787/hydra-scanimate.js
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const port = Number(process.argv[2] || process.env.PORT || 8787)
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.md': 'text/markdown', '.css': 'text/css' }

createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (path === '/') path = '/dev/index.html'
  const file = normalize(join(root, path))
  const headers = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' }
  if (!file.startsWith(root)) { res.writeHead(403, headers).end(); return }
  try {
    const body = await readFile(file)
    res.writeHead(200, { ...headers, 'Content-Type': types[extname(file)] || 'application/octet-stream' }).end(body)
    console.log(200, path)
  } catch {
    res.writeHead(404, headers).end('not found')
    console.log(404, path)
  }
}).listen(port, '127.0.0.1', () => console.log(`hydra-scanimate dev → http://localhost:${port}/`))
