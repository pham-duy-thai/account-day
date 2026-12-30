// Run only from a trusted terminal with access to this database.
require('@next/env').loadEnvConfig(process.cwd())
const { PrismaClient } = require('@prisma/client')
const db = new PrismaClient()
async function bootstrap() {
  let email = process.argv[2]
  if (!email) {
    const cli = require('node:readline/promises').createInterface({
      input: process.stdin, output: process.stdout,
    })
    try { email = await cli.question('Email đã đăng ký của quản trị viên đầu tiên: ') }
    finally { cli.close() }
  }
  email = email.trim().toLowerCase()
  await db.$transaction(async tx => {
    if (await tx.user.count({ where: { admin: true, suspended: false } }))
      throw Error('Đã có quản trị viên. Hãy cấp quyền bổ sung trong /admin.')
    const account = await tx.user.findUnique({ where: { email } })
    if (!account || account.suspended) throw Error('Hãy đăng ký tài khoản đang hoạt động trước.')
    await tx.user.update({ where: { id: account.id }, data: { admin: true } })
    await tx.session.deleteMany({ where: { userId: account.id } })
  }, { isolationLevel: 'Serializable' })
  console.log('Đã cấp quyền cho ' + email + '. Đăng nhập lại và mở /admin.')
}
bootstrap().catch(e => {
  console.error(e.message)
  process.exitCode = 1
}).finally(() => db.$disconnect())
