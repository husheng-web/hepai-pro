import { PropsWithChildren } from 'react'
import { useLaunch } from '@tarojs/taro'
import { AppStoreProvider } from './store/appStore'
import { applyLightStatusBar } from './utils/systemLayout'
import { apiConfig } from './services/config'
import { authDebugLog } from './utils/authDebug'
import { safeInitWxCloud } from './utils/wxCloud'
import './app.scss'

function App({ children }: PropsWithChildren) {
  useLaunch(() => {
    applyLightStatusBar()
    authDebugLog('[auth debug] app launch apiConfig', { ...apiConfig })
    safeInitWxCloud()
  })

  return <AppStoreProvider>{children}</AppStoreProvider>
}

export default App
