const { Prisma } = require('@prisma/client')

// Lock only this batch. A concurrent restore must not lose its photo.
async function clearTrash(db, coupleId) {
  const cutoff = new Date(Date.now() - 30 * 86400000)
  const scope = coupleId === undefined
    ? Prisma.empty
    : Prisma.sql`AND "coupleId" = ${coupleId}`
  return db.$executeRaw`
    WITH expired AS (
      SELECT id FROM "Item"
      WHERE deleted < ${cutoff} ${scope}
      ORDER BY deleted
      LIMIT 200 FOR UPDATE SKIP LOCKED
    ), removed AS (
      DELETE FROM "Item" USING expired
      WHERE "Item".id = expired.id
      RETURNING "Item".image, "Item"."coupleId"
    )
    DELETE FROM "Photo" USING removed
    WHERE "Photo".id = removed.image
      AND "Photo"."coupleId" = removed."coupleId"
  `
}
module.exports = { clearTrash }
