'use client'
import { Fragment } from 'react'
import { Modal as Sheet, Loading, SectionPicker } from './ui'
const sections = [
  '',
  'Hồ sơ hai đứa',
  'Kết nối người ấy',
  'Giao diện và nhắc hẹn',
  'Dung lượng và bản lưu',
  'Bảo mật và thiết bị',
  'Xóa tài khoản',
]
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
import {
  PinField,
  Preferences,
  Reminders,
  Storage,
  wallpaper,
  type CallRecord,
} from './features'
import { useIdleLock } from './idle'
import {
  ShieldCheck,
  CalendarPlus,
  ImagePlus,
  PenLine,
} from 'lucide-react'
import Chat from './chat'
import { Home, MessagesSquare, UserRound } from 'lucide-react'

import { Counter, type Profile } from './counter'
import { day, fmt, iso, src, imageError, minPasswordLength } from './shared'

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
  space: string
  callsRead?: string
  admin: boolean
  hasPin: boolean
  calls: CallRecord[]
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
const memoryTabs = [1, 2, 3, 4, 7, 8, 9, 10]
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
function ImagePicker({
  name,
  title,
  current,
  multiple = false,
}: {
  name: string
  title: string
  current?: string
  multiple?: boolean
}) {
  const [files, setFiles] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const form = input.current?.form
    const clear = () => setFiles([])
    form?.addEventListener('reset', clear)
    return () => form?.removeEventListener('reset', clear)
  }, [])
  useEffect(() => {
    const urls = files
      .slice(0, 10)
      .filter(
        (f) => f.size <= 6000000 && /^image\/(png|jpeg|webp)$/.test(f.type),
      )
      .map((f) => URL.createObjectURL(f))
    setPreviews(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [files])
  return (
    <label className="picker">
      <input
        type="file"
        ref={input}
        multiple={multiple}
        required={multiple}
        name={name}
        aria-label={title}
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => setFiles(Array.from(e.target.files || []))}
      />
      {previews.length || current ? (
        <span className="previewStrip">
          {(previews.length ? previews : [src(current!)]).map((url) => (
            <img key={url} src={url} alt="" />
          ))}
        </span>
      ) : (
        <Camera size={22} />
      )}
      <span>
        {title}
        <small>
          {files.length
            ? files.length + ' ảnh đã chọn · Chọn lại'
            : multiple
              ? 'Tối đa 10 ảnh · 6 MB mỗi ảnh · Tổng 12 MB'
              : current
                ? 'Thay ảnh'
                : 'Chọn ảnh từ thiết bị'}
        </small>
      </span>
    </label>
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
    submitting = useRef(false),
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
  const [part, section] = useState(0),
    [editor, compose] = useState(''),
    [editing, editItem] = useState<Item>(),
    [term, searchFor] = useState(''),
    [year, setYear] = useState(''),
    [month, setMonth] = useState(''),
    [strength, score] = useState(0)
  const drafts = useRef(new Map<string, FormData>()),
    formRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    searchFor('')
    setMonth('')
    setYear('')
  }, [tab])
  useEffect(() => {
    const form = formRef.current,
      draft = drafts.current.get(editor)
    if (!form || !draft) return
    for (const el of Array.from(form.elements)) {
      if (
        !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
      )
        continue
      const value = draft.get(el.name)
      if (typeof value === 'string' && el.type !== 'hidden') el.value = value
      if (el instanceof HTMLInputElement && el.type === 'file') {
        const dt = new DataTransfer()
        for (const f of draft.getAll(el.name))
          if (f instanceof File && f.size) dt.items.add(f)
        el.files = dt.files
        el.dispatchEvent(new Event('change', { bubbles: true }))
      }
    }
  }, [editor])
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty.current || drafts.current.size) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('beforeunload', leave)
    return () => window.removeEventListener('beforeunload', leave)
  }, [])
  function openPart(n: number) {
    if (n !== 5) saveKey('')
    section(n)
    go(5)
    warn('')
  }
  function createAt(i: number) {
    go(i)
    compose(tabs[i])
    warn('')
  }
  function closeSheet() {
    if (!busy) {
      compose('')
      editItem(undefined)
      warn('')
    }
  }
  useEffect(() => {
    window.scrollTo(0, 0)
    document.querySelector('.workspace')?.scrollTo(0, 0)
  }, [tab, part])
  useEffect(() => {
    if (error)
      document
        .querySelector('.composeSheet [role=alert], .entry [role=alert]')
        ?.scrollIntoView({ block: 'nearest' })
  }, [error])
  const [locked, lock] = useState(false)
  const [wall, choose] = useState('default')
  const [days, remind] = useState(7)
  const pref = 'love-settings-' + data?.email
  useEffect(() => {
    if (!data) return
    choose(localStorage.getItem(pref + '-wall') || 'default')
    remind(Number(localStorage.getItem(pref + '-days') ?? 7))
  }, [pref])
  useEffect(() => {
    function changed(e: StorageEvent) {
      if (e.key === 'love-session') location.reload()
    }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [])
  useIdleLock(!!data?.hasPin && !locked)
  const owner = useRef('')
  function resetPrivate() {
    owner.current = ''
    drafts.current.clear()
    compose('')
    editItem(undefined)
    section(0)
    searchFor('')
    group('')
    stars(false)
    saveKey('')
    view('')
    invite('')
    dirty.current = false
    sessionStorage.removeItem('adminView')
  }
  async function load() {
    const id = ++seq.current
    const r = await fetch('/api', { cache: 'no-store' })
    if (id !== seq.current) return
    if (r.status === 423) {
      compose('')
      editItem(undefined)
      lock(true)
      set(null)
      view('')
      saveKey('')
      invite('')
      dirty.current = false
      return
    }
    lock(false)
    if (r.status === 401) {
      resetPrivate()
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
      if (location.hash === '#admin') {
        history.replaceState(null, '', location.pathname)
        if (next.admin) {
          location.replace('/admin')
          return
        }
        warn('Bạn cần đăng nhập bằng tài khoản quản trị.')
      }
      const identity = next.space + ':' + next.email
      if (owner.current && owner.current !== identity) resetPrivate()
      owner.current = identity
      if (!dirty.current) revision.current = next.revision
      if (next._count.users === 2) invite('')
      if (next.profile && localStorage.offlineDate)
        localStorage.offlineDate = next.profile.start
      warn((old) => (old === 'Không thể đồng bộ.' ? '' : old))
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
    let refreshing = false
    const refresh = async () => {
      if (document.hidden || busy || submitting.current || refreshing) return
      refreshing = true
      try {
        await load()
      } catch {
        warn('Không thể đồng bộ.')
      } finally {
        refreshing = false
      }
    }
    window.addEventListener('online', refresh)
    document.addEventListener('visibilitychange', refresh)
    const id = setInterval(refresh, 30000)
    // While an invitation is visible, check membership without downloading the album.
    const check =
      code &&
      setInterval(async () => {
        if (document.hidden || busy || refreshing || submitting.current) return
        try {
          const res = await fetch('/api?paired=1', { cache: 'no-store' })
          if (res.status === 401 || (res.ok && (await res.json()).paired))
            await refresh()
        } catch {
          // The online listener and regular refresh handle transient failures.
        }
      }, 3000)
    return () => {
      window.removeEventListener('online', refresh)
      document.removeEventListener('visibilitychange', refresh)
      if (check) clearInterval(check)
      clearInterval(id)
    }
  }, [!!data, busy, code])
  async function act(
    op: string,
    fields: Record<string, string> = {},
    form?: HTMLFormElement,
  ) {
    if (submitting.current) return
    submitting.current = true
    wait(true)
    warn('')
    info('')
    try {
      const f = new FormData(form)
      const error = imageError(f)
      if (error) return warn(error)
      f.delete('confirmation')
      if (op === 'register' || op === 'recover') f.delete('repeat')
      if (op === 'profile') f.set('revision', String(revision.current))
      Object.entries({ ...fields, op }).forEach(([k, v]) => f.set(k, v))
      const r = await fetch('/api', {
          method: 'POST',
          headers: { 'X-Love': '1' },
          body: f,
        }),
        j = await r.json()
      if (!r.ok) {
        if (r.status === 423) return await load()
        if (r.status === 401) {
          resetPrivate()
          lock(false)
          set(null)
          invite('')
          dirty.current = false
          localStorage.removeItem('offlineDate')
          offlineMode(false)
        }
        warn(j.error)
        return
      }
      if (
        [
          'lock',
          'unlock',
          'logout',
          'erase',
          'setPin',
          'disablePin',
          'join',
          'unlink',
        ].includes(op)
      )
        localStorage.setItem('love-session', crypto.randomUUID())
      if (op === 'erase') {
        localStorage.removeItem(pref + '-wall')
        localStorage.removeItem(pref + '-days')
      }
      if (op === 'setPin') {
        localStorage.removeItem('offlineDate')
        offlineMode(false)
        form?.reset()
      }
      if (op === 'lock') {
        compose('')
        editItem(undefined)
        await load()
        return
      }
      if (j.notice) info(j.notice)
      if (op === 'join' || op === 'unlink' || op === 'erase') {
        resetPrivate()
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
      if (op === 'add' && form) {
        drafts.current.delete(editor)
        compose('')
        form.reset()
        group('')
        stars(false)
        searchFor('')
        setYear('')
        setMonth('')
      }
      if (op === 'editItem') editItem(undefined)
      if (op === 'profile' && !data?.profile && data?._count.users === 1) {
        openPart(2)
        join(false)
        return
      }
      if (op === 'logout' || op === 'profile' || op === 'join') {
        section(0)
        go(0)
        join(false)
      }
    } catch {
      warn('Kết nối bị gián đoạn. Hãy tải lại để kiểm tra.')
    } finally {
      submitting.current = false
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
  const allItems =
    index === 10
      ? data?.items.filter((x) => x.deleted) || []
      : live.filter(
          (x) =>
            x.kind === kind &&
            (index !== 1 ||
              ((!category || x.category === category) && (!fav || x.favorite))),
        )
  const filtered = Boolean(term || year || month || (index === 1 && (category || fav)))
  function selectMemory(i: number) {
    go(i)
    warn('')
  }
  function clearFilters() {
    searchFor('')
    setMonth('')
    setYear('')
    if (index === 1) {
      group('')
      stars(false)
    }
  }
  const items = allItems.filter(
    (x) =>
      (!year || x.date.startsWith(year)) &&
      (!month || x.date.slice(5, 7) === month) &&
      [x.body, x.place, x.category, x.date]
        .join(' ')
        .toLocaleLowerCase('vi')
        .includes(term.trim().toLocaleLowerCase('vi')),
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
  if (index === 1)
    items.sort((a, b) => a.category.localeCompare(b.category, 'vi'))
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
      if (!(e.target instanceof Element && e.target.closest('.viewer'))) return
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
          {data?.admin && (
            <a
              className="circle"
              aria-label="Quản trị hệ thống"
              title="Quản trị hệ thống"
              href="/admin"
            >
              <ShieldCheck size={19} />
            </a>
          )}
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
          {data?.hasPin && (
            <button
              className="circle"
              aria-label="Khóa ngay"
              onClick={() => act('lock')}
            >
              <LockKeyhole />
            </button>
          )}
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
      {locked ? (
        <section className="panel mx-auto max-w-md">
          <h2>Ứng dụng đã khóa</h2>
          <form onSubmit={submit('unlock')}>
            <PinField />
            <button className="primary" disabled={busy}>
              Mở khóa
            </button>
          </form>
          {message}
          <button className="link mt-4" onClick={() => act('logout')}>
            Quên PIN? Đăng xuất
          </button>
        </section>
      ) : data === undefined ? (
        <div className="text-center p-10">
          {message || <Loading label="Đang mở…" />}
        </div>
      ) : !data ? (
        <section className="gate">
          <div className="art">
            <img
              className="heroPhoto"
              src="/shore.jpg"
              alt=""
              fetchPriority="high"
            />
            <div className="relative">
              <h1>
                Từng ngày
                <br />
                <i>bên nhau.</i>
              </h1>
            </div>
          </div>
          <div className="entry">
            <form
              key={String(register) + recover}
              onSubmit={submit(
                recover ? 'recover' : register ? 'register' : 'login',
              )}
            >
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
                    ? 'Bạn có thể mời người ấy sau khi tạo tài khoản.'
                    : 'Đăng nhập để xem kỷ niệm và tin nhắn.'}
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
                    onInput={(e) => {
                      const v = e.currentTarget.value,
                        repeat = e.currentTarget.form?.elements.namedItem(
                          'repeat',
                        ) as HTMLInputElement | null
                      score(
                        v.length < 6
                          ? 0
                          : 1 +
                              Number(v.length >= 10) +
                              Number(/\d/.test(v) && /[^\w]/.test(v)),
                      )
                      repeat?.setCustomValidity(
                        repeat.value === v ? '' : 'Mật khẩu nhập lại chưa khớp',
                      )
                    }}
                    autoComplete={
                      register || recover ? 'new-password' : 'current-password'
                    }
                    placeholder={'Ít nhất ' + minPasswordLength + ' ký tự'}
                    minLength={minPasswordLength}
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
              {(register || recover) && (
                <>
                  <small>
                    Độ mạnh ·{' '}
                    {['Chưa đủ 6 ký tự', 'Yếu', 'Vừa', 'Mạnh'][strength]}
                  </small>
                  <label>
                    Nhập lại mật khẩu
                    <input
                      type={show ? 'text' : 'password'}
                      name="repeat"
                      required
                      autoComplete="new-password"
                      onInput={(e) => {
                        const input = e.currentTarget
                        input.setCustomValidity(
                          input.value ===
                            (
                              input.form!.elements.namedItem(
                                'password',
                              ) as HTMLInputElement
                            ).value
                            ? ''
                            : 'Mật khẩu nhập lại chưa khớp',
                        )
                      }}
                    />
                  </label>
                </>
              )}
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
                {busy
                  ? 'Đang xử lý…'
                  : recover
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
            <nav aria-label="Điều hướng chính" className="mainnav">
              {[Home, MessagesSquare, CalendarHeart, UserRound].map(
                (Icon, i) => {
                  const target = [0, 6, 1, 5][i]
                  return (
                    <button
                      key={i}
                      aria-description={
                        i === 1 && unread > 0
                          ? unread + ' tin chưa đọc'
                          : undefined
                      }
                      aria-current={
                        tab === target ||
                        (i === 2 && ((tab >= 1 && tab <= 4) || tab >= 7))
                          ? 'page'
                          : undefined
                      }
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
                        if (target === 5) section(0)
                        saveKey('')
                        go(target)
                        warn('')
                      }}
                    >
                      <Icon />
                      {['Trang chủ', 'Tin nhắn', 'Kỷ niệm', 'Tài khoản'][i]}
                      {i === 1 && unread > 0 && (
                        <b aria-hidden="true">{unread > 99 ? '99+' : unread}</b>
                      )}
                    </button>
                  )
                },
              )}
            </nav>
          )}
          {error && !editor && !editing && (
            <button
              className="toast error"
              role="alert"
              onClick={() => warn('')}
            >
              {error} ×
            </button>
          )}
          {notice && (
            <button className="toast" role="status" onClick={() => info('')}>
              {notice} ×
            </button>
          )}
          <div className="workspace">
            {p && memoryTabs.includes(index) && (
              <nav aria-label="Mục kỷ niệm" className="subnav">
                <SectionPicker
                  label="Chọn mục kỷ niệm"
                  value={index}
                  labels={labels}
                  indices={memoryTabs}
                  onSelect={selectMemory}
                />
                {memoryTabs.map((i) => {
                  const Icon = icons[i]
                  return (
                    <button
                      key={i}
                      aria-current={tab === i ? 'page' : undefined}
                      className={tab === i ? 'selected' : ''}
                      onClick={() => selectMemory(i)}
                    >
                      <Icon />
                      {labels[i]}
                    </button>
                  )
                })}
              </nav>
            )}
            {p && data._count.users === 2 && (
              <Chat
                seen={data.callsRead}
                readCalls={() => act('callsRead')}
                calls={data.calls}
                wallpaper={wallpaper(
                  wall,
                  photos.map((x) => x.image),
                )}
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
            {picture && (
              <Sheet
                className="lightbox viewer"
                title="Ảnh kỷ niệm"
                close={() => view('')}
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
                  <div className="caption">{gallery[pos]?.body}</div>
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
              </Sheet>
            )}
            {index === 6 ? (
              data._count.users === 1 ? (
                <section className="panel mx-auto max-w-xl text-center">
                  <h2>Phòng chat của hai đứa</h2>
                  <p>
                    Mời người ấy tạo tài khoản bằng mã riêng để bắt đầu trò
                    chuyện.
                  </p>
                  <button className="primary" onClick={() => openPart(2)}>
                    Mở tài khoản để tạo mã mời
                  </button>
                </section>
              ) : null
            ) : index === 0 && p ? (
              <div className="dashboard">
                <div className="flowBar">
                  <span className="hello">
                    Chào {p.nicks[+data.second] || p.names[+data.second]}
                  </span>
                  <button
                    className="link"
                    onClick={() => {
                      if (!photos.length) return createAt(1)
                      openPart(1)
                      requestAnimationFrame(() =>
                        document
                          .querySelector('.covers')
                          ?.scrollIntoView({ block: 'center' }),
                      )
                    }}
                  >
                    Đổi ảnh bìa
                  </button>
                </div>
                {data._count.users === 1 && (
                  <button className="strip" onClick={() => openPart(2)}>
                    Mời người ấy hoặc nhập mã kết nối →
                  </button>
                )}
                <Counter
                  online={online}
                  second={data.second}
                  moods={[false, true].map(
                    (s) =>
                      live.find(
                        (x) =>
                          x.kind === 'mood' &&
                          x.second === s &&
                          x.date === today,
                      )?.body || '',
                  )}
                  p={{
                    ...p,
                    cover: photos.some((x) => x.image === p.cover)
                      ? p.cover
                      : '',
                  }}
                />
                <div className="homeFeed">
                  <div className="shortcuts" role="group" aria-label="Thêm kỷ niệm">
                    <button onClick={() => createAt(1)}>
                      <ImagePlus />
                      Thêm ảnh
                    </button>
                    <button onClick={() => createAt(7)}>
                      <PenLine />
                      Viết nhật ký
                    </button>
                    <button onClick={() => createAt(9)}>
                      <CalendarPlus />
                      Tạo lịch hẹn
                    </button>
                  </div>
                  <Reminders
                    profile={p}
                    today={today}
                    items={live}
                    days={days}
                    open={(n) => (n === 5 ? openPart(1) : go(n))}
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
                        <button
                          key={x.id}
                          aria-label={'Xem ảnh ' + (x.body || fmt(x.date))}
                          onClick={() => view(x.image)}
                        >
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
                      <button className="link" onClick={() => createAt(1)}>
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
                          (x.kind === 'letter' ||
                            (x.kind === 'plan' &&
                              Date.parse(x.date) - Date.parse(today) >
                                days * day)) &&
                          x.date >= today,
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
              </div>
            ) : index === 5 ? (
              <section className="panel mx-auto max-w-2xl accountPanel">
                {p && part === 0 && (
                  <>
                    <h2>Tài khoản</h2>
                    <p>{data.email}</p>
                    {data.admin && (
                      <a className="adminEntry" href="/admin">
                        <ShieldCheck size={18} />
                        Quản trị hệ thống →
                      </a>
                    )}
                    {sections.map(
                      (name, i) =>
                        i > 0 &&
                        !(data.admin && i === 6) && (
                          <button
                            key={i}
                            className="menuRow"
                            aria-label={name}
                            onClick={() => openPart(i)}
                          >
                            {name}
                            <span>›</span>
                          </button>
                        ),
                    )}
                  </>
                )}
                {p && part > 0 && (
                  <div className="flowBar">
                    <button className="link" onClick={() => openPart(0)}>
                      ‹ Tài khoản
                    </button>
                    {part !== 1 && <h2>{sections[part]}</h2>}
                  </div>
                )}
                {!p && (
                  <small>
                    Bước 1 · Tạo hồ sơ{' '}
                    {data._count.users === 1 ? '→ Kết nối hoặc để sau' : ''}
                  </small>
                )}
                <div hidden={!!p && part !== 1}>
                  <h2>{p ? 'Hồ sơ hai đứa' : 'Chuyện mình bắt đầu'}</h2>
                  <p>
                    {data.email} · Bạn là người thứ{' '}
                    {data.second ? 'hai' : 'nhất'}
                  </p>
                  <form
                    key={data.email + revision.current}
                    onChange={() => (dirty.current = true)}
                    onSubmit={submit('profile')}
                  >
                    <div className="grid sm:grid-cols-2 gap-5">
                      {['a', 'b'].map((k, i) => (
                        <div key={k}>
                          <ImagePicker
                            name={'p' + k}
                            title={
                              i === Number(data.second)
                                ? 'Ảnh của bạn'
                                : 'Ảnh người ấy'
                            }
                            current={p?.photos[i]}
                          />
                          <label>
                            {i === Number(data.second)
                              ? 'Tên của bạn'
                              : 'Tên người ấy'}
                            <input
                              name={k}
                              defaultValue={p?.names[i]}
                              required
                              maxLength={50}
                            />
                          </label>
                          <label>
                            Ngày sinh
                            <input
                              type="date"
                              name={'b' + k}
                              min="1900-01-01"
                              max={today}
                              defaultValue={p?.birthdays?.[i]}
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
                </div>
                <div hidden={!p || part !== 3}>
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
                        aria-pressed={(color || '#a32b50') === c && !dark}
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
                      disabled={!p || data.hasPin}
                      onChange={(e) => {
                        offlineMode(e.target.checked)
                        if (e.target.checked) localStorage.offlineDate = p.start
                        else localStorage.removeItem('offlineDate')
                      }}
                    />{' '}
                    Lưu ngày bắt đầu trên thiết bị để đếm khi ngoại tuyến
                  </label>
                  <Preferences
                    photos={photos.map((x) => x.image)}
                    value={wall}
                    days={days}
                    choose={(value) => {
                      choose(value)
                      localStorage.setItem(pref + '-wall', value)
                    }}
                    remind={(n) => {
                      remind(n)
                      localStorage.setItem(pref + '-days', String(n))
                    }}
                  />
                </div>
                <div hidden={!p || part !== 4}>
                  <Storage
                    busy={busy}
                    revision={data.items}
                    clear={() => act('emptyTrash')}
                  />
                  {!data.archives.length && <p>Chưa có bản lưu.</p>}
                  {data.archives.map((a) => (
                    <a
                      key={a.coupleId}
                      href={'/archive?id=' + a.coupleId}
                      className="link block py-2"
                    >
                      Bản lưu ngày {new Date(a.created).toLocaleString('vi-VN')}{' '}
                      ›
                    </a>
                  ))}
                </div>
                <div
                  hidden={!p || part !== 5}
                  key={part === 5 ? 'security' : 'hidden'}
                >
                  <details open className="my-5">
                    <summary>
                      Khóa bằng PIN · {data.hasPin ? 'Đang bật' : 'Đang tắt'}
                    </summary>
                    <p>
                      Áp dụng cho phiên này. Khóa ngay bằng biểu tượng ổ khóa
                      hoặc tự khóa sau 5 phút không thao tác khi có mạng, trừ
                      lúc gọi. Bật PIN sẽ tắt bộ đếm ngoại tuyến.
                    </p>
                    <form
                      key={String(data.hasPin)}
                      onSubmit={submit(data.hasPin ? 'disablePin' : 'setPin')}
                    >
                      <PinField />
                      {!data.hasPin && <PinField repeat />}
                      <button className="primary" disabled={busy}>
                        {data.hasPin ? 'Tắt PIN' : 'Bật PIN'}
                      </button>
                    </form>
                  </details>
                  <details>
                    <summary>
                      Bảo mật và thiết bị ({data.devices.length})
                    </summary>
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
                        <input
                          placeholder="Mã xác minh"
                          name="proof"
                          required
                        />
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
                        <textarea
                          className="copyCode"
                          rows={3}
                          aria-label="Mã khôi phục"
                          readOnly
                          value={recovery}
                          onFocus={(e) => e.target.select()}
                        />
                      )}
                    </form>
                    <form
                      onSubmit={submit('password')}
                      onInput={(e) => {
                        const fields = e.currentTarget.elements
                        const confirmation = fields.namedItem(
                          'confirmation',
                        ) as HTMLInputElement
                        confirmation.setCustomValidity(
                          confirmation.value ===
                            (fields.namedItem('next') as HTMLInputElement).value
                            ? ''
                            : 'Mật khẩu nhập lại chưa khớp',
                        )
                      }}
                    >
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
                          minLength={minPasswordLength}
                          maxLength={128}
                          name="next"
                          autoComplete="new-password"
                          required
                        />
                      </label>
                      <label>
                        Nhập lại mật khẩu mới
                        <input
                          type="password"
                          name="confirmation"
                          required
                          autoComplete="new-password"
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
                </div>
                <div hidden={!p || part !== 2}>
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
                            Gửi riêng mã này để người ấy điền khi đăng ký. Mã
                            dùng một lần trong 24 giờ. Tạo mã mới sẽ hủy mã
                            trước.
                          </p>
                          <textarea
                            className="copyCode"
                            aria-label="Mã mời"
                            rows={3}
                            readOnly
                            onFocus={(e) => e.target.select()}
                            value={code}
                          />
                          <div className="flowBar">
                            <button
                              className="link"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(code)
                                  info('Đã sao chép mã')
                                } catch {
                                  warn('Hãy chọn mã và sao chép thủ công.')
                                }
                              }}
                            >
                              Sao chép mã
                            </button>
                            {typeof navigator !== 'undefined' &&
                              !!navigator.share && (
                                <button
                                  className="link"
                                  onClick={() =>
                                    navigator
                                      .share({
                                        text:
                                          'Mã kết nối của hai đứa: ' +
                                          code +
                                          ' · ' +
                                          location.origin,
                                      })
                                      .catch(() => {})
                                  }
                                >
                                  Chia sẻ
                                </button>
                              )}
                          </div>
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
                  {data._count.users === 1 && (
                    <button className="link mt-5" onClick={() => go(0)}>
                      Để sau · Về trang chủ
                    </button>
                  )}
                </div>
                <div hidden={!p || part !== 6}>
                  {!data.admin && (
                    <details className="my-5">
                      <summary>Xóa tài khoản vĩnh viễn</summary>
                      <p>
                        Bạn sẽ mất tài khoản và quyền xem các bản lưu. Dữ liệu
                        chỉ mình bạn có quyền xem sẽ bị xóa. Người còn lại được
                        giữ bản lưu chung ở chế độ chỉ đọc và sẽ phải đăng nhập
                        lại. Các bản sao lưu hệ thống có thời hạn riêng.
                      </p>
                      <a className="link" href="/api?zip=1" download>
                        Tải ZIP trước khi xóa
                      </a>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          if (
                            confirm(
                              'Xóa vĩnh viễn tài khoản ' +
                                data.email +
                                '? Không thể hoàn tác.',
                            )
                          )
                            act('erase', {}, e.currentTarget)
                        }}
                      >
                        <label>
                          Nhập lại email xác nhận
                          <input type="email" name="confirm" required />
                        </label>
                        <label>
                          Mật khẩu hiện tại
                          <input
                            type="password"
                            name="old"
                            autoComplete="current-password"
                            required
                          />
                        </label>
                        <button className="primary" disabled={busy}>
                          Xóa vĩnh viễn tài khoản của tôi
                        </button>
                      </form>
                    </details>
                  )}
                </div>
              </section>
            ) : (
              <section
                className="panel mx-auto max-w-3xl memoryPanel"
                key={kind}
              >
                <div className="flowBar">
                  <h2>{labels[index]}</h2>
                  {index !== 10 && (
                    <button className="primary" onClick={() => createAt(index)}>
                      {drafts.current.has(kind)
                        ? 'Tiếp tục bản nháp'
                        : '+ Tạo mới'}
                    </button>
                  )}
                </div>
                <div className="flowFilters">
                  <input
                    type="search"
                    aria-label="Tìm nội dung"
                    placeholder="Tìm nội dung, địa điểm…"
                    value={term}
                    onChange={(e) => searchFor(e.target.value)}
                  />
                  <select
                    aria-label="Năm"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                  >
                    <option value="">Mọi năm</option>
                    {Array.from(
                      new Set(allItems.map((x) => x.date.slice(0, 4))),
                    )
                      .sort()
                      .reverse()
                      .map((y) => (
                        <option key={y}>{y}</option>
                      ))}
                  </select>
                  <select
                    aria-label="Tháng"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                  >
                    <option value="">Mọi tháng</option>
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i} value={String(i + 1).padStart(2, '0')}>
                        Tháng {i + 1}
                      </option>
                    ))}
                  </select>
                </div>
                {editing && (
                  <Sheet title="Sửa nội dung" close={closeSheet}>
                    <form onSubmit={submit('editItem', { id: editing.id })}>
                      <label>
                        Nội dung
                        <textarea
                          name="body"
                          required
                          maxLength={1500}
                          defaultValue={editing.body}
                        />
                      </label>
                      {message}
                      <button className="primary" disabled={busy}>
                        Lưu thay đổi
                      </button>
                    </form>
                  </Sheet>
                )}
                {editor === kind && index !== 10 && (
                  <Sheet title={labels[index]} close={closeSheet}>
                    <form
                      ref={formRef}
                      onChange={(e) =>
                        drafts.current.set(kind, new FormData(e.currentTarget))
                      }
                      onSubmit={submit('add', { kind })}
                    >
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
                        <ImagePicker name="image" title="Ảnh nhật ký" />
                      )}
                      {[1, 2, 7, 9].includes(index) && (
                        <label>
                          Địa điểm
                          <input
                            name="place"
                            placeholder="Tên địa điểm"
                            maxLength={100}
                          />
                        </label>
                      )}
                      {index === 8 && (
                        <p>
                          Cả hai chỉ đọc được thư từ 0 giờ Việt Nam vào ngày đã
                          chọn.
                        </p>
                      )}
                      {index === 1 && (
                        <ImagePicker
                          name="image"
                          multiple
                          title="Ảnh kỷ niệm"
                        />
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
                          placeholder={
                            index === 7
                              ? 'Hôm nay hai đứa có gì đáng nhớ?'
                              : index === 8
                                ? 'Gửi người mình thương…'
                                : 'Viết ở đây…'
                          }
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
                            min={
                              index === 8 ? iso(Date.now() + day) : undefined
                            }
                            defaultValue={
                              index === 8 ? iso(Date.now() + day) : today
                            }
                            required
                          />
                        </label>
                      ) : (
                        <input type="hidden" name="date" value={today} />
                      )}
                      {message}
                      <small>
                        Bản nháp được giữ khi chuyển mục, đến khi tải lại trang
                        hoặc đăng xuất.
                      </small>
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
                    <button
                      className="link"
                      disabled={busy}
                      onClick={() => {
                        if (confirm('Bỏ bản nháp này?')) {
                          drafts.current.delete(kind)
                          closeSheet()
                        }
                      }}
                    >
                      Bỏ bản nháp
                    </button>
                  </Sheet>
                )}
                {index === 1 && (
                  <div className="feelings">
                    <button
                      aria-pressed={fav}
                      className={fav ? 'selected' : ''}
                      onClick={() => stars(!fav)}
                    >
                      Yêu thích
                    </button>
                    <button
                      className={!category && !fav ? 'selected' : ''}
                      aria-pressed={!category && !fav}
                      onClick={() => { group(''); stars(false) }}
                    >Tất cả</button>
                    {Array.from(
                      new Set(photos.map((x) => x.category).filter(Boolean)),
                    ).map((c) => (
                      <button
                        aria-pressed={category === c}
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
                  <div className="collectionEmpty" role="status">
                    <p>{filtered ? 'Không tìm thấy nội dung phù hợp.' : ({
                      1: 'Ảnh đầu tiên của hai bạn sẽ xuất hiện ở đây.',
                      2: 'Thêm một cột mốc để bắt đầu dòng thời gian.',
                      3: 'Hai bạn muốn cùng nhau làm gì?',
                      4: 'Để lại một lời nhắn cho người ấy.',
                      7: 'Viết lại một khoảnh khắc trong ngày.',
                      8: 'Viết thư và chọn ngày người ấy được mở.',
                      9: 'Hai bạn chưa có lịch hẹn.',
                      10: 'Thùng rác đang trống.',
                    } as Record<number, string>)[index]}</p>
                    {filtered && <button className="link" onClick={clearFilters}>Xóa bộ lọc</button>}
                  </div>
                )}
                <div
                  className={index === 1 ? 'grid grid-cols-2 gap-4' : 'list'}
                >
                  {items.map((x, i) => (
                    <Fragment key={x.id}>
                      {index === 1 &&
                        (i === 0 || items[i - 1].category !== x.category) && (
                          <h3 className="col-span-2">
                            {x.category || 'Ảnh chưa phân album'}
                          </h3>
                        )}
                      <article key={x.id}>
                        {x.image && (
                          <button
                            className="w-full"
                            aria-label={'Xem ảnh ' + (x.body || fmt(x.date))}
                            onClick={() => view(x.image)}
                          >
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
                                act('toggle', {
                                  id: x.id,
                                  done: String(!x.done),
                                })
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
                                  aria-pressed={x.favorite}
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
                                    warn('')
                                    editItem(x)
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
                    </Fragment>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </main>
  )
}
