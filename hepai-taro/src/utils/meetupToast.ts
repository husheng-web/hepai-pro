import type { ApiResponse } from '../services/types'
import { showToast } from './toast'

/** 约见写操作成功 Toast */
export function showMeetupActionToast(
  _res: ApiResponse<unknown>,
  successMessage: string,
): void {
  showToast(successMessage)
}
