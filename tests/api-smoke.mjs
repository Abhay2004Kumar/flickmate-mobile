// Shared by Node and the Android debug smoke test. No account or public write operations.
export async function checkApi(origin, report) {
  const items = d => Array.isArray(d.items)
  const titles = d => items(d) && d.items.length > 0 && d.items.every(m => m.id && m.title && ['movie','tv'].includes(m.mediaType))
  const paged = d => Array.isArray(d.data) && !!d.pagination
  const routes = [
    ['/health', d => d.status === 'ok' && d.databaseConfigured && d.catalogConfigured],
    ['/ready', d => d.ready],
    ...['week','india','new','tv','anime','gems','soon','top'].map(name => ['/api/catalog?name=' + name, titles]),
    ['/api/search?q=Naruto', titles],
    ['/api/catalog?name=anime&page=1&q=Naruto&genre=Action&type=tv', d => titles(d) && d.items.every(m=>m.mediaType==='tv')],
    ['/api/catalog?name=title&type=tv&id=65733', d => d.id===65733 && Array.isArray(d.similar)],
    ['/api/movies/11', d => d.id===11 && Array.isArray(d.cast)],
    ['/api/people/31', d=>items(d) && d.name],
    ['/api/verdict?key=tv:65733',d=>!!d.counts],
    ['/api/verdict?keys=tv:65733,movie:11',d=>!Array.isArray(d)],
    ['/api/reviews/tv/65733',d=>Array.isArray(d.reviews) && !!d.pagination],
    ['/api/reviews/movie/11',d=>Array.isArray(d.reviews) && !!d.pagination],
    ['/api/community/stats',d=>Number.isFinite(d.data?.members)],
    ['/api/social?mode=discussions', Array.isArray],
    ['/api/discussions?page=1',paged],
    ['/api/polls?active=true',paged],
    ['/api/leaderboard?timeframe=week',paged],
    ['/api/quiz',paged],
    ['/api/badges',paged],
    ['/api/providers?type=movie&region=IN', Array.isArray],
    ['/api/streaming?mode=settings',d=>!!d.region && Array.isArray(d.subscriptions)],
    ['/api/streaming?mode=ott&market=IN',items],
    ['/api/auth/config',d=>typeof d.google==='boolean'],
    ['/api/payments/config',d=>typeof d.enabled==='boolean'],
    ...['auth/session','watchlist','watched','favorites','settings','profile','user/activity','user/progress','reminders','devices','personal','badges/user'].map(route=>['/api/'+route,d=>!!d.error,401]),
    ['/api/search?q=',d=>!!d.error,400],
    ['/api/catalog?name=title&type=movie&id=0',d=>!!d.error,400],
    ['/api/anime?genre=invalid',d=>!!d.error,400],
    ['/api/contact/status', d=>!!d.error,400,{}],
  ]
  let passed=0
  const failed=[]
  async function run([path,check,expected=200,body]) {
    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),45000)
    let code=0
    try {
      const res=await fetch(origin+path,{
        signal:controller.signal,
        headers:{Accept:'application/json',...(body && {'Content-Type':'application/json'})},
        ...(body && {method:'POST',body:JSON.stringify(body)})
      })
      code=res.status
      const data=await res.json()
      if (code===expected && data && check(data)) {passed++;return}
    } catch { /* Report only paths and status codes. */ }
    finally { clearTimeout(timeout) }
    failed.push({path,code,expected})
  }
  await run(routes[0])
  for(let i=1;i<routes.length;i+=3) await Promise.all(routes.slice(i,i+3).map(run))
  const summary = {origin,passed,total:routes.length,failed}
  report(summary)
  return summary
}
