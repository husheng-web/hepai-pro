import type { Response } from 'express'

export interface ApiBody<T = unknown> {
  success: boolean
  data: T | null
  message?: string
  code?: string
  error?: string
}

export function ok<T>(data: T, message = ''): ApiBody<T> {
  return { success: true, data, message, code: 'OK' }
}

export function fail(message: string, code = 'ERROR', status = 400): ApiBody<null> {
  return { success: false, data: null, message, error: message, code }
}

export function sendOk<T>(res: Response, data: T, message = '') {
  return res.status(200).json(ok(data, message))
}

export function sendFail(res: Response, message: string, code = 'ERROR', status = 400) {
  return res.status(status).json(fail(message, code))
}
