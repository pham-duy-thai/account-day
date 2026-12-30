import { useEffect, useState } from 'react'
import { Modal } from './ui'
import { CalendarHeart, Phone, Video } from 'lucide-react'
import type { Profile } from './counter'
import { day, fmt, iso, src } from './shared'

export type CallRecord = {
  id: string
  started: string
  answered?: string
  ended: string
  declined: boolean
  video: boolean
  second: boolean
}

export function History({
  calls,
  second,
  seen,
  readCalls,
  redial,
}: {
  seen?: string
  readCalls: () => void
  redial?: (video: boolean) => void
  calls: CallRecord[]
  second: boolean
}) {
  const [open, show] = useState(false)
  const missed = calls.filter(
    (x) =>
      !x.answered &&
      !x.declined &&
      x.second !== second &&
      (!seen || x.ended > seen),
  )
  return (
    <>
      <button
        className="historyTrigger"
        aria-haspopup="dialog"
        onClick={() => {
          show(true)
          if (missed.length) readCalls()
        }}
      >
        Lịch sử cuộc gọi
        {missed.length ? ' · ' + missed.length + ' cuộc nhỡ' : ''}
      </button>
      {open && (
        <Modal title="Lịch sử cuộc gọi" close={() => show(false)}>
          <div className="history">
            {!calls.length && <p>Chưa có cuộc gọi.</p>}
            {calls.map((x) => {
              const mine = x.second === second
              const seconds = x.answered
                ? Math.max(
                    0,
                    Math.floor(
                      (Date.parse(x.ended) - Date.parse(x.answered)) / 1000,
                    ),
                  )
                : 0
              const status = x.answered
                ? Math.floor(seconds / 60) +
                  ':' +
                  String(seconds % 60).padStart(2, '0')
                : x.declined
                  ? 'Từ chối'
                  : mine
                    ? 'Không trả lời'
                    : 'Cuộc gọi nhỡ'
              return (
                <div className="row" key={x.id}>
                  {x.video ? <Video /> : <Phone />}
                  <div className="grow">
                    {mine ? 'Gọi đi' : 'Gọi đến'} ·{' '}
                    {x.video ? 'Video' : 'Thoại'}
                    <small>{new Date(x.started).toLocaleString('vi-VN')}</small>
                  </div>
                  <b>{status}</b>
                  <button
                    className="link"
                    disabled={!redial}
                    onClick={() => {
                      show(false)
                      redial?.(x.video)
                    }}
                  >
                    Gọi lại
                  </button>
                </div>
              )
            })}
            {calls.length === 50 && (
              <small>Hiển thị 50 cuộc gần nhất. Tải ZIP để xem toàn bộ.</small>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}

export function Reminders({
  profile,
  today,
  items,
  days,
  open,
}: {
  profile: Profile
  today: string
  days: number
  open: (n: number) => void
  items: { kind: string; date: string; body: string }[]
}) {
  const events = items
    .filter((x) => x.kind === 'plan')
    .map((x) => ({ date: x.date, title: x.body, tab: 9 }))
  function yearly(start: string, title: string) {
    if (!start) return
    const year = Number(today.slice(0, 4))
    for (const y of [year, year + 1]) {
      let date = y + start.slice(4)
      if (date.endsWith('-02-29') && iso(Date.parse(date)) !== date)
        date = y + '-02-28'
      if (date > start) events.push({ date, title, tab: 5 })
    }
  }
  yearly(profile.start, 'Kỷ niệm ngày yêu')
  profile.birthdays?.forEach((date, i) =>
    yearly(date, 'Sinh nhật ' + profile.names[i]),
  )
  for (const n of [100, 200, 500, 1000])
    events.push({
      date: iso(Date.parse(profile.start) + day * n),
      title: 'Kỷ niệm ' + n + ' ngày',
      tab: 5,
    })
  const upcoming = events
    .filter(
      (x) =>
        x.date >= today && Date.parse(x.date) - Date.parse(today) <= days * day,
    )
    .sort((a, b) => a.date.localeCompare(b.date))
  if (!upcoming.length) return null
  return (
    <section className="panel">
      <h3>Đừng quên nhé</h3>
      {upcoming.map((x, i) => (
        <button
          key={i}
          className="row w-full text-left"
          onClick={() => open(x.tab)}
        >
          <CalendarHeart className="shrink-0" />
          <span className="grow break-words">{x.title}</span>
          <b>{today === x.date ? 'Hôm nay' : fmt(x.date)}</b>
        </button>
      ))}
    </section>
  )
}

const backgrounds = {
  default: '',
  rose: 'linear-gradient(140deg,#ffd6dc,#e7cafa)',
  mint: 'linear-gradient(140deg,#abe4d4,#e2f6fa)',
  night: 'linear-gradient(140deg,#17254a,#634675)',
}
export function wallpaper(value: string, photos: string[]) {
  if (photos.includes(value))
    return 'linear-gradient(#0003,#0003),url("' + src(value) + '")'
  return backgrounds[value] || ''
}
export function Preferences({
  value,
  photos,
  choose,
  days,
  remind,
}: {
  value: string
  photos: string[]
  choose: (s: string) => void
  days: number
  remind: (n: number) => void
}) {
  return (
    <details className="my-5">
      <summary>Hình nền chat và lời nhắc</summary>
      <p>Hình nền trên trình duyệt này</p>
      <div className="swatches">
        {Object.keys(backgrounds).map((key, i) => (
          <button
            key={key}
            aria-pressed={value === key}
            onClick={() => choose(key)}
            style={{ background: backgrounds[key] || 'var(--soft)' }}
          >
            {['Mặc định', 'Hồng', 'Bạc hà', 'Đêm'][i]}
          </button>
        ))}
      </div>
      {!!photos.length && (
        <div className="covers">
          {photos.map((id, i) => (
            <button
              key={id}
              aria-pressed={value === id}
              onClick={() => choose(id)}
            >
              <img loading="lazy" src={src(id)} alt={'Ảnh nền ' + (i + 1)} />
            </button>
          ))}
        </div>
      )}
      <label>
        Nhắc sinh nhật, kỷ niệm và lịch hẹn trên trang chủ
        <select value={days} onChange={(e) => remind(Number(e.target.value))}>
          <option value="-1">Tắt</option>
          <option value="0">Đúng ngày</option>
          {[1, 3, 7, 14].map((n) => (
            <option key={n} value={n}>
              Trước {n} ngày
            </option>
          ))}
        </select>
      </label>
    </details>
  )
}

export function PinField({ repeat = false }) {
  return (
    <label>
      {repeat ? 'Nhập lại PIN' : 'PIN 6 chữ số'}
      <input
        type="password"
        autoComplete="off"
        inputMode="numeric"
        name={repeat ? 'repeat' : 'pin'}
        pattern="[0-9]{6}"
        required
        maxLength={6}
      />
    </label>
  )
}

export function Storage({
  clear,
  busy,
  revision,
}: {
  clear: () => void
  busy: boolean
  revision: unknown
}) {
  const [open, toggle] = useState(false)
  const [sizes, set] = useState<{
    photos: number
    chat: number
    trash: number
    limit: number
  }>()
  const [error, warn] = useState(false)
  useEffect(() => {
    if (!open) return
    let stopped = false
    fetch('/api?storage=1', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw Error()
        const data = await res.json()
        if (!stopped) {
          set(data)
          warn(false)
        }
      })
      .catch(() => {
        if (!stopped) warn(true)
      })
    return () => {
      stopped = true
    }
  }, [open, revision])
  const size = (n: number) =>
    n < 1000
      ? n + ' B'
      : n < 1e6
        ? (n / 1000).toFixed(1) + ' KB'
        : (n / 1e6).toFixed(2) + ' MB'
  return (
    <details className="my-5" onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>Dung lượng và tải dữ liệu</summary>
      {error ? (
        <p>Không đọc được dung lượng.</p>
      ) : sizes ? (
        <>
          <h3>
            {size(sizes.photos + sizes.chat)} tệp trong không gian hiện tại
          </h3>
          {sizes.limit ? (
            <>
              <progress
                aria-label="Dung lượng đã dùng"
                className="w-full"
                max={sizes.limit * 1e6}
                value={sizes.photos + sizes.chat}
              />
              Hạn mức {sizes.limit} MB
            </>
          ) : (
            <small>Không giới hạn</small>
          )}
          <p>Ảnh hồ sơ và kỷ niệm · {size(sizes.photos)}</p>
          <p>Tệp trò chuyện · {size(sizes.chat)}</p>
          <p>Trong đó ảnh ở thùng rác · {size(sizes.trash)}</p>
          <button
            className="link"
            disabled={busy}
            onClick={() => {
              if (
                confirm(
                  'Xóa vĩnh viễn mọi mục trong thùng rác của cả hai, kể cả nội dung văn bản?',
                )
              )
                clear()
            }}
          >
            Dọn thùng rác
          </button>
        </>
      ) : (
        <p role="status">Đang tính…</p>
      )}
      <a className="link block my-3" href="/api?zip=1" download>
        Tải toàn bộ dữ liệu và tệp (.zip)
      </a>
      <small>
        Gồm cả thùng rác. Thư chưa mở vẫn được khóa. Tệp ZIP không có mật khẩu.
      </small>
    </details>
  )
}
