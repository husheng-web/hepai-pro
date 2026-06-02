import type { Request, Response, NextFunction } from 'express'
import { getSession } from './state.js'
import { sendFail } from './response.js'

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return sendFail(res, '未登录', 'AUTH_UNAUTHORIZED', 401)
  }
  const token = header.slice(7)
  const session = getSession(token)
  if (!session) {
    return sendFail(res, '登录已失效', 'AUTH_UNAUTHORIZED', 401)
  }
  req.token = token
  next()
}

declare global {
  namespace Express {
    interface Request {
      token?: string
    }
  }
}
