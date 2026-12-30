// Serialize uploads in a room. Check the stored, converted file sizes after writing.
async function lockRoom(tx, room) {
  await tx.$queryRaw`SELECT id FROM "Couple" WHERE id=${room} FOR UPDATE`
}
async function checkQuota(tx, room) {
  const [limit] =
    await tx.$queryRaw`SELECT "quotaMB" FROM "Couple" WHERE id=${room}`
  if (!limit?.quotaMB) return
  const [usage] = await tx.$queryRaw`SELECT
    (SELECT coalesce(sum(octet_length(bytes)),0) FROM "Photo" WHERE "coupleId"=${room}) +
    (SELECT coalesce(sum(octet_length(f.bytes)),0) FROM "ChatFile" f JOIN "Message" m ON f.id=m.id WHERE m."coupleId"=${room}) AS bytes`
  if (usage.bytes > BigInt(limit.quotaMB) * 1000000n) throw Error('quota')
}
module.exports = { lockRoom, checkQuota }
