import { useNavigate } from 'react-router-dom'
import './RouteFallback.css'

interface RouteFallbackProps {
  title?: string
  message?: string
  backTo?: string
  backLabel?: string
}

export function RouteFallback({
  title = '内容不存在',
  message = '该页面所需的数据未找到，可能已被删除或链接已失效。',
  backTo = '/home',
  backLabel = '返回首页',
}: RouteFallbackProps) {
  const navigate = useNavigate()

  return (
    <div className="route-fallback">
      <h2 className="route-fallback__title">{title}</h2>
      <p className="route-fallback__message">{message}</p>
      <button type="button" className="route-fallback__btn" onClick={() => navigate(backTo)}>
        {backLabel}
      </button>
    </div>
  )
}
