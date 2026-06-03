import { useCallback, useState } from 'react'
import { useToast } from '../components/ui/Toast'
import { useAppActions } from './useAppActions'
import { copyTextToClipboard } from '../utils/helpers'

export function useIcebreakers(userId: string | undefined) {
  const toast = useToast()
  const { getIcebreakers } = useAppActions()
  const [loading, setLoading] = useState(false)
  const [topics, setTopics] = useState<string[]>([])
  const [isFallback, setIsFallback] = useState(false)
  const [generated, setGenerated] = useState(false)

  const refresh = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    try {
      const res = await getIcebreakers(userId, { preferAiBackend: true })
      const list = res.data?.icebreakers ?? res.data?.topics ?? []
      if (list.length > 0) {
        setTopics(list.slice(0, 3))
        setIsFallback(Boolean(res.data?.isFallback))
        setGenerated(true)
        if (res.data?.isFallback) {
          toast.show('AI 暂时不可用，已为你生成基础破冰建议。')
        }
      } else {
        toast.show('生成失败，请稍后重试')
      }
    } catch {
      toast.show('AI 暂时不可用，已为你生成基础破冰建议。')
    } finally {
      setLoading(false)
    }
  }, [userId, getIcebreakers, toast])

  const copyTopic = useCallback(
    async (text: string, successMessage = '已复制话题') => {
      const ok = await copyTextToClipboard(text)
      toast.show(ok ? successMessage : '复制失败，请手动复制')
    },
    [toast],
  )

  return {
    loading,
    topics,
    isFallback,
    generated,
    refresh,
    copyTopic,
  }
}
