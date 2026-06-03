export default {
  env: {
    NODE_ENV: '"development"',
    TARO_APP_MOCK_MODE: '"true"',
    TARO_APP_CLOUDBASE_ENABLED: '"false"',
  },
  defineConstants: {
    TARO_APP_MOCK_MODE: 'true',
    TARO_APP_CLOUDBASE_ENABLED: 'false',
    TARO_APP_CLOUDBASE_ENV_ID: '""',
    TARO_APP_MOCK_FALLBACK: 'true',
    /** 启用 CloudBase 登录时改为：
     * TARO_APP_MOCK_MODE: 'false',
     * TARO_APP_CLOUDBASE_ENABLED: 'true',
     * TARO_APP_CLOUDBASE_ENV_ID: '"cloud1-xxxxxxxx"',
     */
  },
  mini: {},
  h5: {},
}
