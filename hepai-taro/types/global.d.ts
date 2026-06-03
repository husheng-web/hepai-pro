/// <reference types="@tarojs/taro" />

/** Taro defineConstants 编译期注入（见 config/index.ts） */
declare const TARO_APP_MOCK_MODE: boolean
declare const TARO_APP_CLOUDBASE_ENABLED: boolean
declare const TARO_APP_CLOUDBASE_ENV_ID: string
declare const TARO_APP_MOCK_FALLBACK: boolean

declare namespace NodeJS {
  interface ProcessEnv {
    TARO_ENV: 'weapp' | 'swan' | 'alipay' | 'h5' | 'rn' | 'tt' | 'quickapp' | 'qq' | 'jd'
  }
}
