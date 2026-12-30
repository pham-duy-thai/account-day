'use client'
import { useEffect, useState, useRef } from 'react'
import {
  Database,
  LayoutDashboard,
  UserRoundCog,
  UserRoundX,
  ArrowLeft,
  Heart,
  HeartHandshake,
  HardDrive,
  Users,
  ShieldCheck,
  Monitor,
  RotateCw,
  Search,
  X,
  BarChart3,
  ScrollText,
  Activity,
  Settings,
} from 'lucide-react'
import { Loading, SectionPicker } from '../ui'
import { useIdleLock } from '../idle'
import {
  Reports,
  Spaces,
  SystemView,
  stamp,
  size,
  type Extras,
  type Room,
} from './panels'
import './admin.css'

type Account = {
  id: string
  email: string
  admin: boolean
  suspended: boolean
  verified: boolean
  coupleId: string
  partner?: string
  sessions: number
  bytes: number
  online: boolean
  registeredAt: string
  lastLogin: string
  reason: string
  suspendedUntil: string
}
type Dashboard = Extras & {
  self: string
  email: string
  hasPin: boolean
  page: number
  pageSize: number
  total: number
  stats: {
    accounts: number
    blocked: number
    paired: number
    single: number
    archived: number
    sessions: number
    photos: number
    chat: number
    online: number
  }
  users: Account[]
}
const sections = [
  'Tổng quan',
  'Tài khoản',
  'Quản trị viên',
  'Tạm khóa',
  'Dung lượng',
  'Cặp đôi',
  'Báo cáo',
  'Nhật ký',
  'Hệ thống',
  'Cấu hình',
]
const views = [
  'overview',
  'accounts',
  'admins',
  'blocked',
  'storage',
  'rooms',
  'reports',
  'events',
  'system',
  'settings',
]
const actions = {
  grant: 'Cấp quyền quản trị',
  demote: 'Thu hồi quyền quản trị',
  suspend: 'Tạm khóa tài khoản',
  resume: 'Mở khóa tài khoản',
  revoke: 'Đăng xuất mọi thiết bị',
  quota: 'Đặt hạn mức',
  settings: 'Lưu cấu hình',
  adminMail: 'Gửi mã đặt lại mật khẩu',
  excel: 'Xuất Excel',
}
const defaults = {
  section: 0,
  days: '7',
  page: 1,
  q: '',
  filter: 'all',
  sort: 'email',
}

export default function Admin() {
  const [data, set] = useState<Dashboard>(),
    [view, update] = useState(defaults)
  const { section, days, page, q, filter, sort } = view
  const [ready, start] = useState(false),
    [refresh, reload] = useState(0),
    [loading, wait] = useState(true)
  const [error, warn] = useState(''),
    [message, notify] = useState(''),
    [problem, report] = useState('')
  const [user, choose] = useState<Account>(),
    [room, pick] = useState<Room>()
  const [action, change] = useState<keyof typeof actions>(),
    [saving, save] = useState(false)
  const modal = useRef<HTMLDialogElement>(null)
  const roomTab = section === 4 || section === 5
  const params = new URLSearchParams({
    admin: '1',
    section: views[section],
    q,
    filter,
    page: String(page),
    days,
    sort,
  })
  const refreshNow = () => reload((n) => n + 1)
  const patch = (v: Partial<typeof defaults>) =>
    update((old) => ({ ...old, page: 1, ...v }))
  useIdleLock(!!data?.hasPin)
  useEffect(() => {
    try {
      const state = JSON.parse(sessionStorage.adminView || '{}')
      if (views[state.section]) update({ ...defaults, ...state })
    } catch {}
    start(true)
    const changed = (e: StorageEvent) => {
      if (e.key === 'love-session') location.replace('/')
    }
    const focus = () => {
      if (!document.hidden) refreshNow()
    }
    window.addEventListener('storage', changed)
    document.addEventListener('visibilitychange', focus)
    const timer = setInterval(focus, 30000)
    return () => {
      clearInterval(timer)
      window.removeEventListener('storage', changed)
      document.removeEventListener('visibilitychange', focus)
    }
  }, [])
  useEffect(() => {
    if (!ready) return
    sessionStorage.adminView = JSON.stringify(view)
    const abort = new AbortController()
    wait(true)
    const timer = setTimeout(
      async () => {
        try {
          const r = await fetch('/api?' + params, {
            cache: 'no-store',
            signal: abort.signal,
          })
          const value = await r.json()
          if (abort.signal.aborted) return
          if (!r.ok) {
            modal.current?.close()
            set(undefined)
            warn(value.error)
            return
          }
          if (page > 1 && (page - 1) * value.pageSize >= value.total)
            patch({ page: 1 })
          set(value)
          warn('')
        } catch {
          if (!abort.signal.aborted) warn('Không tải được dữ liệu quản trị.')
        } finally {
          if (!abort.signal.aborted) wait(false)
        }
      },
      q ? 230 : 0,
    )
    return () => {
      clearTimeout(timer)
      abort.abort()
    }
  }, [view, ready, refresh])
  useEffect(() => {
    if (!modal.current?.open) return
    modal.current.scrollTop = 0
    if (action)
      modal.current
        .querySelector<HTMLElement>('form input,form button')
        ?.focus({ preventScroll: true })
  }, [action])
  useEffect(() => {
    if (problem)
      modal.current
        ?.querySelector('[role=alert]')
        ?.scrollIntoView({ block: 'nearest' })
  }, [problem])
  function open(u?: Account, r?: Room) {
    report('')
    notify('')
    choose(u)
    pick(r)
    change(u ? undefined : r ? 'quota' : 'settings')
    modal.current.showModal()
  }
  async function apply(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (saving || !action) return
    const body = new FormData(e.currentTarget)
    body.set('target', user?.id || room?.id || 'settings')
    body.set('action', action)
    body.set('op', action === 'adminMail' ? 'adminMail' : 'admin')
    if (action === 'adminMail') body.set('email', user.email)
    save(true)
    try {
      const r = await fetch('/api', {
        method: 'POST',
        headers: { 'X-Love': '1' },
        body,
      })
      const result = await r.json()
      if (!r.ok) {
        report(result.error)
        if ([401, 403, 423].includes(r.status)) refreshNow()
        return
      }
      modal.current.close()
      notify(
        action === 'adminMail'
          ? 'Mã đã được gửi tới email thành viên.'
          : 'Đã cập nhật ' + (user?.email || room?.id || 'cấu hình'),
      )
      refreshNow()
    } catch {
      report('Mất kết nối. Hãy kiểm tra lại danh sách.')
    } finally {
      save(false)
    }
  }
  if (!data)
    return (
      <div className="adminShell adminGate">
        <section className="adminList">
          <ShieldCheck />
          <h1>Quản trị hệ thống</h1>
          {loading ? (
            <Loading label="Đang kiểm tra quyền truy cập…" />
          ) : (
            <>
              <p role="alert">{error}</p>
              <a href="/#admin">Về ứng dụng để đăng nhập hoặc mở khóa →</a>
            </>
          )}
        </section>
      </div>
    )
  const { stats } = data
  const total = stats.photos + stats.chat
  function navigate(i: number) {
    update({
      ...defaults,
      days,
      section: i,
      sort: i === 4 ? 'bytes' : i === 5 ? 'created' : 'email',
      filter: i === 2 ? 'admin' : i === 3 ? 'blocked' : 'all',
    })
    notify('')
    window.scrollTo(0, 0)
  }
  return (
    <div className="adminShell">
      <aside className="adminRail">
        <a className="railLogo" href="/">
          <Heart fill="currentColor" /> Ngày Mình Yêu
        </a>
        <SectionPicker
          label="Chuyên mục quản trị"
          value={section}
          labels={sections}
          onSelect={navigate}
        />
        <nav aria-label="Quản trị" className="railLinks">
          {[
            LayoutDashboard,
            Users,
            UserRoundCog,
            UserRoundX,
            HardDrive,
            HeartHandshake,
            BarChart3,
            ScrollText,
            Activity,
            Settings,
          ].map((Icon, i) => (
            <button
              key={i}
              aria-current={section === i ? 'page' : undefined}
              onClick={() => navigate(i)}
            >
              <Icon size={18} />
              <span>{sections[i]}</span>
            </button>
          ))}
        </nav>
        <div className="railBottom">
          <div>
            <i>{data.email[0].toUpperCase()}</i>
            <span>
              Quản trị viên<small title={data.email}>{data.email}</small>
            </span>
          </div>
          <a href="/">
            <ArrowLeft size={16} /> Về ứng dụng
          </a>
        </div>
      </aside>
      <div className="adminBody" aria-busy={loading}>
        <div className="adminHead">
          <div>
            <span className="eyebrow">
              <ShieldCheck size={16} /> QUẢN TRỊ HỆ THỐNG
            </span>
            <h1>{sections[section]}</h1>
          </div>
          <button disabled={loading} onClick={refreshNow}>
            <RotateCw size={16} /> Làm mới
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {message && (
          <p className="adminFlash" role="status">
            {message}
          </p>
        )}
        {section === 0 && (
          <section className="adminGrid" aria-label="Chỉ số hoạt động">
            <article>
              <Users />
              Tài khoản<strong>{stats.accounts}</strong>
              <span>{stats.blocked} tạm khóa</span>
            </article>
            <article>
              <HeartHandshake />
              Cặp đôi<strong>{stats.paired}</strong>
              <span>
                {stats.single} chưa ghép · {stats.archived} bản lưu
              </span>
            </article>
            <article>
              <Monitor />
              Phiên đăng nhập<strong>{stats.sessions}</strong>
              <span>{stats.online} người hoạt động trong 75 giây qua</span>
            </article>
            <article>
              <HardDrive />
              Dung lượng tệp<strong>{size(total)}</strong>
              <span>
                Ảnh {size(stats.photos)} · Chat {size(stats.chat)}
              </span>
            </article>
          </section>
        )}
        {(section === 0 || section === 4) && (
          <div className="insights">
            <section>
              <h2>
                <HeartHandshake size={19} />
                Không gian cặp đôi
              </h2>
              <div className="roomBar">
                {[stats.paired, stats.single, stats.archived].map((n, i) => (
                  <span key={i} style={{ flex: n }} />
                ))}
              </div>
              <div className="legend">
                {['Đã ghép đôi', 'Chưa ghép', 'Bản lưu'].map((label, i) => (
                  <span key={i}>
                    {label}
                    <b>{[stats.paired, stats.single, stats.archived][i]}</b>
                  </span>
                ))}
              </div>
            </section>
            <section className="disk">
              <div
                className="usageRing"
                style={{
                  background: total
                    ? 'conic-gradient(#b54168 ' +
                      (100 * stats.photos) / total +
                      '%, #7868c0 0)'
                    : '#eeeaf0',
                }}
              >
                <div>
                  <Database size={20} />
                </div>
              </div>
              <div>
                <h2>Dung lượng tệp</h2>
                <div className="legend">
                  <span>
                    Ảnh hồ sơ và kỷ niệm<b>{size(stats.photos)}</b>
                  </span>
                  <span>
                    Tệp trò chuyện<b>{size(stats.chat)}</b>
                  </span>
                </div>
              </div>
            </section>
          </div>
        )}
        {(section === 6 || section === 0) && (
          <Reports
            data={data}
            days={days}
            setDays={(days) => patch({ days })}
          />
        )}
        {section === 8 && data.system && <SystemView system={data.system} />}
        {section === 7 && (
          <section className="adminList">
            <p>100 thao tác quản trị gần nhất</p>
            {data.events.map((e) => (
              <div key={e.id} className="logLine">
                <b>{actions[e.action] || e.action}</b>
                <small>
                  {stamp(e.at)} · {e.actor}
                </small>
                <span>
                  {e.target} {e.note}
                </span>
              </div>
            ))}
            {!data.events.length && <p>Chưa có thao tác nào.</p>}
          </section>
        )}
        {section === 9 && (
          <section className="adminList config">
            <h2>Đăng ký và lưu trữ</h2>
            <p>
              Đăng ký mới · {data.config.registration ? 'Đang mở' : 'Đã đóng'}
            </p>
            <p>
              Không gian mới ·{' '}
              {data.config.defaultMB
                ? size(data.config.defaultMB * 1e6)
                : 'Không giới hạn'}
            </p>
            <p>Email · {data.mail ? 'Đã cấu hình' : 'Chưa cấu hình'}</p>
            <button onClick={() => open()}>Chỉnh cấu hình</button>
          </section>
        )}
        {section <= 5 && (
          <section className="adminList">
            <div className="adminTools">
              <h2>
                {roomTab ? 'Không gian' : 'Tài khoản'} <b>{data.total}</b>
              </h2>
              <label>
                <Search size={17} />
                <input
                  aria-label="Tìm tài khoản"
                  value={q}
                  placeholder="Email hoặc mã không gian"
                  onChange={(e) => patch({ q: e.target.value })}
                />
              </label>
              <select
                aria-label="Lọc tài khoản"
                value={filter}
                onChange={(e) =>
                  patch({
                    filter: e.target.value,
                    section: section === 2 || section === 3 ? 1 : section,
                  })
                }
              >
                <option value="all">Tất cả</option>
                {roomTab ? (
                  <>
                    <option value="paired">Đã ghép</option>
                    <option value="single">Chưa ghép</option>
                    <option value="archived">Đã lưu trữ</option>
                  </>
                ) : (
                  <>
                    <option value="online">Hoạt động gần đây</option>
                    <option value="active">Không bị khóa</option>
                    <option value="blocked">Tạm khóa</option>
                    <option value="admin">Quản trị viên</option>
                  </>
                )}
              </select>
              <select
                aria-label="Sắp xếp"
                value={sort}
                onChange={(e) => patch({ sort: e.target.value })}
              >
                {!roomTab && (
                  <>
                    <option value="email">Email A–Z</option>
                    <option value="status">Trạng thái</option>
                    <option value="login">Đăng nhập gần nhất</option>
                  </>
                )}
                <option value="created">Mới tạo trước</option>
                <option value="bytes">Dung lượng cao nhất</option>
              </select>
              {!roomTab && (
                <a
                  className="export"
                  href={'/api?' + params + '&excel=1'}
                  download
                >
                  Xuất Excel
                </a>
              )}
            </div>
            {roomTab ? (
              <Spaces rooms={data.rooms} edit={(r) => open(undefined, r)} />
            ) : (
              <>
                <div className="adminRow captions">
                  <span>Tài khoản</span>
                  <span>Ghép đôi với</span>
                  <span>Tệp chung</span>
                  <span>Trạng thái</span>
                  <span />
                </div>
                {data.users.map((u) => (
                  <div key={u.id} className="adminRow">
                    <div className="adminWho">
                      <i>{u.email[0].toUpperCase()}</i>
                      <div>
                        <b>{u.email}</b>
                        <small>
                          {u.admin ? 'Quản trị viên' : 'Thành viên'} ·{' '}
                          {u.sessions} phiên{u.online ? ' · Trực tuyến' : ''}
                        </small>
                      </div>
                    </div>
                    <span>{u.partner || 'Chưa ghép đôi'}</span>
                    <span>{size(u.bytes)}</span>
                    <span>
                      <em className={u.suspended ? 'blocked' : ''}>
                        {u.suspended ? 'Tạm khóa' : 'Hoạt động'}
                      </em>
                    </span>
                    <button disabled={loading} onClick={() => open(u)}>
                      Chi tiết
                    </button>
                  </div>
                ))}
              </>
            )}
            {!data.total && <p>Không có kết quả phù hợp.</p>}
            <div className="adminFoot">
              <span>Dung lượng dùng chung chỉ tính một lần trong tổng số.</span>
              <button
                aria-label="Trang trước"
                disabled={loading || page === 1}
                onClick={() => patch({ page: page - 1 })}
              >
                ←
              </button>
              {data.page} / {Math.max(1, Math.ceil(data.total / data.pageSize))}
              <button
                aria-label="Trang sau"
                disabled={loading || data.page * data.pageSize >= data.total}
                onClick={() => patch({ page: page + 1 })}
              >
                →
              </button>
            </div>
          </section>
        )}
      </div>
      <dialog
        ref={modal}
        aria-label="Quản lý hệ thống"
        onClose={() => {
          choose(undefined)
          change(undefined)
          pick(undefined)
        }}
      >
        <div className="dialogHeading">
          <h2>{action ? actions[action] : 'Chi tiết tài khoản'}</h2>
          <button
            className="adminClose"
            aria-label="Đóng"
            onClick={() => modal.current.close()}
          >
            <X size={17} />
          </button>
        </div>
        {user && !action && (
          <>
            <p>{user.email}</p>
            <small>
              {user.verified ? 'Đã xác minh email' : 'Email chưa xác minh'}
            </small>
            <small>Ngày tạo · {stamp(user.registeredAt)}</small>
            <small>Đăng nhập gần nhất · {stamp(user.lastLogin)}</small>
            {user.suspended && (
              <p>
                {user.reason || 'Tạm khóa'} ·{' '}
                {user.suspendedUntil
                  ? stamp(user.suspendedUntil)
                  : 'Vô thời hạn'}
              </p>
            )}
            <p>
              Mã không gian
              <br />
              <b>{user.coupleId}</b>
            </p>
            <p>
              Ghép đôi với {user.partner || '—'} · {size(user.bytes)}
            </p>
            {user.id === data.self ? (
              <p>Đây là tài khoản của bạn. Hãy quản lý phiên trong ứng dụng.</p>
            ) : (
              !action && (
                <>
                  <div className="adminActions">
                    {!user.suspended && (
                      <button
                        onClick={() => change(user.admin ? 'demote' : 'grant')}
                      >
                        {user.admin ? actions.demote : actions.grant}
                      </button>
                    )}
                    {!user.admin && (
                      <button
                        onClick={() =>
                          change(user.suspended ? 'resume' : 'suspend')
                        }
                      >
                        {user.suspended ? actions.resume : actions.suspend}
                      </button>
                    )}
                    {!!user.sessions && (
                      <button onClick={() => change('revoke')}>
                        {actions.revoke}
                      </button>
                    )}
                    {!user.admin &&
                      (data.mail && user.verified ? (
                        <button onClick={() => change('adminMail')}>
                          {actions.adminMail}
                        </button>
                      ) : (
                        <small>
                          Thành viên có thể dùng mã dự phòng ở “Quên mật khẩu”.
                          Gửi mã cần email đã xác minh và máy chủ thư.
                        </small>
                      ))}
                  </div>
                </>
              )
            )}
          </>
        )}
        {action && (
          <form key={action} onSubmit={apply}>
            {user && <p>{user.email}</p>}
            {action === 'quota' || action === 'settings' ? (
              <>
                {room && (
                  <p>
                    {room.emails.join(' · ')} · Đang dùng {size(room.bytes)}
                  </p>
                )}
                {action === 'settings' && (
                  <label>
                    <input
                      type="checkbox"
                      name="registration"
                      defaultChecked={data.config.registration}
                    />{' '}
                    Mở đăng ký
                  </label>
                )}
                <label>
                  Hạn mức {action === 'settings' ? 'cho không gian mới' : ''}{' '}
                  (MB)
                  <input
                    type="number"
                    min="0"
                    max="9999999"
                    name="limit"
                    required
                    defaultValue={room?.quotaMB ?? data.config.defaultMB}
                  />
                </label>
                <small>0 là không giới hạn. Dữ liệu đã có vẫn được giữ.</small>
              </>
            ) : action === 'adminMail' ? (
              <p>
                Mã dùng một lần chỉ được gửi tới email đã xác minh của thành
                viên.
              </p>
            ) : (
              <>
                {action === 'suspend' && (
                  <>
                    <label>
                      Lý do khóa
                      <input name="reason" required maxLength={250} />
                    </label>
                    <label>
                      Thời hạn{' '}
                      <select name="duration">
                        <option value="1">1 ngày</option>
                        <option value="7">7 ngày</option>
                        <option value="30">30 ngày</option>
                        <option value="0">Vô thời hạn</option>
                      </select>
                    </label>
                  </>
                )}
                <p>
                  {action === 'grant' &&
                    'Người này sẽ có quyền quản lý toàn hệ thống. '}
                  Các phiên của tài khoản này sẽ kết thúc.
                </p>
              </>
            )}
            {action !== 'adminMail' && (
              <label>
                Mật khẩu của bạn
                <input
                  name="old"
                  type="password"
                  autoComplete="current-password"
                  required
                  maxLength={128}
                />
              </label>
            )}
            {problem && <p role="alert">{problem}</p>}
            <div className="adminActions">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  report('')
                  if (user) change(undefined)
                  else modal.current.close()
                }}
              >
                Hủy
              </button>
              <button disabled={saving} type="submit">
                Xác nhận
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  )
}
