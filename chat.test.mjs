import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { PrismaClient } from '@prisma/client'
import sharp from 'sharp'
const WebSocket = createRequire(import.meta.url)('ws')
const db = new PrismaClient()
const origin = 'http://localhost:3000'
test('Chat riêng qua WebSocket và tệp có xác thực', async (t) => {
  const emails = [],
    sockets = []
  t.after(async () => {
    sockets.forEach((s) => s.terminate())
    const users = await db.user.findMany({ where: { email: { in: emails } } })
    await db.couple.deleteMany({
      where: { id: { in: users.map((u) => u.coupleId) } },
    })
    await db.$disconnect()
  })
  async function api(cookie, op, invite = '') {
    const body = new FormData()
    body.set('op', op)
    if (op === 'register') {
      emails.push(randomUUID() + '@example.test')
      body.set('email', emails.at(-1))
      body.set('password', randomUUID())
      body.set('invite', invite)
    }
    const res = await fetch(origin + '/api', {
      method: 'POST',
      headers: { cookie, origin, 'x-love': '1' },
      body,
    })
    assert.equal(res.status, 200)
    return (
      res.headers.get('set-cookie')?.split(';')[0] || (await res.json()).code
    )
  }
  function connect(cookie, allowed = true, site = origin) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket('ws://127.0.0.1:3000/chat', {
        headers: { cookie, origin: site },
      })
      sockets.push(ws)
      const queue = []
      ws.on('message', (raw) => queue.push(JSON.parse(raw)))
      ws.next = async (type, check = () => true) => {
        for (let n = 0; n < 200; n++) {
          const i = queue.findIndex((j) => j.type === type && check(j))
          if (i !== -1) return queue.splice(i, 1)[0]
          await new Promise((r) => setTimeout(r, 20))
        }
        throw Error('Thiếu sự kiện ' + type)
      }
      ws.sendOp = (op, fields = {}) =>
        ws.send(JSON.stringify({ op, ...fields }))
      ws.on('open', () => (allowed ? resolve(ws) : reject(Error('Sai quyền'))))
      ws.on('error', (e) =>
        !allowed && e.message.includes('403') ? resolve(null) : reject(e),
      )
    })
  }
  const a = await api('', 'register')
  await connect(a, false)
  const b = await api('', 'register', await api(a, 'invite'))
  const c = await api('', 'register')
  await api('', 'register', await api(c, 'invite'))
  await connect('', false)
  await connect(a, false, 'https://example.org')
  const A = await connect(a),
    B = await connect(b),
    C = await connect(c)
  await A.next('online', (j) => j.value)
  await B.next('history')
  A.sendOp('call', {
    signal: 'offer',
    key: 'call-test',
    value: { video: false },
  })
  assert.equal((await B.next('call')).signal, 'offer')
  B.sendOp('call', {
    signal: 'answer',
    key: 'call-test',
    value: { video: false },
  })
  assert.equal((await A.next('call')).signal, 'answer')
  A.sendOp('call', { signal: 'end', key: 'call-test' })
  assert.equal((await B.next('call')).signal, 'end')
  A.sendOp('typing')
  await B.next('typing')
  A.sendOp('send', { body: 'Nhớ em ❤️', nonce: 'test-1' })
  A.sendOp('send', { body: 'Nhớ em ❤️', nonce: 'test-1' })
  const {
    message: { id, body },
  } = await B.next('new')
  assert.equal(body, 'Nhớ em ❤️')
  B.sendOp('delivered', { id })
  await A.next('delivered')
  B.sendOp('seen', { id })
  await A.next('seen')
  B.sendOp('edit', { id, body: 'khác' })
  await B.next('error')
  C.sendOp('pin', { id, value: true })
  await C.next('error')
  B.sendOp('react', { id, emoji: '🥰' })
  assert.equal((await A.next('change')).message.secondReaction, '🥰')
  B.sendOp('pin', { id, value: true })
  assert.ok((await A.next('change')).message.pinned)
  A.sendOp('edit', { id, body: 'Thương em' })
  await B.next('change', (j) => j.message.edited)
  B.sendOp('send', { body: '♥', reply: id })
  await A.next('new', (j) => j.message.reply === id)
  const file = await sharp({
    create: { width: 10, height: 10, channels: 3, background: 'blue' },
  })
    .png()
    .toBuffer()
  const upload = await fetch(origin + '/chat-file', {
    method: 'POST',
    headers: { cookie: a, origin, 'x-love': '1', 'content-type': 'image/png' },
    body: file,
  })
  assert.equal(upload.status, 200)
  const photo = (await B.next('new', (j) => j.message.mime === 'image/webp'))
    .message
  const get = (cookie) =>
    fetch(origin + '/chat-file?id=' + photo.id, {
      headers: { cookie, range: 'bytes=0-9' },
    })
  assert.equal((await get(c)).status, 404)
  const range = await get(b)
  assert.equal(range.status, 206)
  assert.equal((await range.arrayBuffer()).byteLength, 10)
  A.sendOp('remove', { id: photo.id })
  await B.next('change', (j) => j.message.removed)
  assert.equal((await get(b)).status, 404)
  const again = await connect(a)
  assert.equal((await again.next('history')).messages.length, 3)
  const owner = await db.user.findUniqueOrThrow({ where: { email: emails[0] } })
  await db.message.createMany({
    data: Array.from({ length: 55 }, (_, i) => ({
      coupleId: owner.coupleId,
      second: false,
      body: 'Trang ' + i,
    })),
  })
  const reader = await connect(a)
  const first = await reader.next('history')
  assert.equal(first.messages.length, 40)
  reader.sendOp('page', { before: first.messages[0].id })
  assert.equal((await reader.next('page')).messages.length, 18)
  reader.sendOp('page', { query: 'thương' })
  assert.equal((await reader.next('page')).messages[0].id, id)
  C.sendOp('page', { query: 'thương' })
  assert.equal((await C.next('page')).messages.length, 0)
  await api(b, 'logout')
  await connect(b, false)
  A.sendOp('send', { body: 'Kiểm tra phiên' })
  await A.next('online', (j) => !j.value)
})
