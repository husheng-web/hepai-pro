import { PropsWithChildren } from 'react'
import { useLaunch } from '@tarojs/taro'
import { AppStoreProvider } from './store/appStore'
import { applyLightStatusBar } from './utils/systemLayout'
import { safeInitWxCloud } from './utils/wxCloud'
import './app.scss'

function App({ children }: PropsWithChildren) {
  useLaunch(() => {
    applyLightStatusBar()
    safeInitWxCloud()
  })

  return <AppStoreProvider>{children}</AppStoreProvider>
}

export default App
