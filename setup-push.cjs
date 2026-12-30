const fs = require('node:fs')
if (!/^VAPID_KEY=.+/m.test(fs.readFileSync('.env', 'utf8'))) {
  const { privateKey } = require('node:crypto').generateKeyPairSync('ec', {
    namedCurve: 'prime256v1',
  })
  fs.appendFileSync(
    '.env',
    '\nVAPID_KEY=' +
      privateKey
        .export({ format: 'der', type: 'pkcs8' })
        .toString('base64url') +
      '\n',
  )
}
