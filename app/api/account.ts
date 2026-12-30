import type { PrismaClient, User } from '@prisma/client'
import { Readable } from 'node:stream'
import { ZipFile } from 'yazl'

export async function erase(db: PrismaClient, me: User) {
  await db.$transaction(
    async (tx) => {
      const coupleId = me.coupleId
      const archives = await tx.archive.findMany({ where: { userId: me.id } })
      await tx.user.delete({
        where: { id: me.id, password: me.password, coupleId },
      })
      await tx.mailCode.deleteMany({ where: { email: me.email } })
      const partner = await tx.user.findFirst({ where: { coupleId } })
      if (partner) {
        await tx.archive.create({ data: { userId: partner.id, coupleId } })
        await tx.user.update({
          where: { id: partner.id },
          data: {
            second: false,
            couple: {
              create: {
                createdAt: new Date(),
                quotaMB:
                  (await tx.appSettings.findUnique({ where: { id: 1 } }))
                    ?.defaultMB || 0,
              },
            },
          },
        })
        await tx.session.deleteMany({ where: { userId: partner.id } })
      }
      const ids = [coupleId, ...archives.map((a) => a.coupleId)]
      const unused = await tx.couple.findMany({
        where: { id: { in: ids }, users: { none: {} }, archives: { none: {} } },
        select: { id: true },
      })
      const orphan = { in: unused.map((x) => x.id) }
      await tx.photo.deleteMany({ where: { coupleId: orphan } })
      await tx.couple.deleteMany({ where: { id: orphan } })
    },
    { isolationLevel: 'Serializable' },
  )
}

export async function storage(db: PrismaClient, room: string) {
  const [sizes] = await db.$queryRaw<
    { photos: number; chat: number; trash: number }[]
  >`
    SELECT
      (SELECT coalesce(sum(octet_length(bytes)),0)::float8 FROM "Photo"
        WHERE "coupleId"=${room}) photos,
      (SELECT coalesce(sum(octet_length(f.bytes)),0)::float8 FROM "ChatFile" f
        JOIN "Message" m ON m.id=f.id WHERE m."coupleId"=${room}) chat,
      (SELECT coalesce(sum(octet_length(p.bytes)),0)::float8 FROM "Photo" p
        JOIN "Item" i ON i.image=p.id AND i."coupleId"=p."coupleId"
        WHERE i.deleted IS NOT NULL AND p."coupleId"=${room}) trash`
  return {
    ...sizes,
    limit: (await db.couple.findUniqueOrThrow({ where: { id: room } })).quotaMB,
  }
}

export function download(
  db: PrismaClient,
  coupleId: string,
  snapshot: {
    profile: unknown
    items: unknown[]
    messages: { id: string; mime?: string }[]
    calls: unknown[]
  },
) {
  const zip = new ZipFile()
  zip.on('error', (error: Error) => zip.outputStream.destroy(error))
  zip.addBuffer(Buffer.from(JSON.stringify(snapshot, null, 2)), 'data.json')
  function add(path: string, load: () => Promise<Uint8Array>) {
    zip.addReadStreamLazy(path, { compress: false }, (callback) => {
      if (zip.outputStream.destroyed) return
      load()
        .then((bytes) => callback(null, Readable.from([bytes])))
        .catch(callback)
    })
  }
  for (const message of snapshot.messages) {
    if (!message.mime) continue
    const id = message.id
    const extension =
      message.mime.split('/')[1]?.replace(/[^a-z0-9]/gi, '') || 'bin'
    add('chat/' + id + '.' + extension, async () => {
      const file = await db.chatFile.findFirstOrThrow({
        where: { id, message: { coupleId, removed: false } },
      })
      return file.bytes
    })
  }
  db.photo
    .findMany({ where: { coupleId }, select: { id: true } })
    .then((rows) => {
      for (const { id } of rows) {
        add(
          'photos/' + id + '.webp',
          async () =>
            (await db.photo.findUniqueOrThrow({ where: { id, coupleId } }))
              .bytes,
        )
      }
      zip.end()
    })
    .catch((error) => zip.outputStream.destroy(error))
  return new Response(Readable.toWeb(zip.outputStream) as ReadableStream, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': 'attachment; filename="ngay-minh-yeu.zip"',
      'Cache-Control': 'private, no-store',
    },
  })
}
