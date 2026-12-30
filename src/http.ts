export class Failure extends Error {
  constructor(
    message: string,
    readonly status = 0,
  ) {
    super(message)
  }
}

function problem(status: number) {
  if (status === 429) return 'Too many requests. Wait a moment and retry.'
  if (status >= 500) return 'FlickMate’s server is unavailable (HTTP ' + status + '). Please retry shortly.'
  if (status === 404) return 'FlickMate could not find this API route (HTTP 404).'
  if (status === 401 || status === 403) return 'The server denied this request (HTTP ' + status + ').'
  return 'FlickMate returned an invalid response (HTTP ' + status + ').'
}

// Deployment failures may be text, HTML, or a nested JSON error. Never display the raw response.
export async function readResponse(response: Response) {
  const { status } = response
  const json = await response.json().catch(() => undefined)
  if (!response.ok || json == null || typeof json !== 'object') {
    const message = typeof json?.error === 'string' && json.error.trim() ? json.error : problem(status)
    throw new Failure(message, status)
  }
  return json
}
