import { contactProgress, savedMessage } from '../src/models/contact.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { summarize, choices } from '../src/models/verdict.ts'
import { readResponse, Failure } from '../src/http.ts'
import { googleDestination, validateGoogleStart } from '../src/google.ts'

test('four verdicts with no numerical rating', () => {
  assert.deepEqual(choices, ['Masterpiece', 'Worth Watching', 'Casual Watch', 'Skip'])
})
test('empty votes produce no winner', () => assert.deepEqual(summarize({}), {total:0,leader:undefined}))
test('a tie stays undecided', () => assert.deepEqual(summarize({Skip:2,Masterpiece:2}), {total:4,leader:undefined}))
test('only supported verdicts count', () => assert.deepEqual(summarize({'9':5,'Casual Watch':1,Skip:3}), {total:4,leader:'Skip'}))
test('accept JSON objects and arrays', async () => {
  for(const value of [{ready:true}, []]) assert.deepEqual(await readResponse(Response.json(value)),value)
})
for(const status of [200,401,404,429,500,502]) {
  test('handle non-JSON HTTP '+status+' without exposing server output', async () => {
    await assert.rejects(readResponse(new Response('<html>internal detail</html>',{status})),e =>
      e instanceof Failure && e.status===status && !e.message.includes('internal detail'))
  })
}
test('preserve user-facing validation messages',async()=>{
  await assert.rejects(readResponse(Response.json({error:'Try a different title.'},{status:400})),/Try a different title/)
})
const api='https://flickmate-go.onrender.com'
const google = target => 'https://accounts.google.com/o/oauth2/v2/auth?redirect_uri='+encodeURIComponent(target)
test('hosted API uses its own callback',()=>assert.ok(validateGoogleStart(google(api+'/api/auth/google/callback'),api)))
test('hosted API rejects local and unrelated callbacks',()=>{
  for(const target of ['http://localhost:3000/api/auth/callback/google','https://invalid.example/api/auth/google/callback','']) assert.equal(validateGoogleStart(google(target),api),false)
})
test('local USB development callback stays supported',()=>assert.ok(validateGoogleStart(google('http://localhost:3000/api/auth/callback/google'),'http://127.0.0.1:4100')))
test('lookalike providers and invalid responses are rejected',()=>{
  for(const value of ['invalid',null,google(api+'/api/auth/google/callback').replace('google.com','google.com.example')]) assert.equal(validateGoogleStart(value,api),false)
})

test('contact stops checking a queued message after six responses', () => {
  for (let n = 0; n < 6; n++) assert.equal(contactProgress('queued', n).poll, true)
  assert.deepEqual(contactProgress('queued', 6), { message: savedMessage, poll: false })
})
test('contact stops on provider acceptance, failure or automatic retry', () => {
  for (const [state, expected] of [['accepted', /accepted/], ['failed', /could not/], ['retrying', /automatically/]]) {
    const progress = contactProgress(state, 1)
    assert.equal(progress.poll, false)
    assert.match(progress.message, expected)
  }
})
test('status errors and unknown responses stop polling without claiming delivery', () => {
  for (const result of [contactProgress(undefined, 1), contactProgress('unknown', 1)]) {
    assert.deepEqual(result, { message: savedMessage, poll: false })
  }
})

test('only the installed app starts Google sign-in on Render', () => {
  assert.equal(googleDestination(api, 'native'), 'flickmate://auth/google')
  assert.equal(googleDestination(api, 'expo', '127.0.0.1:8082'), null)
  assert.equal(googleDestination(api, 'web', 'http://localhost:8081'), null)
})
test('local previews use the active Metro port and only loopback returns', () => {
  const local = 'http://localhost:3000'
  for (const port of [8081, 8082]) {
    assert.equal(googleDestination(local, 'expo', '192.168.1.2:' + port), 'exp://127.0.0.1:' + port + '/--/auth/google')
    const origin = 'http://localhost:' + port
    assert.equal(googleDestination(local, 'web', origin), origin + '/')
  }
  assert.equal(googleDestination(local, 'web', 'http://localhost.example:8081'), null)
  assert.equal(googleDestination(local, 'expo', '127.0.0.1:9999'), null)
})
