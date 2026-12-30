import { checkApi } from './api-smoke.mjs'
const origin = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '')
if (!origin || !/^https?:\/\//.test(origin)) throw Error('Set EXPO_PUBLIC_API_URL before running this test')
const result = await checkApi(origin, summary => console.log(JSON.stringify(summary,null,2)))
if (result.failed.length) process.exitCode=1
