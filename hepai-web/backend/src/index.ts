import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import aiRouter from './routes/ai.js'

const app = express()
const PORT = Number(process.env.PORT) || 8787

app.use(
  cors({
    origin: ['http://127.0.0.1:5173', 'http://localhost:5173'],
    methods: ['GET', 'POST', 'OPTIONS'],
  }),
)
app.use(express.json({ limit: '256kb' }))

app.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok' } })
})

app.use('/api/ai', aiRouter)

app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Not found' })
})

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[backend] unhandled error:', err)
  res.status(500).json({ success: false, error: 'Internal server error' })
})

app.listen(PORT, () => {
  console.log(`hepai AI backend listening on http://localhost:${PORT}`)
})
