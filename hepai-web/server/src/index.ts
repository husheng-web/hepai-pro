import cors from 'cors'
import express from 'express'
import authRoutes from './routes/auth.js'
import activitiesRoutes from './routes/activities.js'
import matchesRoutes from './routes/matches.js'
import meetupsRoutes from './routes/meetups.js'
import crmRoutes from './routes/crm.js'
import scanRoutes from './routes/scan.js'
import aiRoutes from './routes/ai.js'
import notificationsRoutes from './routes/notifications.js'
import { prisma } from './db/client.js'
import { sendOk } from './utils/response.js'

const app = express()
const PORT = Number(process.env.PORT) || 3000

app.use(
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://127.0.0.1:4173'],
    credentials: true,
  }),
)
app.use(express.json())

app.get('/api/v1/health', (_req, res) => {
  return sendOk(res, { status: 'ok' })
})

app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/activities', activitiesRoutes)
app.use('/api/v1/matches', matchesRoutes)
app.use('/api/v1/meetups', meetupsRoutes)
app.use('/api/v1/crm', crmRoutes)
app.use('/api/v1/scan', scanRoutes)
app.use('/api/v1/ai', aiRoutes)
app.use('/api/v1/notifications', notificationsRoutes)

async function start() {
  try {
    await prisma.$connect()
    await prisma.user.count()
  } catch (err) {
    console.error(
      'Database not ready. Run: npm run server:db:push && npm run server:db:seed',
    )
    console.error(err)
    process.exit(1)
  }

  app.listen(PORT, () => {
    console.log(`hepai stub API listening on http://localhost:${PORT}/api/v1`)
  })
}

start()
