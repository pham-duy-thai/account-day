const crypto = require('node:crypto')
function allowed(endpoint) {
  try {
    const u = new URL(endpoint)
    return (
      u.protocol === 'https:' &&
      !u.port &&
      !u.username &&
      !u.password &&
      [
        'fcm.googleapis.com',
        'updates.push.services.mozilla.com',
        'web.push.apple.com',
        'push.services.mozilla.com',
      ].includes(u.hostname)
    )
  } catch {
    return false
  }
}
function publicKey() {
  if (!process.env.VAPID_KEY) return ''
  const jwk = crypto
    .createPublicKey(
      crypto.createPrivateKey({
        key: Buffer.from(process.env.VAPID_KEY, 'base64url'),
        format: 'der',
        type: 'pkcs8',
      }),
    )
    .export({ format: 'jwk' })
  return Buffer.concat([
    Buffer.from([4]),
    Buffer.from(jwk.x, 'base64url'),
    Buffer.from(jwk.y, 'base64url'),
  ]).toString('base64url')
}
async function push(db, coupleId, second) {
  const key = publicKey()
  if (!key) return
  const sessions = await db.session.findMany({
    where: {
      user: { coupleId, second },
      expires: { gt: new Date() },
      push: { not: null },
    },
    select: { push: true },
  })
  await Promise.allSettled(
    [...new Set(sessions.map((s) => s.push))]
      .filter(allowed)
      .map(async (endpoint) => {
        const encode = (o) =>
          Buffer.from(JSON.stringify(o)).toString('base64url')
        const jwt =
          encode({ typ: 'JWT', alg: 'ES256' }) +
          '.' +
          encode({
            aud: new URL(endpoint).origin,
            exp: Math.floor(Date.now() / 1000) + 3600,
            sub:
              process.env.VAPID_CONTACT ||
              process.env.APP_ORIGIN ||
              'http://localhost:3000',
          })
        const signature = crypto
          .sign('sha256', Buffer.from(jwt), {
            key: Buffer.from(process.env.VAPID_KEY, 'base64url'),
            format: 'der',
            type: 'pkcs8',
            dsaEncoding: 'ieee-p1363',
          })
          .toString('base64url')
        const res = await fetch(endpoint, {
          method: 'POST',
          redirect: 'error',
          signal: AbortSignal.timeout(8000),
          headers: {
            Authorization: 'vapid t=' + jwt + '.' + signature + ', k=' + key,
            TTL: '300',
            'Content-Length': '0',
          },
        })
        if ([404, 410].includes(res.status))
          await db.session.updateMany({
            where: { push: endpoint },
            data: { push: null },
          })
        else if (!res.ok) console.warn('Push HTTP', res.status)
      }),
  )
}
module.exports = { allowed, publicKey, push }
