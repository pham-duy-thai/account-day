import test from 'node:test'
import assert from 'node:assert/strict'
import { PrismaClient } from '@prisma/client'
import sharp from 'sharp'
import { randomUUID } from 'node:crypto'
const url = 'http://localhost:3000'
const db = new PrismaClient()
test('Không gian riêng của hai người', async (t) => {
  const emails = [0, 1, 2].map(() => randomUUID() + '@example.test')
  const password = randomUUID()
  t.after(async () => {
    const users = await db.user.findMany({ where: { email: { in: emails } } })
    const ids = users.map((u) => u.coupleId)
    const archived = await db.archive.findMany({
      where: { userId: { in: users.map((u) => u.id) } },
    })
    ids.push(...archived.map((x) => x.coupleId))
    await db.photo.deleteMany({ where: { coupleId: { in: ids } } })
    await db.couple.deleteMany({ where: { id: { in: ids } } })
    await db.$disconnect()
  })
  async function post(cookie, op, fields = {}, expected = 200) {
    const body = new FormData()
    for (const [k, v] of Object.entries({ op, ...fields }))
      for (const val of Array.isArray(v) ? v : [v]) body.append(k, val)
    const r = await fetch(url + '/api', {
      method: 'POST',
      headers: { cookie, origin: url, 'x-love': '1' },
      body,
    })
    const j = await r.json()
    assert.equal(r.status, expected, j.error)
    return r.headers.get('set-cookie')?.split(';')[0] || j
  }
  const get = (cookie, path = '') =>
    fetch(url + '/api' + path, { headers: { cookie } })
  assert.equal((await get('')).status, 401)
  const a = await post('', 'register', { email: emails[0], password })
  const canceled = await post(a, 'invite')
  await post(a, 'cancelInvite')
  await post(
    '',
    'register',
    { email: emails[1], password, invite: canceled.code },
    409,
  )
  const { code } = await post(a, 'invite')
  const b = await post('', 'register', {
    email: emails[1],
    password,
    invite: code,
  })
  await post('', 'register', { email: emails[2], password, invite: code }, 409)
  const c = await post('', 'register', { email: emails[2], password })
  await post(b, 'invite', {}, 409)
  const pic = new Blob(
    [
      await sharp({
        create: { width: 24, height: 24, channels: 3, background: 'red' },
      })
        .png()
        .toBuffer(),
    ],
    { type: 'image/png' },
  )
  await post(a, 'profile', {
    a: 'An',
    b: 'Bình',
    start: '2024-02-29',
    pa: pic,
    pb: pic,
  })
  for (const kind of ['event', 'album', 'wish', 'note'])
    await post(b, 'add', {
      kind,
      body: 'Thử nghiệm',
      date: '2025-03-01',
      image: pic,
    })
  const { items, profile } = await (await get(a)).json()
  assert.equal(profile.names[1], 'Bình')
  assert.equal(items.length, 4)
  await post(a, 'add', {
    kind: 'album',
    image: [pic, pic],
    date: '2025-04-02',
    category: 'Ảnh đôi',
  })
  assert.equal(
    (await (await get(b)).json()).items.filter((x) => x.category === 'Ảnh đôi')
      .length,
    2,
  )
  await post(
    a,
    'profile',
    { a: 'An', b: 'Bình', start: '2024-02-29', revision: '0' },
    409,
  )
  await post(a, 'add', {
    kind: 'letter',
    date: '2099-12-31',
    body: 'Thư riêng chưa được mở',
  })
  const letter = (await (await get(b)).json()).items.find(
    (x) => x.kind === 'letter',
  )
  assert.equal(letter.body, '')
  assert.ok(letter.locked)
  await post(b, 'editItem', { id: letter.id, body: 'khác' }, 400)
  await post(b, 'add', {
    kind: 'journal',
    date: '2026-03-01',
    body: 'Nhật ký',
    place: 'Hà Nội',
    image: pic,
  })
  await post(a, 'add', { kind: 'plan', date: '2027-03-01', body: 'Hẹn hò' })
  const today = new Date(Date.now() + 25200000).toISOString().slice(0, 10)
  for (const body of ['Vui', 'Nhớ'])
    await post(a, 'add', { kind: 'mood', date: today, body })
  assert.deepEqual(
    (await (await get(b)).json()).items
      .filter((x) => x.kind === 'mood')
      .map((x) => x.body),
    ['Nhớ'],
  )
  const album = items.find((x) => x.kind === 'album')
  await post(b, 'favorite', { id: album.id })
  await post(a, 'delete', { id: album.id })
  assert.ok(
    (await (await get(a)).json()).items.find((x) => x.id === album.id).deleted,
  )
  await post(b, 'restore', { id: album.id })
  assert.ok(
    (await (await get(a)).json()).items.find((x) => x.id === album.id).favorite,
  )
  await post(a, 'push', { endpoint: 'https://example.invalid/push' }, 400)
  assert.equal((await (await get(c)).json()).items.length, 0)
  for (const id of [...profile.photos, items.find((x) => x.image).image]) {
    assert.equal(
      (await get(b, '?photo=' + id)).headers.get('content-type'),
      'image/webp',
    )
    assert.equal((await get(c, '?photo=' + id)).status, 404)
  }
  const id = items.find((x) => x.kind === 'wish').id
  await post(c, 'delete', { id }, 409)
  await post(a, 'toggle', { id, done: 'true' })
  assert.ok((await (await get(b)).json()).items.some((x) => x.done))
  for (const x of items) await post(a, 'delete', { id: x.id })
  const session2 = await post('', 'login', { email: emails[0], password })
  await post(a, 'revoke')
  assert.equal((await get(session2)).status, 401)
  const next = randomUUID()
  await post(b, 'password', { old: password, next })
  const recovery = (await post(b, 'recoveryKey', { old: next })).recovery
  const reset = { email: emails[1], proof: recovery, password: randomUUID() }
  await post('', 'recover', reset)
  assert.equal((await get(b)).status, 401)
  await post('', 'recover', reset, 400)
  await post('', 'login', { email: emails[1], password: reset.password })
  await post(a, 'logout')
  assert.equal((await get(a)).status, 401)
  await post('', 'login', { email: emails[0], password: 'badpassword' }, 401)
  const A = await post('', 'login', { email: emails[0], password })
  await post(A, 'unlink', { old: password })
  assert.equal((await get(A)).status, 401)
  const fresh = await post('', 'login', { email: emails[0], password })
  const state = await (await get(fresh)).json()
  assert.equal(state.items.length, 0)
  assert.equal(state._count.users, 1)
  const path = '?archive=' + state.archives[0].coupleId
  assert.equal((await get(fresh, path)).status, 200)
  const invitation = await post(fresh, 'invite')
  await post(c, 'join', { old: password, invite: invitation.code })
  const partner = await post('', 'login', { email: emails[2], password })
  assert.equal((await get(partner, path)).status, 404)
  assert.equal((await (await get(partner)).json())._count.users, 2)
})
