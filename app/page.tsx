'use client'
import { useEffect, useState, FormEvent, useRef } from 'react'
import {
  Heart,
  BookHeart,
  CalendarDays,
  MailOpen,
  ArchiveRestore,
  Sun,
  Moon,
  Settings,
  Images,
  CalendarHeart,
  Mail,
  CheckCircle2,
  LogOut,
  Trash2,
  ArrowRight,
  Plus,
  LockKeyhole,
  Eye,
  EyeOff,
  AtSign,
  Camera,
} from 'lucide-react'
import Scene from './scene'
import Chat from './chat'
import { Home, MessagesSquare, UserRound } from 'lucide-react'

type Profile = {
  cover?: string
  names: string[]
  nicks: string[]
  photos: string[]
  start: string
}
type Item = {
  favorite: boolean
  category: string
  place: string
  deleted?: string
  locked?: boolean
  id: string
  body: string
  date: string
  kind: string
  image: string
  done: boolean
  second: boolean
}
type Data = {
  archives: { coupleId: string; created: string }[]
  ice: RTCIceServer[]
  verified: boolean
  pushKey: string
  pushOn: boolean
  revision: number
  devices: { key: string; device: string; created: string; current: boolean }[]
  profile: Profile
  second: boolean
  email: string
  _count: { users: number; messages: number }
  items: Item[]
}
const tabs = [
  'home',
  'album',
  'event',
  'wish',
  'note',
  'profile',
  'chat',
  'journal',
  'letter',
  'plan',
  'trash',
]
const labels = [
  'Hai đứa',
  'Album',
  'Dòng thời gian',
  'Điều ước',
  'Lời nhắn',
  'Cài đặt',
  'Tin nhắn',
  'Nhật ký',
  'Thư hẹn giờ',
  'Lịch chung',
  'Thùng rác',
]
const icons = [
  Heart,
  Images,
  CalendarHeart,
  CheckCircle2,
  Mail,
  Settings,
  MessagesSquare,
  BookHeart,
  MailOpen,
  CalendarDays,
  ArchiveRestore,
]
const src = (id: string) => '/api?photo=' + id
const iso = (t: number) => new Date(t + 25200000).toISOString().slice(0, 10)
const fmt = (s: string) => s.split('-').reverse().join('/')
const day = 86400000
function Counter({ p }: { p: Profile }) {
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const start = Date.parse(p.start + 'T00:00:00+07:00'),
    diff = Math.max(0, now - start)
  const days = Math.floor(diff / day)
  const anniversary = (y: number) =>
    Date.parse(
      (y + p.start.slice(4) == y + '-02-29' &&
      new Date(Date.UTC(y, 1, 29)).getUTCMonth() === 2
        ? y + '-02-28'
        : y + p.start.slice(4)) + 'T00:00:00+07:00',
    )
  let y = Math.max(+iso(now).slice(0, 4), +p.start.slice(0, 4) + 1)
  if (anniversary(y) + day <= now) y++
  const milestones = [100, 200, 500, 1000]
    .map((n) => ({ t: start + n * day, title: n + ' ngày' }))
    .concat({
      t: anniversary(y),
      title: 'Kỷ niệm ' + (y - Number(p.start.slice(0, 4))) + ' năm',
    })
    .sort((a, b) => a.t - b.t)
  const next = milestones.find((x) => x.t + day > now)!
  const previous = Math.max(
    start,
    ...milestones.filter((x) => x.t + day <= now).map((x) => x.t),
  )
  return (
    <>
      <section className="panel counter">
        {p.cover && (
          <img className="cover" src={src(p.cover)} alt="Ảnh bìa của hai đứa" />
        )}
        <svg className="sprig" viewBox="0 0 520 200" aria-hidden="true">
          {[0, 1].map((i) => (
            <g key={i} transform={i ? 'translate(520,0) scale(-1,1)' : ''}>
              <path
                d="M-20 180Q48 155 52 82T110 -6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              {[0, 1, 2, 3, 4].map((j) => (
                <g
                  key={j}
                  transform={
                    'translate(' +
                    [12, 40, 51, 60, 86][j] +
                    ' ' +
                    [165, 132, 91, 51, 13][j] +
                    ') rotate(' +
                    (-38 + j * 13) +
                    ')'
                  }
                >
                  <path
                    fill="currentColor"
                    d="M0 0Q-30 -4 -23 -33Q0 -28 0 0 M0 0Q27 -6 23 -30Q0 -22 0 0"
                  />
                </g>
              ))}
            </g>
          ))}
        </svg>
        <div className="flex justify-center items-start gap-5">
          {p.names.map((n, i) => (
            <div key={i} className="contents">
              {i === 1 && (
                <Heart className="pulse mt-9" fill="currentColor" size={32} />
              )}
              <div className="w-28 break-words">
                {p.photos[i] ? (
                  <img className="face" alt={n} src={src(p.photos[i])} />
                ) : (
                  <span className="face">{n[0]}</span>
                )}
                <h3>{p.nicks[i] || n}</h3>
                {p.nicks[i] && <small>{n}</small>}
              </div>
            </div>
          ))}
        </div>
        <p className="tag mt-7">Chúng mình đã yêu nhau</p>
        <strong>{days}</strong>
        <h3>ngày</h3>
        <div className="flex justify-center gap-4 my-6">
          {[3600, 60, 1].map((v, i) => (
            <div className="time" key={v}>
              {String(Math.floor(diff / 1000 / v) % (i ? 60 : 24)).padStart(
                2,
                '0',
              )}
              <small>{['giờ', 'phút', 'giây'][i]}</small>
            </div>
          ))}
        </div>
        <p>Từ ngày {fmt(p.start)}</p>
      </section>
      <section className="panel">
        <div className="nextdate">
          <div className="tag">Hẹn nhau vào {fmt(iso(next.t))}</div>
          <h2>{next.title}</h2>
          <progress
            value={Math.min(
              1,
              diff === 0
                ? 0
                : (now - previous) / Math.max(1, next.t - previous),
            )}
            max={1}
          />
          <p>
            {next.t <= now
              ? 'Chúc mừng ngày của hai đứa ♥'
              : 'Còn ' + Math.ceil((next.t - now) / day) + ' ngày'}
          </p>
        </div>
        <h3>Những cột mốc</h3>
        {milestones.map((m) => {
          const left = Math.ceil((m.t - now) / day)
          return (
            <div key={m.title} className="row">
              <CalendarHeart />
              <div className="grow">
                {m.title}
                <small>{fmt(iso(m.t))}</small>
              </div>
              <b>
                {left > 0
                  ? 'Còn ' + left + ' ngày'
                  : left === 0
                    ? 'Hôm nay ♥'
                    : 'Đã qua'}
              </b>
            </div>
          )
        })}
      </section>
    </>
  )
}
export default function Page() {
  const [recover, recoverMode] = useState(false),
    [mail, mailMode] = useState(false),
    [recovery, saveKey] = useState('')
  useEffect(() => {
    fetch('/api?config=1')
      .then((r) => r.json())
      .then((j) => mailMode(j.mail))
      .catch(() => {})
  }, [])
  const quick = useRef<((text: string) => boolean) | null>(null),
    seq = useRef(0),
    dirty = useRef(false),
    revision = useRef(0)
  const [online, status] = useState(false),
    [notice, info] = useState(''),
    [offline, offlineMode] = useState(false),
    [category, group] = useState(''),
    [fav, stars] = useState(false),
    [picture, view] = useState(''),
    [slideshow, play] = useState(false),
    [promptInstall, install] = useState<any>(null)
  const [unread, setUnread] = useState(0)
  const [data, set] = useState<Data | null>(),
    [tab, go] = useState(0),
    [register, join] = useState(false),
    [show, reveal] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState(''),
    [code, invite] = useState(''),
    [dark, night] = useState(false),
    [color, tint] = useState('')
  async function load() {
    const id = ++seq.current
    const r = await fetch('/api', { cache: 'no-store' })
    if (id !== seq.current) return
    if (r.status === 401) {
      localStorage.removeItem('offlineDate')
      offlineMode(false)
      dirty.current = false
      saveKey('')
      info('')
      view('')
      set(null)
      invite('')
      return
    }
    if (!r.ok) throw Error()
    const next = await r.json()
    if (id === seq.current) {
      if (!dirty.current) revision.current = next.revision
      set(next)
    }
  }
  useEffect(() => {
    if ('serviceWorker' in navigator)
      navigator.serviceWorker.register('/notify.js').catch(() => {})
    const installable = (e: Event) => {
      e.preventDefault()
      install(e)
    }
    window.addEventListener('beforeinstallprompt', installable)
    if (location.hash === '#chat') go(6)
    offlineMode(!!localStorage.offlineDate)
    night(localStorage.dark === 'true')
    tint(localStorage.tint || '')
    load().catch(() => warn('Không thể kết nối. Hãy tải lại trang.'))
    return () => window.removeEventListener('beforeinstallprompt', installable)
  }, [])
  useEffect(() => {
    if (!data) return
    const refresh = () => {
      if (!document.hidden && !busy)
        load().catch(() => warn('Không thể đồng bộ.'))
    }
    window.addEventListener('online', refresh)
    const id = setInterval(refresh, 30000)
    return () => {
      window.removeEventListener('online', refresh)
      clearInterval(id)
    }
  }, [!!data, busy])
  async function act(
    op: string,
    fields: Record<string, string> = {},
    form?: HTMLFormElement,
  ) {
    wait(true)
    warn('')
    info('')
    try {
      const f = new FormData(form)
      if (op === 'profile') f.set('revision', String(revision.current))
      Object.entries({ ...fields, op }).forEach(([k, v]) => f.set(k, v))
      const r = await fetch('/api', {
          method: 'POST',
          headers: { 'X-Love': '1' },
          body: f,
        }),
        j = await r.json()
      if (!r.ok) {
        if (r.status === 401 && data) {
          set(null)
          invite('')
          dirty.current = false
          localStorage.removeItem('offlineDate')
          offlineMode(false)
        }
        warn(j.error)
        return
      }
      if (j.notice) info(j.notice)
      if (op === 'join' || op === 'unlink') {
        localStorage.removeItem('offlineDate')
        window.location.replace('/')
        return
      }
      if (op === 'mail') return
      if (op === 'recover') {
        recoverMode(false)
        return
      }
      if (j.recovery) {
        saveKey(j.recovery)
        form?.reset()
        return
      }
      if (op === 'password' || op === 'logout') saveKey('')
      if (op === 'cancelInvite') invite('')
      if (op === 'profile') {
        dirty.current = false
        if (localStorage.offlineDate)
          localStorage.offlineDate = String(f.get('start'))
      }
      if (op === 'password') form?.reset()
      if (op === 'logout') {
        group('')
        stars(false)
        view('')
        location.hash = ''
      }
      if (j.code) {
        invite(j.code)
        return
      }
      await load()
      if (op === 'add') form?.reset()
      if (op === 'logout' || op === 'profile') {
        go(0)
        join(false)
      }
    } catch {
      warn('Kết nối bị gián đoạn. Hãy tải lại để kiểm tra.')
    } finally {
      wait(false)
    }
  }
  const submit =
    (op: string, fields?: Record<string, string>) =>
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      act(op, fields, e.currentTarget)
    }
  const p = data?.profile,
    index = p ? tab : 5,
    kind = tabs[index],
    today = iso(Date.now())
  const live = data?.items.filter((x) => !x.deleted) || []
  const photos = live.filter((x) => x.kind === 'album')
  const flash = photos.filter(
    (x) => x.date < today && x.date.slice(4) === today.slice(4),
  )
  const note = live.find((x) => x.kind === 'note')
  const items =
    index === 10
      ? data?.items.filter((x) => x.deleted) || []
      : live.filter(
          (x) =>
            x.kind === kind &&
            (index !== 1 ||
              ((!category || x.category === category) && (!fav || x.favorite))),
        )
  if (index === 9 || index === 8)
    items.sort((a, b) => a.date.localeCompare(b.date))
  const badges = [
    '🥰 Hạnh phúc',
    '❤️ Nhớ',
    '😊 Vui',
    '🥺 Cần ôm',
    '😴 Buồn ngủ',
    '😢 Buồn',
  ]
  if (index === 2 || index === 1)
    items.sort((a, b) => b.date.localeCompare(a.date))
  const message = error && (
    <p className="error" role="alert">
      {error}
    </p>
  )
  const gallery = (index === 0 ? photos : items).filter((x) => x.image)
  const pos = gallery.findIndex((x) => x.image === picture)
  function shift(n: number) {
    if (pos >= 0)
      view(gallery[(pos + n + gallery.length) % gallery.length].image)
  }
  useEffect(() => {
    if (!picture) {
      play(false)
      return
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') view('')
      if (e.key === 'ArrowRight') shift(1)
      if (e.key === 'ArrowLeft') shift(-1)
    }
    window.addEventListener('keydown', onKey)
    const timer = slideshow
      ? window.setInterval(() => shift(1), 3500)
      : undefined
    return () => {
      window.removeEventListener('keydown', onKey)
      clearInterval(timer)
    }
  }, [picture, slideshow, pos, gallery.length])
  return (
    <main
      className={dark ? 'dark' : ''}
      style={color && !dark ? { ['--accent' as string]: color } : {}}
    >
      <header>
        <div className="brand">
          <Heart fill="currentColor" />
          Ngày Mình Yêu
        </div>
        <div className="flex gap-2">
          <button
            className="circle"
            aria-label="Đổi sáng tối"
            onClick={() => {
              localStorage.dark = String(!dark)
              night(!dark)
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          {data && (
            <button
              aria-label="Đăng xuất"
              className="circle"
              onClick={() => act('logout')}
            >
              <LogOut />
            </button>
          )}
        </div>
      </header>
      {promptInstall && (
        <button
          className="install"
          onClick={async () => {
            await promptInstall.prompt()
            install(null)
          }}
        >
          Cài Ngày Mình Yêu lên thiết bị
        </button>
      )}
      {data === undefined ? (
        <div className="text-center p-10">{message || 'Đang mở…'}</div>
      ) : !data ? (
        <section className="gate">
          <div className="art">
            <Scene />
            <div className="relative">
              <div className="flourish">─　♥　─</div>
              <h1>
                Từng ngày
                <br />
                <i>bên nhau</i>
              </h1>
              <p>
                Lưu giữ những khoảnh khắc
                <br />
                chỉ thuộc về hai đứa.
              </p>
            </div>
          </div>
          <div className="entry">
            <form
              key={String(register) + recover}
              onSubmit={submit(
                recover ? 'recover' : register ? 'register' : 'login',
              )}
            >
              <div className="badge">
                <Heart fill="currentColor" />
              </div>
              <h2>
                {recover
                  ? 'Đặt lại mật khẩu'
                  : register
                    ? 'Tạo tài khoản'
                    : 'Mừng bạn trở lại'}
              </h2>
              <p>
                {recover
                  ? 'Dùng mã khôi phục đã lưu trong Tài khoản hoặc mã gửi đến email đã xác minh.'
                  : register
                    ? 'Bắt đầu câu chuyện của hai bạn.'
                    : 'Đăng nhập vào không gian của hai bạn.'}
              </p>
              <label>
                Email
                <div className="field">
                  <AtSign />
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="Email của bạn"
                    required
                  />
                </div>
              </label>
              <label>
                {recover ? 'Mật khẩu mới' : 'Mật khẩu'}
                <div className="field">
                  <LockKeyhole />
                  <input
                    type={show ? 'text' : 'password'}
                    name="password"
                    autoComplete={
                      register || recover ? 'new-password' : 'current-password'
                    }
                    placeholder="Ít nhất 10 ký tự"
                    minLength={10}
                    maxLength={128}
                    required
                  />
                  <button
                    type="button"
                    aria-label="Hiện hoặc ẩn mật khẩu"
                    onClick={() => reveal(!show)}
                  >
                    {show ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </label>
              {(recover || (register && mail)) && (
                <label>
                  Mã {recover ? 'khôi phục' : 'xác thực'}
                  <input name="proof" required autoComplete="one-time-code" />
                  {mail && (
                    <button
                      type="button"
                      className="link mt-2"
                      disabled={busy}
                      onClick={(e) =>
                        act('mail', {
                          email: String(
                            new FormData(e.currentTarget.form!).get('email'),
                          ),
                        })
                      }
                    >
                      Gửi mã qua email
                    </button>
                  )}
                </label>
              )}
              {register && (
                <label>
                  Mã mời của người ấy
                  <input
                    name="invite"
                    placeholder="Để trống để tạo không gian mới"
                  />
                </label>
              )}
              {notice && <p role="status">{notice}</p>}
              {message}
              <button className="primary" disabled={busy}>
                {recover
                  ? 'Đặt lại mật khẩu'
                  : register
                    ? 'Tạo tài khoản'
                    : 'Đăng nhập'}
                <ArrowRight />
              </button>
              {!register && (
                <button
                  type="button"
                  className="link w-full"
                  onClick={() => {
                    recoverMode(!recover)
                    info('')
                    warn('')
                  }}
                >
                  {recover ? 'Quay lại đăng nhập' : 'Quên mật khẩu?'}
                </button>
              )}
              <div className="text-center mt-6">
                {register ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    join(!register)
                    recoverMode(false)
                    info('')
                    warn('')
                    reveal(false)
                  }}
                >
                  {register ? 'Đăng nhập' : 'Đăng ký'}
                </button>
              </div>
            </form>
          </div>
        </section>
      ) : (
        <div className="wrap">
          {p && (
            <nav className="mainnav">
              {[Home, MessagesSquare, CalendarHeart, UserRound].map(
                (Icon, i) => {
                  const target = [0, 6, 1, 5][i]
                  return (
                    <button
                      key={i}
                      className={
                        tab === target ||
                        (i === 2 && ((tab >= 1 && tab <= 4) || tab >= 7))
                          ? 'selected'
                          : ''
                      }
                      onClick={() => {
                        if (
                          dirty.current &&
                          tab === 5 &&
                          target !== 5 &&
                          !confirm('Bỏ các thay đổi hồ sơ chưa lưu?')
                        )
                          return
                        if (tab !== target) {
                          dirty.current = false
                          revision.current = data.revision
                        }
                        info('')
                        go(target)
                        warn('')
                      }}
                    >
                      <Icon />
                      {['Trang chủ', 'Tin nhắn', 'Kỷ niệm', 'Tài khoản'][i]}
                      {i === 1 && unread > 0 && <b>{unread}</b>}
                    </button>
                  )
                },
              )}
            </nav>
          )}
          {p && ((index >= 1 && index <= 4) || index >= 7) && (
            <nav className="subnav">
              {icons.map(
                (Icon, i) =>
                  i > 0 &&
                  (i < 5 || i >= 7) && (
                    <button
                      key={i}
                      className={tab === i ? 'selected' : ''}
                      onClick={() => {
                        go(i)
                        warn('')
                      }}
                    >
                      <Icon />
                      {labels[i]}
                    </button>
                  ),
              )}
            </nav>
          )}
          {p && data._count.users === 2 && (
            <Chat
              ice={data.ice}
              key={data.email}
              pushKey={data.pushKey}
              pushOn={data.pushOn}
              status={status}
              quick={(fn) => {
                quick.current = fn
              }}
              sync={() => load().catch(() => warn('Không thể đồng bộ.'))}
              active={index === 6}
              second={data.second}
              name={p.nicks[+!data.second] || p.names[+!data.second]}
              avatar={p.photos[+!data.second]}
              unread={setUnread}
              open={() => go(6)}
            />
          )}
          {message}
          {notice && (
            <button className="toast" onClick={() => info('')}>
              {notice} ×
            </button>
          )}
          {picture && (
            <section
              className="lightbox viewer"
              role="dialog"
              aria-label="Ảnh kỷ niệm"
            >
              <button aria-label="Đóng ảnh" onClick={() => view('')}>
                Đóng ×
              </button>
              <img
                src={src(picture)}
                alt="Kỷ niệm"
                onTouchStart={(e) =>
                  (e.currentTarget.dataset.x = String(e.touches[0].clientX))
                }
                onTouchEnd={(e) => {
                  const d =
                    e.changedTouches[0].clientX -
                    Number(e.currentTarget.dataset.x)
                  if (Math.abs(d) > 65) shift(d < 0 ? 1 : -1)
                }}
              />
              <div className="text-center">
                <div>{gallery[pos]?.body}</div>
                {gallery.length > 1 && (
                  <>
                    <button onClick={() => shift(-1)}>← Trước</button>
                    <button onClick={() => play(!slideshow)}>
                      {slideshow ? 'Tạm dừng' : 'Trình chiếu'}
                    </button>
                    <button onClick={() => shift(1)}>Tiếp →</button>
                  </>
                )}
              </div>
            </section>
          )}
          {index === 6 ? (
            data._count.users === 1 ? (
              <section className="panel mx-auto max-w-xl text-center">
                <h2>Phòng chat của hai đứa</h2>
                <p>
                  Mời người ấy tạo tài khoản bằng mã riêng để bắt đầu trò
                  chuyện.
                </p>
                <button className="primary" onClick={() => go(5)}>
                  Mở tài khoản để tạo mã mời
                </button>
              </section>
            ) : null
          ) : index === 0 && p ? (
            <div className="dashboard">
              <Counter
                p={{
                  ...p,
                  cover: photos.some((x) => x.image === p.cover) ? p.cover : '',
                }}
              />
              <section className="panel together">
                <div className="flex items-center justify-between gap-3">
                  <h3>Hôm nay thế nào?</h3>
                  <button className="link" onClick={() => go(6)}>
                    {online ? '● Đang online' : 'Nhắn tin'} ›
                  </button>
                </div>
                <div className="duo">
                  {p.names.map((name, i) => (
                    <div key={i}>
                      <small>{p.nicks[i] || name}</small>
                      {live.find(
                        (x) =>
                          x.kind === 'mood' &&
                          x.date === today &&
                          +x.second === i,
                      )?.body || 'Chưa chia sẻ'}
                    </div>
                  ))}
                </div>
                <div className="feelings">
                  {badges.map((x) => (
                    <button
                      key={x}
                      disabled={busy}
                      onClick={() =>
                        act('add', { kind: 'mood', body: x, date: today })
                      }
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {data._count.users === 2 && (
                  <div className="feelings gifts">
                    {[
                      '❤️ Nhớ người ấy',
                      '🤗 Gửi một cái ôm',
                      '🌹 Tặng hoa',
                    ].map((x) => (
                      <button
                        key={x}
                        onClick={() => {
                          if (quick.current?.(x)) go(6)
                          else warn('Đang kết nối lại phòng chat.')
                        }}
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                )}
              </section>
              <section className="panel highlights">
                <div className="flex justify-between items-center">
                  <h3>
                    {flash.length ? 'Ngày này năm ấy' : 'Kỷ niệm gần đây'}
                  </h3>
                  <button className="link" onClick={() => go(1)}>
                    Album ›
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 my-4">
                  {(flash.length ? flash : photos).slice(0, 3).map((x) => (
                    <button key={x.id} onClick={() => view(x.image)}>
                      <img
                        className="rounded-2xl aspect-square object-cover w-full"
                        loading="lazy"
                        alt={x.body}
                        src={src(x.image)}
                      />
                    </button>
                  ))}
                </div>
                {!photos.length && (
                  <button className="link" onClick={() => go(1)}>
                    + Lưu tấm ảnh đầu tiên
                  </button>
                )}
                {note && (
                  <button className="noteCard" onClick={() => go(4)}>
                    <small>
                      💌 {p.names[+note.second]} · {fmt(note.date)}
                    </small>
                    <span className="line-clamp-3 break-words">
                      {note.body}
                    </span>
                  </button>
                )}
                <div className="stats">
                  <div>
                    {photos.length}
                    <small>Ảnh</small>
                  </div>
                  <div>
                    {data._count.messages}
                    <small>Tin nhắn</small>
                  </div>
                  <div>
                    {live.filter((x) => x.kind === 'wish' && x.done).length}
                    <small>Điều ước đã làm</small>
                  </div>
                </div>
                {live
                  .filter(
                    (x) =>
                      ['plan', 'letter'].includes(x.kind) && x.date >= today,
                  )
                  .sort((a, b) => a.date.localeCompare(b.date))
                  .slice(0, 3)
                  .map((x) => (
                    <button
                      className="block mt-3 text-left break-words"
                      key={x.id}
                      onClick={() => go(x.kind === 'letter' ? 8 : 9)}
                    >
                      {fmt(x.date)} · {x.locked ? '💌 Thư hẹn giờ' : x.body}
                    </button>
                  ))}
              </section>
            </div>
          ) : index === 5 ? (
            <section className="panel mx-auto max-w-2xl">
              <h2>{p ? 'Hồ sơ hai đứa' : 'Chuyện mình bắt đầu'}</h2>
              <p>
                {data.email} · Bạn là người thứ {data.second ? 'hai' : 'nhất'}
              </p>
              <form
                key={data.email + revision.current}
                onChange={() => (dirty.current = true)}
                onSubmit={submit('profile')}
              >
                <div className="grid sm:grid-cols-2 gap-5">
                  {['a', 'b'].map((k, i) => (
                    <div key={k}>
                      <label>
                        Tên người thứ {i ? 'hai' : 'nhất'}
                        <input
                          name={k}
                          defaultValue={p?.names[i]}
                          required
                          maxLength={50}
                        />
                      </label>
                      <label>
                        Biệt danh
                        <input
                          name={'n' + k}
                          defaultValue={p?.nicks[i]}
                          maxLength={30}
                        />
                      </label>
                      <label>
                        <Camera className="inline mr-2" />
                        Ảnh đại diện{' '}
                        {p?.photos[i] && (
                          <img src={src(p.photos[i])} alt="" className="face" />
                        )}
                        <input
                          type="file"
                          name={'p' + k}
                          accept="image/png,image/jpeg,image/webp"
                        />
                      </label>
                    </div>
                  ))}
                </div>
                {photos.length > 0 && (
                  <fieldset className="mt-5">
                    <legend>Ảnh bìa từ album</legend>
                    <div className="covers">
                      <label>
                        <input
                          type="radio"
                          name="cover"
                          value=""
                          defaultChecked={
                            !photos.some((x) => x.image === p?.cover)
                          }
                        />
                        Bỏ ảnh
                      </label>
                      {photos.map((x) => (
                        <label key={x.id}>
                          <input
                            type="radio"
                            name="cover"
                            value={x.image}
                            defaultChecked={p?.cover === x.image}
                          />
                          <img
                            loading="lazy"
                            alt={x.body || fmt(x.date)}
                            src={src(x.image)}
                          />
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                <label>
                  Ngày bắt đầu yêu
                  <input
                    type="date"
                    name="start"
                    required
                    max={today}
                    min="1900-01-01"
                    defaultValue={p?.start}
                  />
                </label>
                <button className="primary" disabled={busy}>
                  Lưu hồ sơ
                </button>
              </form>
              <div className="row">
                Màu chủ đạo{' '}
                {[
                  '#a32b50',
                  '#775199',
                  '#286b62',
                  '#984323',
                  '#ab4969',
                  '#5e5363',
                ].map((c) => (
                  <button
                    aria-label={'Màu ' + c}
                    key={c}
                    style={{ background: c }}
                    className="circle text-white"
                    onClick={() => {
                      localStorage.tint = c
                      tint(c)
                      night(false)
                      localStorage.dark = 'false'
                    }}
                  >
                    {(color || '#a32b50') === c ? '✓' : ''}
                  </button>
                ))}
              </div>
              <label className="row">
                <input
                  type="checkbox"
                  className="w-auto"
                  checked={offline}
                  disabled={!p}
                  onChange={(e) => {
                    offlineMode(e.target.checked)
                    if (e.target.checked) localStorage.offlineDate = p.start
                    else localStorage.removeItem('offlineDate')
                  }}
                />{' '}
                Lưu ngày bắt đầu trên thiết bị để đếm khi ngoại tuyến
              </label>
              <details>
                <summary>Bảo mật và thiết bị ({data.devices.length})</summary>
                <a href="/api?export=1" className="link block mt-4">
                  Xuất hồ sơ và nội dung văn bản (.json)
                </a>
                {mail && !data.verified && (
                  <form onSubmit={submit('verify')}>
                    <button
                      type="button"
                      className="link mt-4"
                      onClick={() => act('mail', { email: data.email })}
                    >
                      Gửi mã xác minh email
                    </button>
                    <input placeholder="Mã xác minh" name="proof" required />
                    <button className="primary" disabled={busy}>
                      Xác minh email
                    </button>
                  </form>
                )}
                <form onSubmit={submit('recoveryKey')}>
                  <label>
                    Mật khẩu để tạo mã khôi phục
                    <input
                      type="password"
                      name="old"
                      required
                      autoComplete="current-password"
                    />
                  </label>
                  <button className="link my-3" disabled={busy}>
                    Tạo mã khôi phục dùng một lần
                  </button>
                  <small>
                    Giữ mã ở nơi an toàn. Tạo lại mã hoặc đổi mật khẩu sẽ vô
                    hiệu hóa mã trước.
                  </small>
                  {recovery && (
                    <input
                      aria-label="Mã khôi phục"
                      readOnly
                      value={recovery}
                      onFocus={(e) => e.target.select()}
                    />
                  )}
                </form>
                <form onSubmit={submit('password')}>
                  <label>
                    Mật khẩu hiện tại
                    <input
                      type="password"
                      name="old"
                      required
                      autoComplete="current-password"
                    />
                  </label>
                  <label>
                    Mật khẩu mới
                    <input
                      type="password"
                      minLength={10}
                      maxLength={128}
                      name="next"
                      autoComplete="new-password"
                      required
                    />
                  </label>
                  <button className="primary" disabled={busy}>
                    Đổi mật khẩu
                  </button>
                </form>
                {data.devices.map((d) => (
                  <div key={d.key} className="row">
                    <small className="grow break-words">
                      {d.current ? 'Thiết bị này · ' : ''}
                      {new Date(d.created).toLocaleString('vi-VN')}
                      <br />
                      {d.device}
                    </small>
                    {!d.current && (
                      <button
                        className="link"
                        onClick={() => act('revoke', { key: d.key })}
                      >
                        Đăng xuất
                      </button>
                    )}
                  </div>
                ))}
                <button className="link" onClick={() => act('revoke')}>
                  Đăng xuất các thiết bị khác
                </button>
              </details>
              {data._count.users === 1 ? (
                <>
                  <button
                    className="link"
                    disabled={busy}
                    onClick={() => act('invite')}
                  >
                    Tạo mã mời người ấy
                  </button>
                  <button
                    className="link ml-4"
                    onClick={() => act('cancelInvite')}
                  >
                    Hủy mã mời
                  </button>
                  {code && (
                    <>
                      <p>
                        Gửi riêng mã này để người ấy điền khi đăng ký. Mã dùng
                        một lần trong 24 giờ. Tạo mã mới sẽ hủy mã trước.
                      </p>
                      <input
                        readOnly
                        onFocus={(e) => e.target.select()}
                        value={code}
                      />
                    </>
                  )}
                </>
              ) : (
                <p>Đã kết nối hai tài khoản ♥</p>
              )}
              <details className="mt-5">
                <summary>
                  {data._count.users === 2
                    ? 'Hủy liên kết'
                    : 'Tham gia bằng mã mời có sẵn'}
                </summary>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const op = data._count.users === 2 ? 'unlink' : 'join'
                    if (
                      confirm(
                        'Lưu không gian hiện tại ở chế độ chỉ đọc và đăng xuất các thiết bị liên quan?',
                      )
                    )
                      act(op, {}, e.currentTarget)
                  }}
                >
                  <p className="my-3">
                    {data._count.users === 2
                      ? 'Mỗi người sẽ có một không gian mới trống và phải đăng nhập lại. Cả hai vẫn đọc được bản lưu chung trước đây. Người liên kết sau không có quyền xem bản lưu.'
                      : 'Không gian cũ được lưu lại cho riêng bạn. Hồ sơ của người mời sẽ được dùng cho không gian chung.'}
                  </p>
                  {data._count.users === 1 && (
                    <label>
                      Mã mời
                      <input name="invite" required />
                    </label>
                  )}
                  <label>
                    Mật khẩu hiện tại
                    <input
                      type="password"
                      autoComplete="current-password"
                      required
                      name="old"
                    />
                  </label>
                  <button className="primary" disabled={busy}>
                    {data._count.users === 2
                      ? 'Xác nhận hủy liên kết'
                      : 'Tham gia'}
                  </button>
                </form>
              </details>
              {data.archives.map((a) => (
                <a
                  key={a.coupleId}
                  href={'/archive?id=' + a.coupleId}
                  className="link block py-2"
                >
                  Bản lưu ngày {new Date(a.created).toLocaleString('vi-VN')} ›
                </a>
              ))}
            </section>
          ) : (
            <section className="panel mx-auto max-w-3xl" key={kind}>
              <h2>{labels[index]}</h2>
              {index !== 10 && (
                <form onSubmit={submit('add', { kind })}>
                  {index === 1 && (
                    <label>
                      Tên album
                      <input
                        name="category"
                        maxLength={100}
                        placeholder="Ví dụ: Chuyến đi đầu tiên"
                      />
                    </label>
                  )}
                  {index === 7 && (
                    <label>
                      Ảnh nhật ký
                      <input
                        name="image"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                      />
                    </label>
                  )}
                  {[1, 2, 7, 9].includes(index) && (
                    <label>
                      Địa điểm
                      <input name="place" maxLength={100} />
                    </label>
                  )}
                  {index === 8 && (
                    <p>
                      Cả hai chỉ đọc được thư từ 0 giờ Việt Nam vào ngày đã
                      chọn.
                    </p>
                  )}
                  {index === 1 && (
                    <label>
                      Ảnh kỷ niệm (tối đa 10 ảnh, 6 MB mỗi ảnh, tổng 12 MB)
                      <input
                        multiple
                        name="image"
                        required
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                      />
                    </label>
                  )}
                  <label>
                    {
                      [
                        '',
                        'Ghi chú',
                        'Sự kiện đáng nhớ',
                        'Điều muốn làm cùng nhau',
                        'Gửi người ấy',
                        '',
                        '',
                        'Viết nhật ký',
                        'Nội dung thư',
                        'Cuộc hẹn',
                      ][index]
                    }
                    <textarea
                      name="body"
                      required={index !== 1}
                      maxLength={1500}
                    />
                  </label>
                  {index <= 2 || index >= 7 ? (
                    <label>
                      {index === 8
                        ? 'Ngày mở thư'
                        : index === 9
                          ? 'Ngày hẹn'
                          : 'Ngày kỷ niệm'}
                      <input
                        type="date"
                        name="date"
                        min={index === 8 ? iso(Date.now() + day) : undefined}
                        defaultValue={
                          index === 8 ? iso(Date.now() + day) : today
                        }
                        required
                      />
                    </label>
                  ) : (
                    <input type="hidden" name="date" value={today} />
                  )}
                  <button disabled={busy} className="primary">
                    <Plus />
                    {
                      [
                        '',
                        'Lưu ảnh',
                        'Thêm sự kiện',
                        'Thêm điều ước',
                        'Gửi lời nhắn',
                        '',
                        '',
                        'Lưu nhật ký',
                        'Niêm phong thư',
                        'Lưu lịch hẹn',
                      ][index]
                    }
                  </button>
                </form>
              )}
              {index === 1 && (
                <div className="feelings">
                  <button
                    className={fav ? 'selected' : ''}
                    onClick={() => stars(!fav)}
                  >
                    ♥ Yêu thích
                  </button>
                  <button onClick={() => group('')}>Tất cả</button>
                  {Array.from(
                    new Set(photos.map((x) => x.category).filter(Boolean)),
                  ).map((c) => (
                    <button
                      className={category === c ? 'selected' : ''}
                      key={c}
                      onClick={() => group(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
              {index === 10 && (
                <p>
                  Nội dung có thể khôi phục trong vòng 30 ngày kể từ khi xóa.
                </p>
              )}
              {!items.length && (
                <p className="text-center mt-8">Chưa có nội dung nào.</p>
              )}
              <div className={index === 1 ? 'grid grid-cols-2 gap-4' : 'list'}>
                {items.map((x) => (
                  <article key={x.id}>
                    {x.image && (
                      <button className="w-full" onClick={() => view(x.image)}>
                        <img
                          loading="lazy"
                          alt={x.body}
                          src={src(x.image)}
                          className="aspect-square object-cover rounded-xl w-full"
                        />
                      </button>
                    )}
                    <div className="row">
                      {index === 3 && (
                        <input
                          aria-label="Hoàn thành"
                          className="w-auto"
                          type="checkbox"
                          checked={x.done}
                          disabled={busy}
                          onChange={() =>
                            act('toggle', { id: x.id, done: String(!x.done) })
                          }
                        />
                      )}{' '}
                      {index === 2 && <CalendarHeart />}
                      <div className="grow min-w-0">
                        <small>
                          {fmt(x.date)} · {p?.names[Number(x.second)]}{' '}
                          {x.place && (
                            <a
                              className="link"
                              target="_blank"
                              rel="noreferrer"
                              href={
                                'https://www.google.com/maps/search/?api=1&query=' +
                                encodeURIComponent(x.place)
                              }
                              title="Mở địa điểm trên Google Maps"
                            >
                              {' '}
                              · 📍 {x.place}
                            </a>
                          )}{' '}
                          {x.category && ' · ' + x.category}
                        </small>
                        <div
                          className={
                            'whitespace-pre-wrap break-words ' +
                            (x.done ? 'line-through' : '')
                          }
                        >
                          {x.locked ? '🔒 Thư chưa đến ngày mở' : x.body}
                        </div>
                      </div>
                      {index === 10 ? (
                        <button
                          className="link"
                          onClick={() => act('restore', { id: x.id })}
                        >
                          Khôi phục
                        </button>
                      ) : (
                        <>
                          {index === 1 && (
                            <button
                              aria-label="Yêu thích"
                              onClick={() => act('favorite', { id: x.id })}
                            >
                              <Heart
                                size={18}
                                fill={x.favorite ? 'currentColor' : 'none'}
                              />
                            </button>
                          )}
                          {!x.locked && (
                            <button
                              className="link"
                              onClick={() => {
                                const body = prompt('Cập nhật nội dung', x.body)
                                if (body?.trim())
                                  act('editItem', { id: x.id, body })
                              }}
                            >
                              Sửa
                            </button>
                          )}
                          <button
                            aria-label="Xóa"
                            disabled={busy}
                            onClick={() =>
                              confirm('Xóa nội dung này?') &&
                              act('delete', { id: x.id })
                            }
                          >
                            <Trash2 size={17} />
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  )
}
