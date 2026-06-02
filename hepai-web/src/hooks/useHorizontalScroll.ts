import { useCallback, useEffect, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

type DragState = {
  active: boolean
  startX: number
  startScrollLeft: number
  pointerId: number
}

/** 横向滚动容器：移动端锁定横滑方向，桌面端支持鼠标拖拽 */
export function useHorizontalScroll<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null)
  const dragRef = useRef<DragState>({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    pointerId: -1,
  })

  useEffect(() => {
    const el = ref.current
    if (!el) return

    let startX = 0
    let startY = 0
    let axis: 'x' | 'y' | null = null

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return
      startX = e.touches[0].clientX
      startY = e.touches[0].clientY
      axis = null
    }

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return
      const dx = e.touches[0].clientX - startX
      const dy = e.touches[0].clientY - startY
      if (axis === null) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
        axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      }
      if (axis === 'x') {
        e.preventDefault()
      }
    }

    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    return () => {
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
    }
  }, [])

  const onPointerDown = useCallback((e: ReactPointerEvent<T>) => {
    if (e.pointerType === 'touch') return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if ((e.target as HTMLElement).closest('button')) return

    const el = ref.current
    if (!el) return

    dragRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      pointerId: e.pointerId,
    }
    el.setPointerCapture(e.pointerId)
  }, [])

  const onPointerMove = useCallback((e: ReactPointerEvent<T>) => {
    const drag = dragRef.current
    if (!drag.active || drag.pointerId !== e.pointerId) return

    const el = ref.current
    if (!el) return

    el.scrollLeft = drag.startScrollLeft + (drag.startX - e.clientX)
  }, [])

  const endPointerDrag = useCallback((e: ReactPointerEvent<T>) => {
    const drag = dragRef.current
    if (drag.pointerId !== e.pointerId) return

    dragRef.current.active = false
    ref.current?.releasePointerCapture(e.pointerId)
  }, [])

  return {
    ref,
    scrollProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endPointerDrag,
      onPointerCancel: endPointerDrag,
    },
  }
}
