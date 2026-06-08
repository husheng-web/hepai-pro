/** 仅 NODE_ENV=development 的构建会合并本文件；npm run build:weapp 默认走 prod.ts */
export default {
  env: {
    NODE_ENV: '"development"',
    /** 与下方 defineConstants 保持一致，避免混淆 */
    TARO_APP_MOCK_MODE: '"false"',
    TARO_APP_CLOUDBASE_ENABLED: '"true"',
  },
  defineConstants: {
    TARO_APP_MOCK_MODE: 'false',
    TARO_APP_CLOUDBASE_ENABLED: 'true',
    TARO_APP_CLOUDBASE_ENV_ID: '"cloud1-d5gfbsqj2a99aaf8a"',
    TARO_APP_MOCK_FALLBACK: 'false',
    /** 启用 CloudBase 登录时改为：
     * TARO_APP_MOCK_MODE: 'false',
     * TARO_APP_CLOUDBASE_ENABLED: 'true',
     * TARO_APP_CLOUDBASE_ENV_ID: '"cloud1-xxxxxxxx"',
     */
  },
  mini: {},
  h5: {},
}
