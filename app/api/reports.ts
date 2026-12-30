import type { PrismaClient } from '@prisma/client'
import { statfs } from 'node:fs/promises'
import { cpus, totalmem, freemem } from 'node:os'
import { Readable } from 'node:stream'
import { ZipFile } from 'yazl'

function cpuTime() {
  return cpus().reduce(
    (out, cpu) => {
      out.idle += cpu.times.idle
      out.all += Object.values(cpu.times).reduce((a, b) => a + b, 0)
      return out
    },
    { idle: 0, all: 0 },
  )
}
export async function health(db: PrismaClient) {
  const before = cpuTime()
  const [disk, [database]] = await Promise.all([
    statfs(process.cwd()).catch(() => null),
    db.$queryRaw<
      { bytes: number }[]
    >`SELECT pg_database_size(current_database())::float8 bytes`,
    new Promise((resolve) => setTimeout(resolve, 200)),
  ])
  const after = cpuTime()
  return {
    cpu: Math.round(
      100 *
        (1 - (after.idle - before.idle) / Math.max(1, after.all - before.all)),
    ),
    ram: totalmem(),
    used: totalmem() - freemem(),
    database: database.bytes,
    free: disk && disk.bavail * disk.bsize,
    capacity: disk && disk.blocks * disk.bsize,
    uptime: Math.floor(process.uptime()),
  }
}
export async function growth(db: PrismaClient, days: number) {
  const monthly = days === 365
  const unit = monthly ? 'month' : 'day'
  const count = monthly ? 12 : days
  return db.$queryRaw<{ label: string; users: number; pairs: number }[]>`
    WITH dates AS (SELECT date_trunc(${unit}, now() AT TIME ZONE 'Asia/Ho_Chi_Minh')
      - i * CASE WHEN ${monthly} THEN interval '1 month' ELSE interval '1 day' END AS bucket
      FROM generate_series(0, ${count}::int-1) i),
    joined AS (SELECT date_trunc(${unit},"registeredAt" + interval '7 hours') AS bucket,
        count(*)::int AS n FROM "User" GROUP BY 1),
    paired AS (SELECT date_trunc(${unit},"pairedAt" + interval '7 hours') AS bucket,
        count(*)::int AS n FROM "Couple" GROUP BY 1)
    SELECT to_char(d.bucket, 'YYYY-MM-DD') label, coalesce(j.n,0) users, coalesce(p.n,0) pairs
    FROM dates d LEFT JOIN joined j USING(bucket) LEFT JOIN paired p USING(bucket)
    ORDER BY d.bucket`
}

export function excel(rows: string[][]) {
  const zip = new ZipFile()
  const xml = (name: string, text: string) =>
    zip.addBuffer(
      Buffer.from('<?xml version="1.0" encoding="UTF-8"?>' + text),
      name,
    )
  const ns = 'http://schemas.openxmlformats.org/'
  xml(
    '[Content_Types].xml',
    `<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
  )
  function rel(name: string, type: string, target: string) {
    xml(
      name,
      `<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${ns}officeDocument/2006/relationships/${type}" Target="${target}"/></Relationships>`,
    )
  }
  rel('_rels/.rels', 'officeDocument', 'xl/workbook.xml')
  rel('xl/_rels/workbook.xml.rels', 'worksheet', 'worksheets/sheet1.xml')
  xml(
    'xl/workbook.xml',
    `<workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${ns}officeDocument/2006/relationships"><sheets><sheet name="Tài khoản" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  )
  // Inline strings keep user-supplied fields literal even when they start with =.
  const lines = rows
    .map(
      (row) =>
        '<row>' +
        row
          .map(
            (v) =>
              '<c t="inlineStr"><is><t>' +
              v
                .replace(/[\x00-\x1f]/g, ' ')
                .replaceAll('&', '&amp;')
                .replaceAll('<', '&lt;')
                .replaceAll('>', '&gt;') +
              '</t></is></c>',
          )
          .join('') +
        '</row>',
    )
    .join('')
  xml(
    'xl/worksheets/sheet1.xml',
    `<worksheet xmlns="${ns}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="8" width="32" customWidth="1"/></cols><sheetData>${lines}</sheetData><autoFilter ref="A1:H${rows.length}"/></worksheet>`,
  )
  zip.end()
  return new Response(Readable.toWeb(zip.outputStream) as ReadableStream, {
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="tai-khoan.xlsx"',
      'Cache-Control': 'private, no-store',
    },
  })
}
