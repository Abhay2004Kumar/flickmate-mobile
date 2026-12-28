import { checkServicesHealth } from '@/lib/startup'

// Keep monitoring available without exposing infrastructure details or sending mail.
export async function GET() {
  try {
    const { overall } = await checkServicesHealth()
    return Response.json({ status: overall ? 'healthy' : 'unhealthy' }, { status: overall ? 200 : 503 })
  } catch {
    return Response.json({ status: 'unhealthy' }, { status: 503 })
  }
}
