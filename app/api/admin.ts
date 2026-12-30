import { PrismaClient } from '@prisma/client'
import { growth, health, excel } from './reports'

const pageSize = 20
const recent = () => new Date(Date.now() - 75000)
export async function dashboard(db: PrismaClient, query: URLSearchParams) {
  const page = Math.max(
    1,
    Math.min(100000, Math.trunc(Number(query.get('page'))) || 1),
  )
  const q = (query.get('q') || '').trim().toLowerCase().slice(0, 254)
  const filter = query.get('filter')
  const sort = query.get('sort')
  const section = query.get('section')
  const days = [7, 30, 365].includes(Number(query.get('days')))
    ? Number(query.get('days'))
    : 7
  const now = new Date()
  await db.user.updateMany({
    where: { suspended: true, suspendedUntil: { lte: now } },
    data: { suspended: false, suspendedUntil: null, reason: null },
  })
  const [accounts, files, sessions, config, events, chart, system] =
    await Promise.all([
      db.user.findMany({
        orderBy: { email: 'asc' },
        select: {
          id: true,
          email: true,
          admin: true,
          suspended: true,
          verified: true,
          coupleId: true,
          suspendedUntil: true,
          reason: true,
          registeredAt: true,
          lastLogin: true,
          lastSeen: true,
          _count: { select: { sessions: { where: { expires: { gt: now } } } } },
        },
      }),
      db.$queryRaw<
        {
          id: string
          createdAt: Date | null
          pairedAt: Date | null
          quotaMB: number
          photos: number
          chat: number
          images: number
          videos: number
          messages: number
        }[]
      >`
      WITH pics AS (SELECT "coupleId",sum(octet_length(bytes))::float8 bytes,count(*)::int n FROM "Photo" GROUP BY 1),
      msgs AS (SELECT m."coupleId",sum(octet_length(f.bytes))::float8 bytes,
        count(*)::int n, count(*) FILTER(WHERE m.mime LIKE 'video/%')::int videos,
        count(*) FILTER(WHERE m.mime LIKE 'image/%')::int images
        FROM "Message" m LEFT JOIN "ChatFile" f ON f.id=m.id WHERE NOT m.removed GROUP BY 1)
      SELECT c.id,c."createdAt",c."pairedAt",c."quotaMB",
        coalesce(p.bytes,0) photos,coalesce(m.bytes,0) chat,
        coalesce(p.n,0)+coalesce(m.images,0) images,coalesce(m.videos,0) videos,coalesce(m.n,0) messages
      FROM "Couple" c LEFT JOIN pics p ON p."coupleId"=c.id LEFT JOIN msgs m ON m."coupleId"=c.id
      ORDER BY c.id`,
      db.session.count({
        where: { expires: { gt: now }, user: { suspended: false } },
      }),
      db.appSettings.findUnique({ where: { id: 1 } }),
      section === 'events'
        ? db.adminEvent.findMany({ orderBy: { at: 'desc' }, take: 100 })
        : [],
      section === 'reports' || section === 'overview' ? growth(db, days) : [],
      section === 'system' ? health(db) : null,
    ])
  const members = new Map<string, string[]>()
  for (const u of accounts)
    members.set(u.coupleId, [...(members.get(u.coupleId) || []), u.email])
  const rooms = files.map((row) => {
    const emails = members.get(row.id) || []
    return {
      ...row,
      emails,
      bytes: row.photos + row.chat,
      status: ['archived', 'single', 'paired'][emails.length],
    }
  })
  const byId = new Map(rooms.map((r) => [r.id, r]))
  const activeSince = recent()
  const all = accounts.map(({ _count, ...u }) => {
    const room = byId.get(u.coupleId)
    return {
      ...u,
      partner: room?.emails.find((x) => x !== u.email),
      bytes: room?.bytes || 0,
      sessions: _count.sessions,
      online: !!(_count.sessions && u.lastSeen && u.lastSeen > activeSince),
    }
  })
  const users = all.filter(
    (u) =>
      (!q || u.email.includes(q) || u.coupleId === q) &&
      (filter === 'admin'
        ? u.admin
        : filter === 'blocked'
          ? u.suspended
          : filter === 'active'
            ? !u.suspended
            : filter === 'online'
              ? u.online
              : true),
  )
  if (sort === 'bytes') users.sort((a, b) => b.bytes - a.bytes)
  if (sort === 'status')
    users.sort(
      (a, b) =>
        Number(b.suspended) - Number(a.suspended) ||
        Number(b.online) - Number(a.online),
    )
  if (sort === 'created')
    users.sort((a, b) => Number(b.registeredAt) - Number(a.registeredAt))
  if (sort === 'login')
    users.sort((a, b) => Number(b.lastLogin) - Number(a.lastLogin))
  const matching = rooms.filter(
    (r) =>
      (!q || r.id === q || r.emails.some((x) => x.includes(q))) &&
      (!['archived', 'paired', 'single'].includes(filter) ||
        filter === r.status),
  )
  if (sort === 'created')
    matching.sort((a, b) => Number(b.createdAt) - Number(a.createdAt))
  else matching.sort((a, b) => b.bytes - a.bytes)
  const roomTab = section === 'rooms' || section === 'storage'
  const range = <T>(rows: T[]) =>
    rows.slice((page - 1) * pageSize, page * pageSize)
  return {
    page,
    pageSize,
    total: roomTab ? matching.length : users.length,
    stats: {
      accounts: all.length,
      blocked: all.filter((x) => x.suspended).length,
      sessions,
      online: all.filter((x) => x.online).length,
      paired: rooms.filter((x) => x.status === 'paired').length,
      single: rooms.filter((x) => x.status === 'single').length,
      archived: rooms.filter((x) => x.status === 'archived').length,
      photos: rooms.reduce((n, r) => n + r.photos, 0),
      chat: rooms.reduce((n, r) => n + r.chat, 0),
    },
    users: query.has('excel') ? users : range(users),
    rooms: roomTab ? range(matching) : [],
    chart,
    system,
    events,
    config: config || { registration: true, defaultMB: 0 },
  }
}

export function exportAccounts(
  rows: Awaited<ReturnType<typeof dashboard>>['users'],
) {
  return excel([
    [
      'Email',
      'Vai trò',
      'Trạng thái',
      'Ngày tạo (UTC)',
      'Đăng nhập gần nhất (UTC)',
      'Không gian',
      'Ghép đôi với',
      'Dung lượng chung (byte)',
    ],
    ...rows.map((u) => [
      u.email,
      u.admin ? 'Quản trị' : 'Thành viên',
      u.suspended ? 'Tạm khóa' : 'Hoạt động',
      u.registeredAt?.toISOString() || '',
      u.lastLogin?.toISOString() || '',
      u.coupleId,
      u.partner || '',
      String(u.bytes),
    ]),
  ])
}

export async function manage(
  db: PrismaClient,
  hash: string,
  password: string,
  target: string,
  action: string,
  form: FormData,
) {
  return db.$transaction(
    async (tx) => {
      const session = await tx.session.findFirst({
        where: {
          hash,
          locked: false,
          expires: { gt: new Date() },
          OR: [{ pin: null }, { unlockedUntil: { gt: new Date() } }],
          user: { admin: true, suspended: false, password },
        },
        select: { userId: true, user: { select: { email: true } } },
      })
      if (!session) return false
      const audit = (who: string, note = '') =>
        tx.adminEvent.create({
          data: { actor: session.user.email, target: who, action, note },
        })
      if (action === 'quota' || action === 'settings') {
        const limit = String(form.get('limit') || '')
        if (!/^\d{1,7}$/.test(limit)) return false
        if (action === 'quota') {
          await tx.couple.update({
            where: { id: target },
            data: { quotaMB: Number(limit) },
          })
          await audit(target, limit + ' MB')
        } else {
          const settings = {
            registration: form.get('registration') === 'on',
            defaultMB: Number(limit),
          }
          await tx.appSettings.upsert({
            where: { id: 1 },
            create: { id: 1, ...settings },
            update: settings,
          })
          await audit(
            'Hệ thống',
            (settings.registration ? 'Mở' : 'Đóng') +
              ' đăng ký · ' +
              limit +
              ' MB',
          )
        }
        return true
      }
      if (session.userId === target) return false
      const user = await tx.user.findUnique({ where: { id: target } })
      if (!user) return false
      const reason = String(form.get('reason') || '')
        .trim()
        .slice(0, 250)
      const duration = Number(form.get('duration') || 0)
      if (![0, 1, 7, 30].includes(duration)) return false
      const suspendedUntil = duration
        ? new Date(Date.now() + duration * 86400000)
        : null
      const data =
        action === 'grant' && !user.admin && !user.suspended
          ? { admin: true }
          : action === 'demote' && user.admin
            ? { admin: false }
            : action === 'suspend' && !user.admin && !user.suspended
              ? { suspended: true, suspendedUntil, reason }
              : action === 'resume' && user.suspended
                ? { suspended: false, suspendedUntil: null, reason: null }
                : null
      if (data) await tx.user.update({ where: { id: target }, data })
      else if (action !== 'revoke') return false
      await tx.session.deleteMany({ where: { userId: target } })
      await audit(
        user.email,
        action === 'suspend'
          ? (duration ? duration + ' ngày' : 'Vô thời hạn') + ' · ' + reason
          : '',
      )
      return true
    },
    { isolationLevel: 'Serializable' },
  )
}
