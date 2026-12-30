import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import sharp from 'sharp'
import { allowed, publicKey } from '../../push.cjs'
import { originFor } from '../../origins.cjs'
const today = () => new Date(Date.now() + 25200000).toISOString().slice(0, 10)

const globalDb = globalThis as typeof globalThis & { love?: PrismaClient }
const db = (globalDb.love ??= new PrismaClient())
const token = () => randomBytes(32).toString('hex')
const hash = (s: string) => createHash('sha256').update(s).digest('hex')
const reply = (value: unknown = {}, status = 200) =>
  NextResponse.json(value, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
const fail = (error: string, status = 400) => reply({ error }, status)
const invalid = () => {
  throw new RangeError()
}
const day = (s: string) =>
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  s >= '1900-01-01' &&
  new Date(s).toISOString().startsWith(s)
    ? s
    : invalid()
const session = (r: NextRequest) => hash(r.cookies.get('love')?.value || '')
async function user(r: NextRequest) {
  return (
    await db.session.findFirst({
      where: { hash: session(r), expires: { gt: new Date() } },
      include: { user: true },
    })
  )?.user
}
const mailEnabled = () =>
  !!(process.env.MAIL_WEBHOOK?.startsWith('https://') && process.env.MAIL_TOKEN)
export async function GET(r: NextRequest) {
  if (r.nextUrl.searchParams.has('config'))
    return reply({ mail: mailEnabled() })
  try {
    const me = await user(r)
    if (!me) return fail('Vui lòng đăng nhập.', 401)
    const archive = r.nextUrl.searchParams.get('archive')
    const coupleId = archive || me.coupleId
    if (
      archive &&
      !(await db.archive.findUnique({
        where: { userId_coupleId: { userId: me.id, coupleId } },
      }))
    )
      return fail('Không tìm thấy bản lưu.', 404)
    const attachment = r.nextUrl.searchParams.get('file')
    if (archive && attachment) {
      const m = await db.message.findUnique({
        where: { id: attachment, coupleId, removed: false },
        include: { file: true },
      })
      if (!m?.file || !m.mime) return fail('Không tìm thấy tệp.', 404)
      return new Response(new Uint8Array(m.file.bytes), {
        headers: {
          'Cache-Control': 'private, no-store',
          'Content-Type': m.mime,
          'Content-Disposition': 'attachment',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    }
    const id = r.nextUrl.searchParams.get('photo')
    if (id) {
      const photo = await db.photo.findFirst({ where: { id, coupleId } })
      return photo
        ? new Response(new Uint8Array(photo.bytes), {
            headers: {
              'Content-Type': 'image/webp',
              'Cache-Control': 'private, no-store',
            },
          })
        : fail('Không tìm thấy ảnh.', 404)
    }
    const data = await db.couple.findUniqueOrThrow({
      where: { id: coupleId },
      select: {
        profile: true,
        revision: true,
        _count: {
          select: { users: true, messages: { where: { removed: false } } },
        },
        items: {
          where: {
            OR: [
              { deleted: null },
              { deleted: { gt: new Date(Date.now() - 30 * 86400000) } },
            ],
          },
          orderBy: { created: 'desc' },
        },
      },
    })

    const items = data.items.map((item) =>
      item.kind === 'letter' && item.date > today()
        ? { ...item, body: '', locked: true }
        : item,
    )
    if (archive || r.nextUrl.searchParams.has('export')) {
      const messages = await db.message.findMany({
        where: { coupleId, removed: false },
        orderBy: { created: 'asc' },
      })
      const result = reply({
        profile: data.profile,
        items: items.filter((x) => !x.deleted),
        messages,
      })
      if (!archive)
        result.headers.set(
          'Content-Disposition',
          'attachment; filename="ngay-minh-yeu.json"',
        )
      return result
    }
    const sessions = await db.session.findMany({
      where: { userId: me.id, expires: { gt: new Date() } },
      orderBy: { created: 'desc' },
    })
    const devices = sessions.map((x) => ({
      key: hash(x.hash),
      device: x.device,
      created: x.created,
      current: x.hash === session(r),
    }))
    return reply({
      archives: await db.archive.findMany({
        where: { userId: me.id },
        select: { coupleId: true, created: true },
        orderBy: { created: 'desc' },
      }),
      ...data,
      items,
      devices,
      ice: process.env.ICE_SERVERS ? JSON.parse(process.env.ICE_SERVERS) : [],
      pushKey: publicKey(),
      pushOn: !!sessions.find((x) => x.hash === session(r))?.push,
      second: me.second,
      email: me.email,
      verified: me.verified,
    })
  } catch {
    return fail('Không thể đọc dữ liệu. Vui lòng thử lại.', 503)
  }
}
const attempts = new Map<string, number>()
export async function POST(r: NextRequest) {
  try {
    const origin = originFor(r.headers.get('host'))
    if (!origin || r.headers.get('origin') !== origin || r.headers.get('x-love') !== '1')
      return fail('Nguồn yêu cầu không hợp lệ.', 403)
    if (Number(r.headers.get('content-length')) > 13000000)
      return fail('Ảnh quá lớn.')
    const f = await r.formData()
    const read = (key: string, n = 100, required = false) => {
      const v = String(f.get(key) ?? '').trim()
      return v.length > n || (!v && required) ? invalid() : v
    }
    const op = read('op')
    if (op === 'mail') {
      if (!mailEnabled()) return fail('Máy chủ chưa cấu hình gửi email.')
      const email = read('email', 254, true).toLowerCase()
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return invalid()
      const old = await db.mailCode.findUnique({ where: { email } })
      if (old && Date.now() - old.created.getTime() < 60000)
        return fail('Vui lòng đợi một phút trước khi gửi lại.')
      const code = randomBytes(8).toString('hex')
      const data = {
        digest: hash(code),
        expires: new Date(Date.now() + 600000),
        created: new Date(),
      }
      await db.mailCode.upsert({
        where: { email },
        create: { email, ...data },
        update: data,
      })
      const sent = await fetch(process.env.MAIL_WEBHOOK!, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
        headers: {
          Authorization: 'Bearer ' + process.env.MAIL_TOKEN,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: email,
          subject: 'Mã xác thực Ngày Mình Yêu',
          text:
            'Mã xác thực của bạn là ' +
            code +
            '. Có hiệu lực trong 10 phút. Không chia sẻ mã với bất kỳ ai.',
        }),
      })
      if (!sent.ok) return fail('Dịch vụ email chưa sẵn sàng.', 503)
      return reply({ notice: 'Kiểm tra email để lấy mã xác thực.' })
    }
    async function consume(email: string, code: string) {
      if (!mailEnabled() || !code) return false
      return !!(
        await db.mailCode.deleteMany({
          where: { email, digest: hash(code), expires: { gt: new Date() } },
        })
      ).count
    }
    if (op === 'login' || op === 'register' || op === 'recover') {
      const email = read('email', 254, true).toLowerCase(),
        pass = String(f.get('password') || '')
      if (
        !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
        pass.length < 10 ||
        pass.length > 128
      )
        return fail('Nhập email hợp lệ và mật khẩu từ 10 đến 128 ký tự.')
      if ((attempts.get(email) || 0) >= 10)
        return fail('Vui lòng thử lại sau một phút.', 429)
      if (!attempts.has(email)) setTimeout(() => attempts.delete(email), 60000)
      attempts.set(email, (attempts.get(email) || 0) + 1)
      const existing = await db.user.findUnique({ where: { email } })
      if (op === 'recover') {
        const code = read('proof', 100, true)
        const saved = existing?.recovery === hash(code)
        const verified = existing?.verified && (await consume(email, code))
        if (!existing || (!saved && !verified))
          return fail('Email hoặc mã khôi phục không đúng.')
        const fresh = token()
        const password =
          fresh +
          '.' +
          ((await promisify(scrypt)(pass, fresh, 64)) as Buffer).toString('hex')
        await db.$transaction([
          db.user.update({
            where: {
              id: existing.id,
              password: existing.password,
              ...(saved ? { recovery: hash(code) } : {}),
            },
            data: { password, recovery: null },
          }),
          db.session.deleteMany({ where: { userId: existing.id } }),
        ])
        return reply({ notice: 'Đã đặt lại mật khẩu. Mời bạn đăng nhập.' })
      }
      const salt = existing?.password.split('.')[0] || token()
      const key = (await promisify(scrypt)(pass, salt, 64)) as Buffer
      const password = salt + '.' + key.toString('hex')
      let account = existing
      if (op === 'login') {
        if (
          !existing ||
          !timingSafeEqual(
            Buffer.from(password),
            Buffer.from(existing.password),
          )
        )
          return fail('Email hoặc mật khẩu không đúng.', 401)
      } else {
        if (existing) return fail('Email đã được đăng ký.')
        if (mailEnabled() && !(await consume(email, read('proof'))))
          return fail('Mã xác thực email không đúng hoặc đã hết hạn.')
        const invite = read('invite')
        account = await db.$transaction(async (tx) => {
          const couple = invite
            ? await tx.couple.update({
                where: { invite: hash(invite), until: { gt: new Date() } },
                data: { invite: null, until: null },
              })
            : await tx.couple.create({ data: {} })
          return tx.user.create({
            data: {
              email,
              password,
              verified: mailEnabled(),
              coupleId: couple.id,
              second: !!invite,
            },
          })
        })
      }
      const raw = token(),
        maxAge = 30 * 86400
      await db.session.create({
        data: {
          hash: hash(raw),
          device: (r.headers.get('user-agent') || '').slice(0, 190),
          userId: account!.id,
          expires: new Date(Date.now() + maxAge * 1000),
        },
      })
      const res = reply()
      res.cookies.set('love', raw, {
        httpOnly: true,
        sameSite: 'lax',
        secure: origin.startsWith('https:'),
        maxAge,
        path: '/',
      })
      return res
    }
    const me = await user(r)
    if (!me) return fail('Phiên đã hết hạn.', 401)
    const coupleId = me.coupleId,
      where = { id: coupleId }

    if (op === 'verify') {
      if (!(await consume(me.email, read('proof'))))
        return fail('Mã không đúng hoặc đã hết hạn.')
      await db.user.update({ where: { id: me.id }, data: { verified: true } })
      return reply({ notice: 'Đã xác minh email.' })
    }
    if (op === 'push') {
      const endpoint = read('endpoint', 2000)
      if (endpoint && (!publicKey() || !allowed(endpoint)))
        return fail('Dịch vụ thông báo chưa được hỗ trợ.')
      await db.session.update({
        where: { hash: session(r) },
        data: { push: endpoint || null },
      })
      return reply()
    }
    if (op === 'revoke') {
      const key = read('key')
      const sessions = await db.session.findMany({ where: { userId: me.id } })
      const hashes = sessions
        .filter((x) => x.hash !== session(r) && (!key || hash(x.hash) === key))
        .map((x) => x.hash)
      await db.session.deleteMany({
        where: { userId: me.id, hash: { in: hashes } },
      })
      return reply()
    }
    if (['password', 'recoveryKey', 'unlink', 'join'].includes(op)) {
      const pass = String(f.get('next') || ''),
        old = String(f.get('old') || '')
      if (
        (op === 'password' && (pass.length < 10 || pass.length > 128)) ||
        old.length > 128
      )
        return fail('Mật khẩu mới cần 10–128 ký tự.')
      if ((attempts.get(me.email) || 0) >= 10)
        return fail('Vui lòng thử lại sau một phút.', 429)
      if (!attempts.has(me.email))
        setTimeout(() => attempts.delete(me.email), 60000)
      attempts.set(me.email, (attempts.get(me.email) || 0) + 1)
      const [salt, key] = me.password.split('.')
      if (
        !timingSafeEqual(
          (await promisify(scrypt)(old, salt, 64)) as Buffer,
          Buffer.from(key, 'hex'),
        )
      )
        return fail('Mật khẩu hiện tại không đúng.')
      if (op === 'unlink' || op === 'join') {
        await db.$transaction(
          async (tx) => {
            const members = await tx.user.findMany({ where: { coupleId } })
            if (
              !members.some(
                (m) => m.id === me.id && m.password === me.password,
              ) ||
              members.length !== (op === 'join' ? 1 : 2)
            )
              return invalid()
            const destination =
              op === 'join'
                ? await tx.couple.update({
                    where: {
                      invite: hash(read('invite', 100, true)),
                      until: { gt: new Date() },
                      users: { none: { second: true } },
                    },
                    data: { invite: null, until: null },
                  })
                : null
            if (destination?.id === coupleId) return invalid()
            await tx.couple.update({
              where,
              data: { invite: null, until: null },
            })
            for (const member of members) {
              await tx.archive.create({ data: { userId: member.id, coupleId } })
              const room = destination || (await tx.couple.create({ data: {} }))
              await tx.user.update({
                where: { id: member.id, coupleId },
                data: { coupleId: room.id, second: !!destination },
              })
              await tx.session.deleteMany({ where: { userId: member.id } })
            }
          },
          { isolationLevel: 'Serializable' },
        )
        const res = reply({
          notice: 'Đã thay đổi liên kết. Mời đăng nhập lại.',
        })
        res.cookies.delete('love')
        return res
      }
      const fresh = token()
      if (op === 'recoveryKey') {
        await db.user.update({
          where: { id: me.id, password: me.password },
          data: { recovery: hash(fresh) },
        })
        return reply({ recovery: fresh })
      }
      const password =
        fresh +
        '.' +
        ((await promisify(scrypt)(pass, fresh, 64)) as Buffer).toString('hex')
      await db.$transaction([
        db.user.update({
          where: { id: me.id, password: me.password },
          data: { password, recovery: null },
        }),
        db.session.deleteMany({
          where: { userId: me.id, hash: { not: session(r) } },
        }),
      ])
      return reply({
        notice: 'Đã đổi mật khẩu và đăng xuất các thiết bị khác.',
      })
    }
    if (op === 'cancelInvite') {
      await db.couple.update({ where, data: { invite: null, until: null } })
      return reply({ notice: 'Đã hủy mã mời.' })
    }
    if (op === 'logout') {
      await db.session.deleteMany({ where: { hash: session(r) } })
      const res = reply()
      res.cookies.delete('love')
      return res
    }
    if (op === 'invite') {
      const code = token()
      await db.couple.update({
        where: { ...where, users: { none: { second: true } } },
        data: { invite: hash(code), until: new Date(Date.now() + 86400000) },
      })
      return reply({ code })
    }
    async function photo(field: string, size: number, file = f.get(field)) {
      if (!(file instanceof File) || !file.size) return null
      if (file.size > 6000000) return invalid()
      try {
        const img = sharp(Buffer.from(await file.arrayBuffer()), {
          limitInputPixels: 40000000,
        })
        if (
          !['jpeg', 'webp', 'png'].includes((await img.metadata()).format || '')
        )
          return invalid()
        return new Uint8Array(
          await img
            .rotate()
            .resize(size, size, { fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 83 })
            .toBuffer(),
        )
      } catch {
        return invalid()
      }
    }
    if (op === 'profile') {
      const start = day(read('start'))
      if (Date.parse(start + 'T00:00:00+07:00') > Date.now())
        return fail('Ngày bắt đầu phải là hôm nay hoặc trước đó.')
      const names = [read('a', 50, true), read('b', 50, true)],
        nicks = [read('na', 30), read('nb', 30)]
      const pics = await Promise.all([photo('pa', 480), photo('pb', 480)])
      await db.$transaction(
        async (tx) => {
          const current = await tx.couple.findUniqueOrThrow({ where })
          if (current.revision !== Number(read('revision')))
            throw Error('conflict')
          const old = current.profile as { photos: string[] } | null
          const photos = old?.photos || ['', '']
          for (const [i, bytes] of pics.entries())
            if (bytes) {
              if (photos[i])
                await tx.photo.deleteMany({
                  where: { id: photos[i], coupleId },
                })
              photos[i] = (
                await tx.photo.create({ data: { bytes, coupleId } })
              ).id
            }
          await tx.couple.update({
            where,
            data: {
              revision: { increment: 1 },
              profile: { names, nicks, photos, start, cover: read('cover') },
            },
          })
        },
        { isolationLevel: 'Serializable' },
      )
    } else if (op === 'add') {
      const kind = read('kind'),
        body = read('body', 1500, kind !== 'album')
      if (
        ![
          'album',
          'event',
          'wish',
          'note',
          'journal',
          'letter',
          'plan',
          'mood',
        ].includes(kind)
      )
        return invalid()
      const date = day(read('date'))
      if (kind === 'letter' && date <= today())
        return fail('Chọn ngày mở thư trong tương lai.')
      if (kind === 'mood' && date !== today()) return invalid()
      const files = ['album', 'journal'].includes(kind)
        ? f.getAll('image').filter((x) => x instanceof File && x.size)
        : []
      if (files.length > 10) return fail('Chọn tối đa 10 ảnh mỗi lần.')
      if (kind === 'album' && !files.length) return fail('Hãy chọn ảnh.')
      const images = []
      for (const file of files) images.push(await photo('image', 1600, file))
      if (!images.length) images.push(null)
      await db.$transaction(async (tx) => {
        for (const bytes of images) {
          const image = bytes
            ? (await tx.photo.create({ data: { bytes, coupleId } })).id
            : null
          if (kind === 'mood')
            await tx.item.deleteMany({
              where: { coupleId, second: me.second, kind, date },
            })
          await tx.item.create({
            data: {
              coupleId,
              kind,
              date,
              body,
              image,
              place: read('place'),
              category: read('category'),
              second: me.second,
            },
          })
        }
      })
    } else if (['delete', 'restore', 'favorite', 'editItem'].includes(op)) {
      const id = read('id')
      const item = await db.item.findUniqueOrThrow({ where: { id, coupleId } })
      if (
        item.kind === 'letter' &&
        item.date > today() &&
        (op === 'editItem' || me.second !== item.second)
      )
        return fail('Thư chưa đến ngày mở.')
      if (
        op === 'restore' &&
        (!item.deleted || item.deleted.getTime() < Date.now() - 30 * 86400000)
      )
        return invalid()
      const data =
        op === 'favorite'
          ? { favorite: !item.favorite }
          : op === 'editItem'
            ? { body: read('body', 1500, true) }
            : { deleted: op === 'delete' ? new Date() : null }
      await db.item.update({ where: { id, coupleId }, data })
    } else if (op === 'toggle') {
      await db.item.update({
        where: { id: read('id'), coupleId, kind: 'wish' },
        data: { done: read('done') === 'true' },
      })
    } else return invalid()
    return reply()
  } catch (e) {
    if (e instanceof Error && e.message === 'conflict')
      return fail(
        'Hồ sơ đã thay đổi từ thiết bị khác. Sao chép phần đang nhập và tải lại trước khi lưu.',
        409,
      )
    if (e instanceof RangeError)
      return fail('Kiểm tra lại dữ liệu và ảnh JPG, PNG hoặc WebP tối đa 6 MB.')
    if (
      e instanceof Error &&
      'code' in e &&
      ['P2025', 'P2002'].includes(String(e.code))
    )
      return fail(
        'Mã mời đã hết hạn, đã dùng hoặc dữ liệu không còn khả dụng.',
        409,
      )
    return fail('Không thể lưu. Vui lòng thử lại.', 503)
  }
}
