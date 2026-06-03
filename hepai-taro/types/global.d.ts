/// <reference types="@tarojs/taro" />

declare namespace NodeJS {
  interface ProcessEnv {
    TARO_ENV: 'weapp' | 'swan' | 'alipay' | 'h5' | 'rn' | 'tt' | 'quickapp' | 'qq' | 'jd'
    TARO_APP_CLOUD_ENV?: string
    TARO_APP_MOCK_MODE?: string
    TARO_APP_CLOUDBASE_ENABLED?: string
  }
}
