'use client'
import { useEffect, useState } from 'react'
import { Loading } from '../ui'
import { useIdleLock } from '../idle'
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
  hasPin?: boolean
  profile?: { names: string[] }
  items: Entry[]
  messages: Entry[]
}
export default function Archive() {
  const [data, set] = useState<Snapshot>(),
    [url, link] = useState(''),
    [error, warn] = useState(false)
  useIdleLock(!!data?.hasPin)
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key === 'love-session') location.replace('/')
    }
    const id = new URLSearchParams(location.search).get('id')
    if (!id) {
      warn(true)
      return
    }
    const path = '/api?archive=' + encodeURIComponent(id)
    link(path)
    window.addEventListener('storage', changed)
    fetch(path, { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 423) return location.replace('/')
        if (!r.ok) throw Error()
        set(await r.json())
      })
      .catch(() => warn(true))
    return () => window.removeEventListener('storage', changed)
  }, [])
  return (
    <main className="archivePage">
      <section className="panel max-w-2xl mx-auto">
        <a href="/" className="link">
          ← Trang chủ
        </a>
        <h2 className="mt-4">Kỷ niệm đã lưu</h2>
        {error ? (
          <p role="alert">
            Không mở được bản lưu. Kiểm tra tài khoản và kết nối.
          </p>
        ) : !data ? (
          <Loading label="Đang mở bản lưu…" />
        ) : (
          <>
            <p>{data.profile?.names.join(' ♥ ')} · Chỉ đọc</p>
            <div className="archiveDownloads">
              <a className="link" href={url} download="ky-niem.json">
                Tải dữ liệu văn bản
              </a>
              <a className="link" href={url + '&zip=1'} download>
                Tải bản lưu và tệp (.zip)
              </a>
            </div>
            {[data.items, data.messages].map((group, i) => (
              <section key={i}>
                <h3 className="mt-6">
                  {i ? 'Tin nhắn' : 'Kỷ niệm'} ({group.length})
                </h3>
                {!group.length && <p>Chưa có nội dung trong mục này.</p>}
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
