const fs = require('node:fs')
const androidConfig = process.env.GOOGLE_SERVICES_JSON || (fs.existsSync('./google-services.json') ? './google-services.json' : '')

// Android builds can receive the native Firebase configuration via an EAS file variable.
module.exports = ({ config }) => ({
  ...config,
  plugins: [...(config.plugins || []), './plugins/withWindowsObjectPaths'],
  android: {
    ...config.android,
    ...(androidConfig ? { googleServicesFile: androidConfig } : {}),
  },
  extra: {
    ...config.extra,
    ...(process.env.EXPO_PUBLIC_EAS_PROJECT_ID ? { eas: { projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID } } : {}),
  },
})
