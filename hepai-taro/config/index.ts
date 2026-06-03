import path from 'path'
import CopyWebpackPlugin from 'copy-webpack-plugin'
import devConfig from './dev'
import prodConfig from './prod'

const config = {
  projectName: 'hepai-taro',
  date: '2026-5-25',
  designWidth: 390,
  deviceRatio: {
    640: 2.34 / 2,
    750: 1,
    828: 1.81 / 2,
    390: 2,
  },
  sourceRoot: 'src',
  outputRoot: 'dist',
  plugins: ['@tarojs/plugin-framework-react'],
  defineConstants: {
    /** 编译期注入；运行时代码请读 services/config.ts，勿用 process.env */
    TARO_APP_MOCK_MODE: 'true',
    TARO_APP_CLOUDBASE_ENABLED: 'false',
    TARO_APP_CLOUDBASE_ENV_ID: '""',
    TARO_APP_MOCK_FALLBACK: 'true',
  },
  copy: {
    patterns: [{ from: 'src/assets/figma', to: 'dist/assets/figma' }],
    options: {},
  },
  framework: 'react',
  compiler: 'webpack5',
  cache: {
    enable: false,
  },
  mini: {
    postcss: {
      pxtransform: {
        enable: true,
        config: {},
      },
      cssModules: {
        enable: true,
        config: {
          namingPattern: 'module',
          generateScopedName: '[name]__[local]___[hash:base64:5]',
        },
      },
    },
    webpackChain(chain) {
      chain.plugin('copy-figma').use(CopyWebpackPlugin, [
        {
          patterns: [
            {
              from: path.resolve(__dirname, '../src/assets/figma'),
              to: path.resolve(__dirname, '../dist/assets/figma'),
            },
          ],
        },
      ])
    },
  },
  h5: {
    publicPath: '/',
    staticDirectory: 'static',
    postcss: {
      autoprefixer: {
        enable: true,
      },
      cssModules: {
        enable: true,
        config: {
          namingPattern: 'module',
          generateScopedName: '[name]__[local]___[hash:base64:5]',
        },
      },
    },
  },
}

export default function mergeConfig(merge) {
  if (process.env.NODE_ENV === 'development') {
    return merge({}, config, devConfig)
  }
  return merge({}, config, prodConfig)
}
