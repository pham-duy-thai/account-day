import { useEffect, useRef, useState } from 'react'
export type Room = {
  id: string
  emails: string[]
  bytes: number
  quotaMB: number
  createdAt: string
  pairedAt: string
  images: number
  videos: number
  messages: number
  status: string
}
type System = {
  cpu: number
  ram: number
  used: number
  free: number
  capacity: number
  database: number
  uptime: number
}
export type Extras = {
  rooms: Room[]
  mail: boolean
  config: { registration: boolean; defaultMB: number }
  events: {
    id: string
    at: string
    actor: string
    target: string
    action: string
    note: string
  }[]
  chart: { label: string; users: number; pairs: number }[]
  system?: System
}
export function stamp(value: string) {
  return value
    ? new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
    : 'Chưa ghi nhận'
}
export function size(n: number) {
  if (n == null) return 'Chưa có số liệu'
  const i = Math.min(4, Math.floor(Math.log10(Math.max(1, n)) / 3))
  return (
    (n / 1000 ** i).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) +
    ' ' +
    ['B', 'KB', 'MB', 'GB', 'TB'][i]
  )
}
const names = {
  paired: 'Đã ghép đôi',
  single: 'Chưa ghép',
  archived: 'Đã lưu trữ',
}
export function Spaces({
  rooms,
  edit,
}: {
  rooms: Room[]
  edit: (r: Room) => void
}) {
  return (
    <div className="roomCards">
      {rooms.map((r) => (
        <article key={r.id}>
          <div>
            <b>{names[r.status]}</b>
            <small>Tạo · {stamp(r.createdAt)}</small>
          </div>
          <strong>{r.emails.join(' · ') || 'Không gian cũ'}</strong>
          <small>{r.id}</small>
          {r.pairedAt && <small>Ghép đôi · {stamp(r.pairedAt)}</small>}
          <p>
            {r.images} ảnh · {r.videos} video · {r.messages} tin nhắn
          </p>
          <b>
            {size(r.bytes)} /{' '}
            {r.quotaMB ? size(r.quotaMB * 1000000) : 'Không giới hạn'}
          </b>
          {r.quotaMB > 0 && (
            <progress
              aria-label="Dung lượng đã dùng"
              value={Math.min(1, r.bytes / (r.quotaMB * 1000000))}
              max={1}
            />
          )}
          {r.status !== 'archived' && (
            <button onClick={() => edit(r)}>Đặt hạn mức</button>
          )}
        </article>
      ))}
    </div>
  )
}
export function Reports({
  data,
  days,
  setDays,
}: {
  data: Extras
  days: string
  setDays: (s: string) => void
}) {
  const peak = Math.max(1, ...data.chart.flatMap((x) => [x.users, x.pairs]))
  const [point, inspect] = useState('')
  const graph = useRef<HTMLDivElement>(null)
  const last = data.chart.at(-1)?.label
  useEffect(() => {
    const node = graph.current
    if (!node) return
    const align = () => {
      if (!node.contains(document.activeElement))
        node.scrollLeft = node.scrollWidth
    }
    align()
    const observer = new ResizeObserver(align)
    observer.observe(node)
    return () => observer.disconnect()
  }, [last, data.chart.length])
  const selected = data.chart.find((x) => x.label === point)
  return (
    <section className="adminList insightsPanel">
      <div className="adminTools">
        <h2>Đăng ký và ghép đôi</h2>
        <select
          aria-label="Khoảng báo cáo"
          value={days}
          onChange={(e) => {
            inspect('')
            setDays(e.target.value)
          }}
        >
          <option value="7">7 ngày</option>
          <option value="30">30 ngày</option>
          <option value="365">12 tháng</option>
        </select>
      </div>
      <div className="legend">
        <span>
          Tài khoản mới <b>{data.chart.reduce((n, x) => n + x.users, 0)}</b>
        </span>
        <span>
          Ghép đôi <b>{data.chart.reduce((n, x) => n + x.pairs, 0)}</b>
        </span>
      </div>
      <div
        ref={graph}
        className="growth"
        role="group"
        aria-label="Biểu đồ theo kỳ"
      >
        {data.chart.map((x) => {
          const title =
            x.label + ' · ' + x.users + ' tài khoản · ' + x.pairs + ' cặp'
          return (
            <button
              key={x.label}
              title={title}
              aria-label={title}
              onFocus={() => inspect(x.label)}
              onClick={() => inspect(x.label)}
            >
              <span className="period">
                {days === '365'
                  ? x.label.slice(5, 7) + '/' + x.label.slice(2, 4)
                  : x.label.slice(8) + '/' + x.label.slice(5, 7)}
              </span>
              <i style={{ height: (100 * x.users) / peak + '%' }} />
              <i style={{ height: (100 * x.pairs) / peak + '%' }} />
            </button>
          )
        })}
      </div>
      <small aria-live="polite">
        {selected
          ? selected.label +
            ' · ' +
            selected.users +
            ' tài khoản · ' +
            selected.pairs +
            ' cặp'
          : (data.chart[0]?.label || '') +
            ' — ' +
            (data.chart.at(-1)?.label || '')}{' '}
        · Theo dữ liệu còn lưu có mốc thời gian (UTC+7).
      </small>
    </section>
  )
}
export function SystemView({ system: s }: { system: System }) {
  return (
    <section className="adminGrid">
      <article>
        CPU máy chủ<strong>{s.cpu}%</strong>
        <span>Mẫu tại thời điểm tải</span>
      </article>
      <article>
        RAM đang dùng<strong>{size(s.used)}</strong>
        <span>Tổng {size(s.ram)}</span>
      </article>
      <article>
        Ổ ứng dụng còn trống<strong>{size(s.free)}</strong>
        <span>Tổng {size(s.capacity)}</span>
      </article>
      <article>
        PostgreSQL<strong>{size(s.database)}</strong>
        <span>
          Đang kết nối · Ứng dụng chạy {Math.floor(s.uptime / 60)} phút
        </span>
      </article>
    </section>
  )
}
