import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { PrismaClient } from '@prisma/client'

const origin = 'http://localhost:3000'
const db = new PrismaClient()

test('Phân quyền quản trị và kiểm soát phiên', async (t) => {
  const emails = [
    randomUUID() + '@example.test',
    randomUUID() + '@example.test',
  ]
  const password = randomUUID()
  t.after(async () => {
    const users = await db.user.findMany({ where: { email: { in: emails } } })
    await db.couple.deleteMany({
      where: { id: { in: users.map((u) => u.coupleId) } },
    })
    await db.$disconnect()
  })
  async function post(cookie, op, params, status = 200) {
    const r = await fetch(origin + '/api', {
      method: 'POST',
      headers: { origin, cookie, 'X-Love': '1' },
      body: new URLSearchParams({ op, ...params }),
    })
    assert.equal(r.status, status, op + ' ' + (await r.text()))
    return r.headers.get('set-cookie')?.split(';')[0]
  }
  const get = (cookie, query = '?admin=1') =>
    fetch(origin + '/api' + query, { headers: { cookie } })
  const a = await post('', 'register', { email: emails[0], password })
  let b = await post('', 'register', {
    email: emails[1],
    password,
    admin: 'true',
  })
  assert.equal((await get('')).status, 401)
  assert.equal((await get(b)).status, 403)
  const me = await db.user.update({
    where: { email: emails[0] },
    data: { admin: true },
  })
  const other = await db.user.findUniqueOrThrow({ where: { email: emails[1] } })
  const target = other.id
  const act = (action, status = 200) =>
    post(a, 'admin', { action, target, old: password }, status)
  await post(b, 'admin', { action: 'grant', target, old: password }, 403)
  const list = await (await get(a, '?admin=1&q=' + emails[1])).json()
  assert.equal(list.total, 1)
  assert.equal(list.users[0].id, target)
  assert.ok(!('password' in list.users[0]) && !('profile' in list.users[0]))
  assert.equal((await get(a, '?archive=' + other.coupleId)).status, 404)
  await post(
    a,
    'admin',
    { action: 'suspend', target: me.id, old: password },
    409,
  )
  await post(a, 'admin', { action: 'grant', target, old: 'wrong' }, 400)
  const report = await (
    await get(a, '?admin=1&section=reports&days=365')
  ).json()
  assert.equal(report.chart.length, 12)
  const sheet = await get(a, '?admin=1&excel=1&q=' + emails[1])
  assert.equal(
    Buffer.from(await sheet.arrayBuffer())
      .subarray(0, 2)
      .toString(),
    'PK',
  )
  await post(a, 'admin', {
    action: 'quota',
    target: other.coupleId,
    old: password,
    limit: '1',
  })
  const rooms = await (
    await get(a, '?admin=1&section=rooms&q=' + other.coupleId)
  ).json()
  assert.equal(rooms.rooms[0].quotaMB, 1)
  await post(a, 'admin', {
    action: 'suspend',
    target,
    old: password,
    duration: '1',
    reason: 'Kiểm thử',
  })
  const blocked = await (
    await get(a, '?admin=1&filter=blocked&q=' + emails[1])
  ).json()
  assert.equal(blocked.users[0].reason, 'Kiểm thử')
  assert.ok(Date.parse(blocked.users[0].suspendedUntil) > Date.now())
  assert.equal((await get(b, '')).status, 401)
  const login = { email: emails[1], password }
  await post('', 'login', login, 403)
  await act('resume')
  b = await post('', 'login', login)
  await act('grant')
  assert.equal((await get(b)).status, 401)
  b = await post('', 'login', login)
  assert.equal((await get(b)).status, 200)
  await act('suspend', 409)
  await act('demote')
  b = await post('', 'login', login)
  assert.equal((await get(b)).status, 403)
  await act('revoke')
  assert.equal((await get(b, '')).status, 401)
  await post(a, 'setPin', { pin: '123457', repeat: '123457' })
  await post(a, 'lock', {})
  assert.equal((await get(a)).status, 423)
  await act('grant', 423)
})
