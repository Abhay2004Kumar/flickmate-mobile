import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { collectionItems, titleRecord, loadRecords } from '@/lib/library'
import { objectId, mediaKey, viewer, fail, guarded, paging, access, publicUser } from '@/lib/access'
import { normalize } from '@/lib/catalog-server'
export async function GET(req: Request) {
  return guarded(async () => {
    const { id, owner, q, page, list } = z
      .object({
        id: objectId.optional(),
        owner: objectId.optional(),
        q: z.string().max(120).optional(),
        page: paging,
        list: z.enum(['watchlist', 'watched']).optional(),
      })
      .parse(Object.fromEntries(new URL(req.url).searchParams))
    const me = await viewer()
    if (list && owner) {
      const privacy = await access(owner, me)
      if (!privacy[list]) return fail('Private list', 403)
      const where = { userId: owner }
      const record =
        list === 'watchlist'
          ? await prisma.watchlistEntry.findUnique({ where })
          : await prisma.watchedEntry.findUnique({ where })
      return Response.json(record ? normalize(await loadRecords(record)) : [])
    }
    if (id) {
      const row = await prisma.collection.findFirst({
        where: { id, ...(me ? { OR: [{ isPublic: true }, { userId: me }] } : { isPublic: true }) },
        include: { user: { select: publicUser } },
      })
      if (!row) return fail('Collection unavailable', 404)
      return Response.json({ ...row, items: await collectionItems(row.mediaKeys) })
    }
    const mine = owner === me && !!me && q === undefined
    if (owner && !(await access(owner, me)).profile) return fail('Private profile', 403)
    return Response.json(
      await prisma.collection.findMany({
        where: {
          userId: owner,
          isPublic: mine ? undefined : true,
          name: q ? { contains: q, mode: 'insensitive' } : undefined,
        },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * 24,
        take: 24,
        include: { user: { select: publicUser } },
      }),
    )
  })
}
export async function POST(req: Request) {
  return guarded(async () => {
    const userId = await viewer()
    if (!userId) return fail('Sign in to manage collections', 401)
    const { id, name, isPublic, action, key, keys } = z
      .object({
        action: z.enum(['create', 'delete', 'update', 'add', 'remove', 'order']),
        name: z.string().trim().min(1).max(90).optional(),
        isPublic: z.boolean().optional(),
        id: objectId.optional(),
        key: mediaKey.optional(),
        keys: z.array(mediaKey).max(250).optional(),
      })
      .parse(await req.json())
    if (action === 'create' && name) {
      if (key) await titleRecord(key)
      return Response.json(
        await prisma.collection.create({
          data: { userId, name, isPublic: isPublic || false, mediaKeys: key ? [key] : [] },
        }),
      )
    }
    if (!id) return fail('Missing collection')
    const row = await prisma.collection.findFirst({ where: { id, userId } })
    if (!row) return fail('Collection unavailable', 404)
    const where = { id, userId, updatedAt: row.updatedAt }
    if (action === 'delete') {
      await prisma.collection.delete({ where })
      return Response.json({ ok: true })
    }
    let mediaKeys = row.mediaKeys
    if (action === 'add' && key && !mediaKeys.includes(key) && mediaKeys.length < 250) {
      await titleRecord(key)
      mediaKeys = [...mediaKeys, key]
    } else if (action === 'remove' && key) mediaKeys = mediaKeys.filter((k) => k !== key)
    else if (action === 'order' && keys && [...keys].sort().join() === [...mediaKeys].sort().join())
      mediaKeys = keys
    else if (action !== 'update') return fail('Check the item or collection size.')
    return Response.json(await prisma.collection.update({ where, data: { name, isPublic, mediaKeys } }))
  })
}
