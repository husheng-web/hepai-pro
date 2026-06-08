import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useRef, useState } from 'react'
import { PageShell } from '../../components/layout/PageShell'
import { EmptyState } from '../../components/ui/EmptyState'
import { assets } from '../../constants/assets'
import { navigateTo } from '../../utils/navigation'
import { showToast } from '../../utils/toast'
import { getScanRoute, mockScanResult, navigateScanResult, parseScanResult, type ParsedScanResult } from '../../services/scanService'
import styles from './index.module.scss'

/** Only shown in dev mode (or when explicitly enabled) */
const ENABLE_DEV_PANEL = process.env.NODE_ENV === 'development'

export default function ScanPage() {
  const [result, setResult] = useState<ParsedScanResult | null>(null)
  const [scanning, setScanning] = useState(false)
  const scanAttemptRef = useRef(false)

  useEffect(() => {
    if (scanAttemptRef.current) return
    scanAttemptRef.current = true
    void doScan()
  }, [])

  const doScan = async () => {
    if (scanning) return
    setScanning(true)
    setResult(null)

    try {
      const res = await Taro.scanCode({})
      const raw = (res.result ?? '').trim()
      console.log('[scan] raw result:', raw)
      if (!raw) {
        setResult({ ok: false, type: 'invalid', error: '未识别到二维码内容' })
        return
      }
      const parsed = parseScanResult(raw)
      setResult(parsed)

      // Auto-navigate for valid results
      if (parsed.ok) {
        const navOk = await navigateScanResult(parsed)
        if (!navOk) {
          showToast('页面跳转失败，请重试')
        }
      }
    } catch (e: any) {
      const msg = e?.errMsg ?? String(e)
      if (msg && /cancel/.test(msg)) {
        showToast('已取消扫码')
        Taro.navigateBack({ delta: 1 }).catch(() => {})
        return
      }
      console.error('[scan] error:', msg)
      setResult({ ok: false, type: 'invalid', error: msg || '扫码失败' })
    } finally {
      setScanning(false)
    }
  }

  const handleRescan = () => {
    scanAttemptRef.current = false
    setResult(null)
    void doScan()
  }

  const handleMock = (type: ParsedScanResult['type']) => {
    const r = mockScanResult(type)
    setResult(r)
    if (r.ok) {
      void navigateScanResult(r)
    }
  }

  // Render invalid / processing state
  if (result && !result.ok) {
    return (
      <PageShell
        headerProps={{ title: '扫码识别', variant: 'back', showBack: true, showScan: false, showBell: false }}
      >
        <View className={styles.page}>
          <View className={styles.errorWrap}>
            <View className={styles.errorIcon}>
              <Image src={assets.scan.stateD.invalid} mode="aspectFit" />
            </View>
            <Text className={styles.errorTitle}>无法识别</Text>
            <Text className={styles.errorDesc}>{result.error || '该二维码无法被识别'}</Text>
          </View>
          <View className={styles.actions}>
            <View className={styles.btnPrimary} onClick={handleRescan}>
              <Text>重新扫码</Text>
            </View>
            <View className={styles.btnSecondary} onClick={() => Taro.navigateBack({ delta: 1 }).catch(() => {})}>
              <Text>返回</Text>
            </View>
          </View>
          {ENABLE_DEV_PANEL && (
            <View className={styles.devPanel}>
              <Text className={styles.devTitle}>开发测试</Text>
              <View className={styles.devBtns}>
                <View className={styles.devBtn} onClick={() => handleMock('user_card')}>
                  <Text>名片码</Text>
                </View>
                <View className={styles.devBtn} onClick={() => handleMock('activity_invite')}>
                  <Text>活动码</Text>
                </View>
                <View className={styles.devBtn} onClick={() => handleMock('meetup_recognition')}>
                  <Text>相认码</Text>
                </View>
                <View className={styles.devBtn} onClick={() => handleMock('invalid')}>
                  <Text>无效码</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      </PageShell>
    )
  }

  return (
    <PageShell
      headerProps={{ title: '扫码识别', variant: 'back', showBack: true, showScan: false, showBell: false }}
    >
      <View className={styles.page}>
        <View className={styles.scanningWrap}>
          <View className={styles.scanFrame}>
            <View className={styles.scanCorner + ' ' + styles.scanCornerTL} />
            <View className={styles.scanCorner + ' ' + styles.scanCornerTR} />
            <View className={styles.scanCorner + ' ' + styles.scanCornerBL} />
            <View className={styles.scanCorner + ' ' + styles.scanCornerBR} />
            <View className={styles.scanLine} />
          </View>
          <Text className={styles.scanHint}>将二维码放入框内，即可自动扫描</Text>
        </View>

        {result && result.ok && (
          <View className={styles.successBanner}>
            <Text className={styles.successText}>{result.title} — {result.targetId}</Text>
            <Text className={styles.successSub}>正在跳转…</Text>
          </View>
        )}

        {ENABLE_DEV_PANEL && (
          <View className={styles.devPanel}>
            <Text className={styles.devTitle}>开发测试</Text>
            <View className={styles.devBtns}>
              <View className={styles.devBtn} onClick={() => handleMock('user_card')}>
                <Text>名片码</Text>
              </View>
              <View className={styles.devBtn} onClick={() => handleMock('activity_invite')}>
                <Text>活动码</Text>
              </View>
              <View className={styles.devBtn} onClick={() => handleMock('meetup_recognition')}>
                <Text>相认码</Text>
              </View>
              <View className={styles.devBtn} onClick={() => handleMock('invalid')}>
                <Text>无效码</Text>
              </View>
            </View>
          </View>
        )}
      </View>
    </PageShell>
  )
}
