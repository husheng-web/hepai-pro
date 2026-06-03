import { PropsWithChildren } from 'react'
import { useLaunch } from '@tarojs/taro'
import { AppStoreProvider } from './store/appStore'
import './app.scss'

function App({ children }: PropsWithChildren) {
  useLaunch(() => {
    if (process.env.TARO_ENV === 'weapp') {
      const envId = process.env.TARO_APP_CLOUD_ENV
      wx.cloud.init({
        ...(envId ? { env: envId } : {}),
        traceUser: true,
      })
    }
  })

  return <AppStoreProvider>{children}</AppStoreProvider>
}

export default App
