'use client'
import { useEffect, useState } from 'react'
type Entry = {
  id: string
  body: string
  kind: string
  image?: string
  date: string
  second: boolean
  mime?: string
  created: string
  locked?: boolean
}
type Snapshot = {
  profile?: { names: string[] }
  items: Entry[]
  messages: Entry[]
}
export default function Archive() {
  const [data, set] = useState<Snapshot>(),
    [url, link] = useState(''),
    [error, warn] = useState(false)
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('id')
    if (!id) {
      warn(true)
      return
    }
    const path = '/api?archive=' + encodeURIComponent(id)
    link(path)
    fetch(path, { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) throw Error()
        set(await r.json())
      })
      .catch(() => warn(true))
  }, [])
  return (
    <main className="p-5">
      <section className="panel max-w-2xl mx-auto">
        <a href="/" className="link">
          ← Trang chủ
        </a>
        <h2 className="mt-4">Kỷ niệm đã lưu</h2>
        {error ? (
          <p>Không mở được bản lưu. Kiểm tra tài khoản và kết nối.</p>
        ) : !data ? (
          <p>Đang mở…</p>
        ) : (
          <>
            <p>{data.profile?.names.join(' ♥ ')} · Chỉ đọc</p>
            <a className="link" href={url} download="ky-niem.json">
              Tải dữ liệu văn bản
            </a>
            {[data.items, data.messages].map((group, i) => (
              <section key={i}>
                <h3 className="mt-6">
                  {i ? 'Tin nhắn' : 'Kỷ niệm'} ({group.length})
                </h3>
                {group.map((x) => (
                  <article className="py-3 break-words" key={x.id}>
                    <small>
                      {data.profile?.names[+x.second]} ·{' '}
                      {x.date || new Date(x.created).toLocaleString('vi-VN')}
                    </small>
                    {x.locked ? 'Thư chưa đến ngày mở' : x.body}
                    {x.image && (
                      <img
                        loading="lazy"
                        className="rounded-xl mt-3"
                        alt={x.body}
                        src={url + '&photo=' + x.image}
                      />
                    )}
                    {x.mime && (
                      <a className="link" href={url + '&file=' + x.id}>
                        Tải tệp đính kèm ({x.mime})
                      </a>
                    )}
                  </article>
                ))}
              </section>
            ))}
          </>
        )}
      </section>
    </main>
  )
}
