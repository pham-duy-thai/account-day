// Trust only configured origins. Preserve Host when forwarding HTTPS and WSS.
function originFor(host) {
  const primary = new URL(process.env.APP_ORIGIN || 'http://localhost:3000')
  const external = process.env.PUBLIC_ORIGIN && new URL(process.env.PUBLIC_ORIGIN)
  if (external && external.protocol === 'https:' && host === external.host)
    return external.origin
  if (host === primary.host) return primary.origin
  if (primary.hostname === 'localhost' && host === '127.0.0.1:' + primary.port)
    return primary.origin
  return null
}
module.exports = { originFor }
