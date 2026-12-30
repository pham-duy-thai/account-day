const http = require('node:http')
const { createHash } = require('node:crypto')
const { WebSocketServer } = require('ws')
const { PrismaClient } = require('@prisma/client')
const sharp = require('sharp')
const dev = process.argv.includes('--dev')
require('@next/env').loadEnvConfig(process.cwd(), dev)
const arg = (k, fallback) =>
  process.argv.includes(k)
    ? process.argv[process.argv.indexOf(k) + 1]
    : fallback
const port = Number(arg('-p', process.env.PORT || 3000))
const hostname = arg('-H', '127.0.0.1')
const origin = process.env.APP_ORIGIN || 'http://localhost:' + port
process.env.APP_ORIGIN = origin
const { originFor } = require('./origins.cjs')
// Next's dev handler attaches an automatic upgrade listener on the first HTTP
// request. Route only non-chat upgrades to it so it cannot close /chat.
const devUpgrades = dev ? http.createServer() : undefined
const app = require('next')({ dev, hostname, port, httpServer: devUpgrades })
const db = new PrismaClient()
const { lockRoom, checkQuota } = require('./quota.cjs')
const wss = new WebSocketServer({ noServer: true, maxPayload: 16384 })
const rooms = new Map()
const calls = new Map()
function hangup(room, call) {
  if (calls.get(room) !== call) return
  clearTimeout(call.timer)
  calls.delete(room)
  db.callLog.create({
    data: {
      coupleId: room, second: call.from.second, video: call.video,
      started: call.started, answered: call.answered, declined: !!call.declined,
    },
  }).then(() => publish(room, { type: 'refresh' }))
    .catch(() => console.warn('Không lưu được cuộc gọi'))
  for (const peer of rooms.get(room) || [])
    send(peer, { type: 'call', signal: 'end', key: call.key })
}
async function signal(ws, user, payload) {
  const { coupleId: room } = user
  const { signal, key, value } = payload
  let call = calls.get(room)
  if (signal === 'offer') {
    if (call || typeof key !== 'string' || key.length > 64)
      return send(ws, { type: 'call', key, signal: 'busy' })
    const peers = [...(rooms.get(room) || [])].filter(
      (p) => p.second !== ws.second && p.readyState === 1,
    )
    call = { key, from: ws, to: null, video: !!value?.video, started: new Date() }
    calls.set(room, call)
    if (!peers.length) return hangup(room, call)
    call.timer = setTimeout(() => hangup(room, call), 40000)
    for (const peer of peers) {
      const u = await member(peer.hash)
      if (u?.coupleId === room && calls.get(room) === call)
        send(peer, { type: 'call', signal, key, value })
    }
    return
  }
  if (!call || key !== call.key) return
  if (signal === 'answer' && ws.second !== call.from.second && !call.to) {
    call.to = ws
    call.answered = new Date()
    clearTimeout(call.timer)
    for (const p of rooms.get(room) || [])
      if (p !== ws && p !== call.from)
        send(p, { type: 'call', signal: 'end', key })
    if ((await member(call.from.hash))?.coupleId === room)
      send(call.from, { type: 'call', signal, key, value })
    else hangup(room, call)
  } else if (
    signal === 'end' &&
    (ws === call.from ||
      ws === call.to ||
      (!call.to && ws.second !== call.from.second))
  ) {
    call.declined = !call.to && ws.second !== call.from.second
    hangup(room, call)
  }
}
const hashOf = (req) =>
  createHash('sha256')
    .update(
      req.headers.cookie?.match(/(?:^|;\s*)love=([a-f0-9]{64})(?:;|$)/)?.[1] ||
        '',
    )
    .digest('hex')
async function member(hash) {
  const session = await db.session.findFirst({
    where: {
      hash, user: { suspended: false }, locked: false, expires: { gt: new Date() },
      OR: [{ pin: null }, { unlockedUntil: { gt: new Date() } }],
    },
    select: {
      user: {
        select: {
          second: true,
          coupleId: true,
          couple: { select: { _count: { select: { users: true } } } },
        },
      },
    },
  })
  return session?.user.couple._count.users === 2 ? session.user : null
}
function send(ws, data) {
  if (ws.readyState === 1) ws.send(JSON.stringify(data))
}
async function publish(room, data, except) {
  await Promise.all(
    [...(rooms.get(room) || [])].map(async (ws) => {
      if (ws === except) return
      const u = await member(ws.hash)
      if (!u || u.coupleId !== room) return ws.close(4401)
      send(ws, data)
    }),
  )
}
function presence(room) {
  const peers = [...(rooms.get(room) || [])]
  for (const ws of peers)
    send(ws, {
      type: 'online',
      value: peers.some((p) => p.second !== ws.second),
    })
}

const { push } = require('./push.cjs')
async function page(user, { before, query, pins, media, around } = {}) {
  const where = { coupleId: user.coupleId }
  if (before || around) {
    const anchor = await db.message.findUniqueOrThrow({
      where: { id: before || around, coupleId: user.coupleId },
    })
    where.OR = [
      { created: { lt: anchor.created } },
      {
        created: anchor.created,
        id: around ? { lte: anchor.id } : { lt: anchor.id },
      },
    ]
  }
  if (query)
    where.body = {
      contains: String(query)
        .slice(0, 160)
        .replace(/[\\%_]/g, (c) => '\\' + c),
      mode: 'insensitive',
    }
  if (pins) where.pinned = true
  if (media) { where.mime = {not:null}; where.removed = false }
  const rows = await db.message.findMany({
    where,
    take: 41,
    orderBy: [{ created: 'desc' }, { id: 'desc' }],
  })
  const messages = rows.slice(0, 40).reverse()
  const references = await db.message.findMany({
    where: {
      coupleId: user.coupleId,
      id: { in: messages.map((m) => m.reply).filter(Boolean) },
    },
  })
  return { messages, references, more: rows.length > 40 }
}
async function create(user, body, reply, file, nonce) {
  const { coupleId, second } = user
  if (reply)
    await db.message.findUniqueOrThrow({
      where: { id: reply, coupleId, removed: false },
      select: { id: true },
    })
  let message
  const id =
    typeof nonce === 'string' && nonce.length < 100 && nonce
      ? createHash('sha256')
          .update(JSON.stringify([coupleId, second, nonce]))
          .digest('hex')
      : undefined
  try {
    const insert = client => client.message.create({
      data: {
        coupleId,
        second,
        body,
        id,
        reply: reply || null,
        mime: file?.mime,
        file: file ? { create: { bytes: file.bytes } } : undefined,
      },
    })
    message = file ? await db.$transaction(async tx => {
      await lockRoom(tx, coupleId)
      const saved = await insert(tx)
      await checkQuota(tx, coupleId)
      return saved
    }) : await insert(db)
  } catch (e) {
    if (e.code === 'P2002' && id) return id
    throw e
  }
  await publish(coupleId, { type: 'new', message })
  if (
    ![...(rooms.get(coupleId) || [])].some(
      (peer) => peer.second !== second && peer.focused,
    )
  )
    push(db, coupleId, !second).catch(() =>
      console.warn('Không gửi được thông báo'),
    )
  return message.id
}
async function action(ws, input) {
  const user = await member(ws.hash)
  if (!user || user.coupleId !== ws.room) return ws.close(4401)
  const { second, coupleId } = user
  const payload = JSON.parse(input)
  const { op, id, body, reply, emoji } = payload
  if (op === 'call') return signal(ws, user, payload)
  if (op === 'focus') {
    ws.focused = !!payload.value
    return
  }
  if (op === 'page')
    return send(ws, {
      type: 'page',
      request: payload.request,
      ...(await page(user, payload)),
    })
  if (op === 'delivered') {
    const last = await db.message.findUniqueOrThrow({
      where: { id, coupleId, second: !second },
    })
    const result = await db.message.updateMany({
      where: {
        coupleId,
        second: !second,
        delivered: false,
        created: { lte: last.created },
      },
      data: { delivered: true },
    })
    if (result.count)
      await publish(coupleId, {
        type: 'delivered',
        second: !second,
        until: last.created,
      })
    return
  }
  if (op === 'typing') return publish(coupleId, { type: 'typing', second }, ws)
  if (op === 'seen') {
    if (typeof id !== 'string') return
    const last = await db.message.findUniqueOrThrow({
      where: { id, coupleId, second: !second },
    })
    const { count } = await db.message.updateMany({
      where: {
        coupleId,
        second: !second,
        seen: false,
        created: { lte: last.created },
      },
      data: { seen: true, delivered: true },
    })
    if (count)
      await publish(coupleId, {
        type: 'seen',
        second: !second,
        until: last.created,
      })
    return
  }
  if (
    ['send', 'edit'].includes(op) &&
    (typeof body !== 'string' || !body.trim() || body.length > 3000)
  )
    throw Error()
  if (op === 'send') {
    await create(user, body.trim(), reply, null, payload.nonce)
    return send(ws, { type: 'ack', quick: !!payload.quick })
  }
  if (typeof id !== 'string') throw Error()
  const where = { id, coupleId, removed: false }
  let message
  if (op === 'remove') {
    message = await db.$transaction(async (tx) => {
      const row = await tx.message.update({
        where: { ...where, second },
        data: {
          body: '',
          removed: true,
          pinned: false,
          mime: null,
          reply: null,
          firstReaction: null,
          secondReaction: null,
        },
      })
      await tx.chatFile.deleteMany({ where: { id } })
      return row
    })
  } else if (op === 'edit') {
    message = await db.message.update({
      where: { ...where, second, mime: null },
      data: { body: body.trim(), edited: true },
    })
    send(ws, { type: 'ack' })
  } else if (
    op === 'react' &&
    [null, '❤️', '🥰', '😂', '😮', '😢', '👍'].includes(emoji)
  ) {
    message = await db.message.update({
      where,
      data: { [second ? 'secondReaction' : 'firstReaction']: emoji },
    })
  } else if (op === 'pin') {
    message = await db.message.update({
      where,
      data: { pinned: !!JSON.parse(input).value },
    })
  } else throw Error()
  await publish(coupleId, { type: 'change', message })
}
async function connect(ws, user, hash) {
  const room = user.coupleId
  Object.assign(ws, { hash, room, second: user.second, alive: true })
  if (!rooms.has(room)) rooms.set(room, new Set())
  rooms.get(room).add(ws)
  ws.on('error', () => ws.terminate())
  ws.on('pong', () => (ws.alive = true))
  ws.on('close', () => {
    const call = calls.get(room)
    if (call && (call.from === ws || call.to === ws)) hangup(room, call)
    rooms.get(room)?.delete(ws)
    if (!rooms.get(room)?.size) rooms.delete(room)
    presence(room)
  })
  let chain = Promise.resolve(),
    count = 0,
    start = Date.now()
  ws.on('message', (input) => {
    if (Date.now() - start > 10000) {
      count = 0
      start = Date.now()
    }
    if (++count > 100) return ws.close(4408)
    chain = chain
      .then(() => action(ws, input))
      .catch(() => send(ws, { type: 'error' }))
  })
  presence(room)
  const [history, unread, pin] = await Promise.all([
    page(user),
    db.message.count({
      where: {
        coupleId: room,
        second: !user.second,
        removed: false,
        seen: false,
      },
    }),
    db.message.findFirst({
      where: { coupleId: room, pinned: true },
      orderBy: { created: 'desc' },
    }),
  ])
  send(ws, { type: 'history', ...history, unread, pin })
}
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) ws.terminate()
    else {
      ws.alive = false
      ws.ping()
      member(ws.hash)
        .then((u) => {
          if (!u) ws.close(4401)
        })
        .catch(() => ws.terminate())
    }
  }
}, 20000).unref()

const max = 12_000_000
async function media(req, res, url) {
  const user = await member(hashOf(req))
  const fail = (status) => {
    res.writeHead(status)
    res.end()
  }
  if (!user) return fail(403)
  if (req.method === 'POST') {
    const expected = originFor(req.headers.host)
    if (!expected || req.headers.origin !== expected || req.headers['x-love'] !== '1')
      return fail(403)
    const size = Number(req.headers['content-length'])
    if (!size || size > max) return fail(413)
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    let bytes = Buffer.concat(chunks)
    let mime = req.headers['content-type']?.split(';')[0] || ''
    if (['image/png', 'image/jpeg', 'image/webp'].includes(mime)) {
      try {
        const img = sharp(bytes, { limitInputPixels: 40000000 })
        if (!['png', 'jpeg', 'webp'].includes((await img.metadata()).format))
          return fail(415)
        bytes = await img
          .rotate()
          .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
          .webp()
          .toBuffer()
        mime = 'image/webp'
      } catch {
        return fail(415)
      }
    } else {
      const valid =
        (['video/mp4', 'audio/mp4'].includes(mime) &&
          bytes.toString('ascii', 4, 8) === 'ftyp') ||
        (['video/webm', 'audio/webm'].includes(mime) &&
          bytes.toString('hex', 0, 4) === '1a45dfa3') ||
        (mime === 'audio/ogg' && bytes.toString('ascii', 0, 4) === 'OggS')
      if (!valid) return fail(415)
    }
    await create(user, '', url.searchParams.get('reply'), { bytes, mime })
    return res.end('ok')
  }
  if (req.method !== 'GET') return fail(405)
  const id = url.searchParams.get('id')
  if (!id) return fail(404)
  const [row] =
    await db.$queryRaw`SELECT m.mime,octet_length(f.bytes) AS length FROM "Message" m JOIN "ChatFile" f ON f.id=m.id WHERE m.id=${id} AND m."coupleId"=${user.coupleId} AND NOT m.removed`
  if (!row) return fail(404)
  const length = row.length
  const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
  const from = range ? Number(range[1]) : 0,
    to = range?.[2] ? Math.min(length - 1, Number(range[2])) : length - 1
  if (from > to) return fail(416)
  if (range) res.setHeader('Content-Range', `bytes ${from}-${to}/${length}`)
  res.writeHead(range ? 206 : 200, {
    'Content-Type': row.mime,
    'Content-Length': to - from + 1,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy':
      "default-src 'none'; media-src 'self'; img-src 'self'; sandbox",
  })
  for (let offset = from; offset <= to && !res.destroyed; offset += 262144) {
    const size = Math.min(262144, to - offset + 1)
    const [chunk] =
      await db.$queryRaw`SELECT substring(bytes FROM ${offset + 1}::int FOR ${size}::int) AS part FROM "ChatFile" WHERE id=${id}`
    if (!chunk) return res.destroy()
    if (!res.write(chunk.part))
      await new Promise((resolve) => {
        const done = () => {
          res.off('close', done)
          res.off('drain', done)
          resolve()
        }
        res.once('close', done)
        res.once('drain', done)
      })
  }
  res.end()
}

const { clearTrash } = require('./trash.cjs')
async function cleanup() {
  await db.session.deleteMany({ where: { expires: { lt: new Date() } } })
  await clearTrash(db)
}
setInterval(
  () => cleanup().catch(() => console.warn('Chưa dọn được dữ liệu hết hạn')),
  3600000,
).unref()
app.prepare().then(() => {
  const handle = app.getRequestHandler()
  const upgrade = app.getUpgradeHandler()
  const rates = new Map()
  setInterval(() => rates.clear(), 60000).unref()
  function rate(req, max, group) {
    const key =
      group +
      ((process.env.TRUST_PROXY === '1' &&
        req.socket.remoteAddress === '127.0.0.1' &&
        req.headers['x-real-ip']) ||
        req.socket.remoteAddress)
    rates.set(key, (rates.get(key) || 0) + 1)
    return rates.get(key) > max
  }
  const server = http.createServer((req, res) => {
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader(
      'Permissions-Policy',
      'microphone=(self), camera=(self), geolocation=()',
    )
    if (req.method === 'POST' && rate(req, 120, 'post')) {
      res.writeHead(429, { 'Content-Type': 'application/json' })
      return res.end(
        JSON.stringify({ error: 'Quá nhiều yêu cầu. Thử lại sau một phút.' }),
      )
    }
    let url
    try {
      url = new URL(req.url, 'http://localhost')
    } catch {
      res.writeHead(400)
      return res.end()
    }
    if (url.pathname === '/chat-file')
      return media(req, res, url).catch((error) => {
        res.statusCode = error.message === 'quota' ? 413 : 400
        res.end()
      })
    if (req.method === 'POST' && url.pathname === '/api')
      res.on('finish', async () => {
        try {
          if (res.statusCode !== 200 || url.searchParams.has('activity')) return
          const user = await member(hashOf(req))
          if (user) await publish(user.coupleId, { type: 'refresh' })
        } catch {}
      })
    return handle(req, res)
  })
  server.on('upgrade', async (req, socket, head) => {
    if (rate(req, 80, 'upgrade')) return socket.destroy()
    if (req.url !== '/chat') {
      if (devUpgrades?.listenerCount('upgrade')) return devUpgrades.emit('upgrade', req, socket, head)
      return upgrade(req, socket, head)
    }
    socket.on('error', () => socket.destroy())
    try {
      const hash = hashOf(req)
      const expected = originFor(req.headers.host)
      const user = expected && req.headers.origin === expected && (await member(hash))
      if (!user)
        return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
      wss.handleUpgrade(req, socket, head, (ws) =>
        connect(ws, user, hash).catch(() => ws.terminate()),
      )
    } catch {
      socket.destroy()
    }
  })
  server.listen(port, hostname, () => {
    console.log('Ngày Mình Yêu · ' + origin)
    require('./backup.cjs').schedule()
  })
})
