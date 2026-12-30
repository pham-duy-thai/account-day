'use client'
import { Modal } from './ui'
import { History, type CallRecord } from './features'
import { useCall } from './call'
import { useEffect, useRef, useState } from 'react'
import {
  Bell,
  BellRing,
  Search,
  Pin,
  Mic,
  Square,
  ImagePlus,
  Smile,
  Send,
  Ellipsis,
  X,
  Reply,
  Pencil,
  Undo2,
  Heart,
} from 'lucide-react'

type Msg = {
  id: string
  body: string
  second: boolean
  created: string
  delivered: boolean
  seen: boolean
  edited: boolean
  removed: boolean
  pinned: boolean
  mime?: string
  reply?: string
  firstReaction?: string
  secondReaction?: string
}
type Props = {
  seen?: string
  readCalls: () => void
  calls: CallRecord[]
  wallpaper: string
  ice: RTCIceServer[]
  pushKey: string
  pushOn: boolean
  sync: () => void
  quick: (fn: ((text: string) => boolean) | null) => void
  status: (v: boolean) => void
  active: boolean
  second: boolean
  name: string
  avatar: string
  unread: (n: number) => void
  open: () => void
}
const reactions = ['❤️', '🥰', '😂', '😮', '😢', '👍']
const summary = (m?: Msg) =>
  !m || m.removed
    ? 'Tin nhắn đã thu hồi'
    : m.body ||
      (m.mime?.startsWith('audio')
        ? 'Tin nhắn thoại'
        : m.mime?.startsWith('video')
          ? 'Video'
          : 'Hình ảnh')
const date = (m: Msg) => new Date(m.created).toLocaleDateString('vi-VN')
async function notify(title: string, open: () => void) {
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration()
      if (reg?.active) {
        await reg.showNotification('Ngày Mình Yêu', {
          body: title,
          tag: 'love-chat',
        })
        return
      }
    }
  } catch {}
  try {
    const n = new Notification('Ngày Mình Yêu', {
      body: title,
      tag: 'love-chat',
    })
    n.onclick = () => {
      window.focus()
      open()
      n.close()
    }
  } catch {}
}
export default function Chat({
  calls,
  seen,
  readCalls,
  wallpaper,
  ice,
  pushKey,
  pushOn,
  sync,
  quick,
  status,
  active,
  second,
  name,
  avatar,
  unread,
  open,
}: Props) {
  const socket = useRef<WebSocket | null>(null),
    typingAt = useRef(0),
    list = useRef<HTMLDivElement>(null)
  const recorder = useRef<MediaRecorder | null>(null),
    micRequest = useRef<symbol | null>(null),
    timer = useRef<number>(0),
    input = useRef<HTMLInputElement>(null)
  const [messages, update] = useState<Msg[]>([]),
    [connected, ready] = useState(false),
    [online, present] = useState(false),
    [typing, type] = useState(false)
  const [draft, write] = useState(''),
    [error, warn] = useState(''),
    [busy, wait] = useState(false),
    [recording, record] = useState(false)
  const [menu, choose] = useState(''),
    [reply, quote] = useState(''),
    [edit, revise] = useState(''),
    [emoji, palette] = useState(false)
  const [search, find] = useState(false),
    [query, filter] = useState(''),
    [pins, showPins] = useState<boolean | 'media'>(false),
    [alerts, enable] = useState(false)
  const [hasMore, more] = useState(false),
    [results, result] = useState<Msg[]>([]),
    [refs, reference] = useState<Msg[]>([]),
    [topPin, setPin] = useState<Msg>(),
    [badge, setBadge] = useState(0)
  const [preview, setPreview] = useState<Blob>(),
    [voiceUrl, listen] = useState(''),
    [seconds, tick] = useState(0),
    [lightbox, zoom] = useState('')
  const request = useRef(0),
    nonce = useRef({ value: '', key: '' }),
    syncRef = useRef(sync),
    pendingPage = useRef(''),
    pushActive = useRef(pushOn)
  syncRef.current = sync
  const [visible, focus] = useState(true)
  const view = useRef({ active, alerts, open })
  view.current = { active, alerts, open }
  useEffect(() => {
    enable(
      pushOn &&
        'Notification' in window &&
        Notification.permission === 'granted',
    )
    let stopped = false,
      retry = 0,
      typingTimer = 0
    function connect() {
      if (
        stopped ||
        (socket.current && socket.current.readyState < WebSocket.CLOSED)
      )
        return
      clearTimeout(retry)
      const ws = (socket.current = new WebSocket(
        (location.protocol === 'https:' ? 'wss://' : 'ws://') +
          location.host +
          '/chat',
      ))
      ws.onmessage = (e) => {
        if (stopped) return
        const j = JSON.parse(e.data)
        if (j.type === 'call') callRef.current(j)
        if (j.type === 'online') {
          present(j.value)
          status(j.value)
          if (!j.value) type(false)
        }
        if (j.type === 'typing' && j.second !== second) {
          type(true)
          clearTimeout(typingTimer)
          typingTimer = window.setTimeout(() => type(false), 2500)
        }

        if (j.type === 'refresh') syncRef.current()
        if (j.type === 'page' && j.request === request.current) {
          const mode = pendingPage.current
          const el = list.current
          const h = el?.scrollHeight || 0
          const merge = (old: Msg[]) =>
            Array.from(
              new Map([...j.messages, ...old].map((m) => [m.id, m])).values(),
            ) as Msg[]
          if (mode === 'older' || mode === 'around') update(merge)
          else result(mode === 'append' ? merge : j.messages)
          if (mode !== 'around') more(j.more)
          reference((old) => [...old, ...j.references])
          requestAnimationFrame(() => {
            if (el && ['older', 'append'].includes(mode))
              el.scrollTop += el.scrollHeight - h
            if (mode === 'around')
              document
                .getElementById('m' + j.messages.at(-1)?.id)
                ?.scrollIntoView({ block: 'center' })
          })
        }
        if (j.type === 'delivered')
          update((old) =>
            old.map((m) =>
              m.second === j.second && m.created <= j.until
                ? { ...m, delivered: true }
                : m,
            ),
          )
        if (j.type === 'history') {
          setBadge(j.unread)
          reference(j.references)
          more(j.more)
          setPin(j.pin)
          update(j.messages)
          ready(true)
        }
        if (j.type === 'seen' && j.second !== second) setBadge(0)
        if (j.type === 'seen')
          update((old) =>
            old.map((m) =>
              m.second === j.second && m.created <= j.until
                ? { ...m, seen: true }
                : m,
            ),
          )
        if (j.type === 'new' || j.type === 'change') {
          const m: Msg = j.message
          if (m.pinned) setPin(m)
          else setPin((old) => (old?.id === m.id ? undefined : old))
          result((old) => old.map((x) => (x.id === m.id ? m : x)))
          reference((old) => old.map((x) => (x.id === m.id ? m : x)))
          if (m.removed && !m.seen && m.second !== second)
            setBadge((n) => Math.max(0, n - 1))
          update((old) =>
            old.some((x) => x.id === m.id)
              ? old.map((x) => (x.id === m.id ? m : x))
              : j.type === 'new'
                ? [...old, m]
                : old,
          )
          if (j.type === 'new' && m.second !== second) {
            setBadge((n) => n + 1)
            type(false)
            if (
              !pushActive.current &&
              view.current.alerts &&
              (document.hidden || !document.hasFocus() || !view.current.active)
            )
              notify('Người ấy vừa gửi tin nhắn cho bạn.', view.current.open)
          }
        }
        if (j.type === 'ack' && !j.quick) {
          nonce.current = { key: '', value: '' }
          wait(false)
          write('')
          quote('')
          revise('')
        }
        if (j.type === 'error') {
          wait(false)
          warn('Không thể thực hiện. Hãy kiểm tra tin nhắn và thử lại.')
        }
      }
      ws.onclose = (event) => {
        if (stopped) return
        type(false)
        ready(false)
        present(false)
        status(false)
        wait(false)
        if (event.code === 4401) {
          syncRef.current()
          return
        }
        retry = window.setTimeout(connect, 3500)
      }
    }
    function offline() {
      socket.current?.close()
    }
    window.addEventListener('offline', offline)
    window.addEventListener('online', connect)
    function visibility() {
      focus(!document.hidden && document.hasFocus())
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('focus', visibility)
    window.addEventListener('blur', visibility)
    function openChat(e: MessageEvent) {
      if (e.data === 'open-chat') view.current.open()
    }
    navigator.serviceWorker?.addEventListener('message', openChat)
    visibility()
    // Skip a transient mount when React replays effects in development.
    queueMicrotask(connect)
    return () => {
      stopped = true
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', connect)
      const ws = socket.current
      socket.current = null
      ws?.close()
      clearTimeout(retry)
      clearTimeout(typingTimer)
      navigator.serviceWorker?.removeEventListener('message', openChat)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('focus', visibility)
      window.removeEventListener('blur', visibility)
      unread(0)
      status(false)
    }
  }, [second, unread])
  function emit(data: object) {
    if (socket.current?.readyState !== 1) {
      warn('Đang kết nối lại…')
      return false
    }
    socket.current.send(JSON.stringify(data))
    choose('')
    return true
  }

  useEffect(() => {
    if (connected) emit({ op: 'focus', value: active && visible })
  }, [active, visible, connected])
  useEffect(() => {
    quick(
      connected
        ? (text: string) =>
            emit({
              op: 'send',
              body: text,
              nonce: crypto.randomUUID(),
              quick: true,
            })
        : null,
    )
    return () => quick(null)
  }, [connected])
  useEffect(() => {
    const latest = messages
      .filter((m) => m.second !== second && !m.delivered && !m.seen)
      .at(-1)
    if (connected && latest) emit({ op: 'delivered', id: latest.id })
  }, [connected, messages])
  useEffect(() => {
    if (!connected) return
    if (!search && !pins) {
      more(messages.length >= 40)
      return
    }
    const timer = setTimeout(() => {
      pendingPage.current = 'filter'
      emit({
        op: 'page',
        request: ++request.current,
        query: search ? query.trim() : '',
        pins: pins === true,
        media: pins === 'media',
      })
    }, 220)
    return () => {
      clearTimeout(timer)
      request.current++
    }
  }, [connected, search, pins, query])
  useEffect(() => {
    if (!preview) {
      listen('')
      return
    }
    const url = URL.createObjectURL(preview)
    listen(url)
    return () => URL.revokeObjectURL(url)
  }, [preview])
  useEffect(() => {
    if (!recording) return
    tick(0)
    const id = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [recording])
  const pending = messages.filter(
    (m) => !m.removed && !m.seen && m.second !== second,
  )
  const latest = pending.at(-1)?.id
  const [bottom, atEnd] = useState(true)
  useEffect(() => {
    unread(badge)
    if (active && visible && connected && latest && bottom && !search && !pins)
      emit({ op: 'seen', id: latest })
  }, [
    active,
    visible,
    connected,
    latest,
    badge,
    pending.length,
    bottom,
    search,
    pins,
    unread,
  ])
  useEffect(() => {
    const el = list.current
    if (el && active && !search && !pins && bottom)
      el.scrollTop = el.scrollHeight
  }, [active, messages.length, search, pins])
  // Keep the latest line visible when the keyboard or an attachment changes the viewport.
  useEffect(() => {
    const thread = list.current
    if (!thread || !active || !bottom || search || pins) return
    const observer = new ResizeObserver(() => {
      thread.scrollTop = thread.scrollHeight
    })
    observer.observe(thread)
    return () => observer.disconnect()
  }, [active, bottom, search, pins])
  function cancelVoice() {
    micRequest.current = null
    clearTimeout(timer.current)
    const r = recorder.current
    if (r) {
      r.onstop = null
      r.stream.getTracks().forEach((t) => t.stop())
      recorder.current = null
    }
    record(false)
  }
  useEffect(() => {
    if (!active) cancelVoice()
    return cancelVoice
  }, [active])
  async function upload(file: Blob) {
    if (file.size > 12000000 || !file.size) {
      warn('Chọn tệp có dữ liệu, tối đa 12 MB.')
      return
    }
    wait(true)
    warn('')
    try {
      const r = await fetch('/chat-file?reply=' + encodeURIComponent(reply), {
        method: 'POST',
        body: file,
        headers: { 'X-Love': '1' },
      })
      if (r.status === 413) {
        warn('Tệp quá lớn hoặc vượt hạn mức lưu trữ.')
        return false
      }
      if (!r.ok) throw Error()
      quote('')
      setPreview(undefined)
      return true
    } catch {
      warn(
        'Không gửi được tệp. Kiểm tra kết nối và định dạng ảnh, MP4 hoặc WebM.',
      )
    } finally {
      wait(false)
    }
  }
  async function voice() {
    if (recording) {
      recorder.current?.stop()
      return
    }
    if (micRequest.current) return
    const requestId = (micRequest.current = Symbol())
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (micRequest.current !== requestId || !view.current.active) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const mimeType = ['audio/webm', 'audio/mp4', 'audio/ogg'].find((x) =>
        MediaRecorder.isTypeSupported(x),
      )
      if (!mimeType) throw Error()
      const r = (recorder.current = new MediaRecorder(stream, { mimeType }))
      const chunks: Blob[] = []
      r.ondataavailable = (e) => chunks.push(e.data)
      r.onstop = () => {
        cancelVoice()
        setPreview(new Blob(chunks, { type: mimeType }))
      }
      r.start()
      record(true)
      warn('')
      timer.current = window.setTimeout(() => r.stop(), 120000)
    } catch {
      stream?.getTracks().forEach((t) => t.stop())
      if (micRequest.current !== requestId) return
      cancelVoice()
      warn(
        'Cần trình duyệt hỗ trợ ghi âm và quyền dùng micrô trên HTTPS hoặc localhost.',
      )
    }
  }
  async function notifications() {
    try {
      let endpoint = ''
      if (!alerts) {
        if (
          !('Notification' in window) ||
          (await Notification.requestPermission()) !== 'granted'
        )
          throw Error()
        if (!pushKey || !('PushManager' in window)) throw Error()
        const reg = await navigator.serviceWorker.ready
        const key = Uint8Array.from(
          atob(pushKey.replace(/-/g, '+').replace(/_/g, '/')),
          (c) => c.charCodeAt(0),
        )
        const sub =
          (await reg.pushManager.getSubscription()) ||
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: key,
          }))
        endpoint = sub.endpoint
      }
      const body = new FormData()
      body.set('op', 'push')
      body.set('endpoint', endpoint)
      const res = await fetch('/api', {
        method: 'POST',
        headers: { 'X-Love': '1' },
        body,
      })
      if (!res.ok) throw Error()
      pushActive.current = !!endpoint
      enable(!!endpoint)
      warn('')
    } catch {
      if (
        !alerts &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        enable(true)
        warn('Chỉ bật được thông báo khi trang đang mở.')
      } else
        warn('Không thể thay đổi thông báo. Kiểm tra quyền trong trình duyệt.')
    }
  }
  const call = useCall(name, ice, emit, connected)
  const callRef = useRef(call.receive)
  callRef.current = call.receive
  const press = useRef<number>(0)
  useEffect(() => {
    return () => clearTimeout(press.current)
  }, [active])
  if (!active) return call.overlay
  const map = new Map([...refs, ...results, ...messages].map((m) => [m.id, m]))
  const shown =
    search || pins
      ? results.filter((x) =>
          pins === 'media' ? !!x.mime && !x.removed : !pins || x.pinned,
        )
      : messages
  const pin = topPin || messages.filter((x) => x.pinned).at(-1)
  const context = map.get(edit || reply)
  function jump(id: string) {
    find(false)
    showPins(false)
    if (!messages.some((x) => x.id === id)) {
      pendingPage.current = 'around'
      setTimeout(
        () => emit({ op: 'page', request: ++request.current, around: id }),
        0,
      )
    }
    choose('')
    requestAnimationFrame(() => {
      const el = document.getElementById('m' + id)
      el?.scrollIntoView({ block: 'center' })
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        el?.animate([{ opacity: 0.25 }, { opacity: 1 }], 700)
    })
  }
  return (
    <section className="chat">
      <div className="chathead">
        {call.overlay}
        {avatar ? (
          <img src={'/api?photo=' + avatar} alt="" />
        ) : (
          <Heart fill="currentColor" />
        )}
        <div className="chatIdentity">
          <h3>{name}</h3>
          <small>
            {!connected
              ? 'Đang kết nối…'
              : !online
                ? 'Ngoại tuyến'
                : typing
                  ? 'Đang nhập…'
                  : '🟢 Đang hoạt động'}
          </small>
        </div>
        {call.buttons}
        <button
          aria-label="Tìm tin nhắn"
          onClick={() => {
            find(!search)
            filter('')
            showPins(false)
          }}
        >
          <Search />
        </button>
        <button
          aria-label="Tin đã ghim"
          aria-pressed={pins === true}
          onClick={() => {
            showPins(pins !== true)
            find(false)
          }}
        >
          <Pin />
        </button>
        <button
          aria-label={alerts ? 'Tắt thông báo' : 'Bật thông báo'}
          onClick={notifications}
        >
          {alerts ? <BellRing /> : <Bell />}
        </button>
      </div>
      <div className="chatExtras">
        <History
          calls={calls}
          second={second}
          seen={seen}
          readCalls={readCalls}
          redial={call.redial}
        />
        <button
          className="link"
          aria-pressed={pins === 'media'}
          onClick={() => {
            find(false)
            showPins(pins === 'media' ? false : 'media')
          }}
        >
          Tệp chung
        </button>
      </div>
      {search ? (
        <input
          className="searchchat"
          autoFocus
          aria-label="Tìm trong cuộc trò chuyện"
          placeholder="Tìm trong cuộc trò chuyện"
          value={query}
          onChange={(e) => filter(e.target.value)}
        />
      ) : pins ? (
        <button className="strip" onClick={() => showPins(false)}>
          {pins === 'media'
            ? 'Ảnh, video và âm thanh'
            : 'Đang xem các tin đã ghim'}{' '}
          · Quay lại
        </button>
      ) : (
        pin && (
          <button
            className="strip truncate"
            title={summary(pin)}
            onClick={() => jump(pin.id)}
          >
            📌 {summary(pin)}
          </button>
        )
      )}
      <div
        className="thread"
        style={
          wallpaper
            ? {
                backgroundImage: wallpaper,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : undefined
        }
        ref={list}
        onScroll={(e) => {
          const el = e.currentTarget
          atEnd(el.scrollHeight - el.scrollTop - el.clientHeight < 45)
        }}
      >
        {hasMore && shown.length > 0 && (
          <button
            className="link"
            onClick={() => {
              pendingPage.current = search || pins ? 'append' : 'older'
              emit({
                op: 'page',
                before: shown[0].id,
                query: search ? query.trim() : '',
                pins: pins === true,
                media: pins === 'media',
                request: ++request.current,
              })
            }}
          >
            Xem tin cũ hơn
          </button>
        )}
        {!shown.length && (
          <p role="status" className="threadStatus">
            {search || pins
              ? 'Không có tin phù hợp.'
              : connected
                ? 'Gửi tin nhắn đầu tiên cho người ấy.'
                : 'Đang mở phòng chat…'}
          </p>
        )}
        {shown.map((m, i) => {
          const mine = m.second === second,
            url = '/chat-file?id=' + m.id
          return (
            <div id={'m' + m.id} key={m.id}>
              {(!i || date(m) !== date(shown[i - 1])) && (
                <small className="text-center my-3">{date(m)}</small>
              )}
              <div className={'bubblebox ' + (mine ? 'mine' : '')}>
                <div
                  className="bubble"
                  onDoubleClick={() =>
                    !m.removed && emit({ op: 'react', id: m.id, emoji: '❤️' })
                  }
                  onTouchStart={(e) => {
                    const data = e.currentTarget.dataset
                    clearTimeout(press.current)
                    delete data.x
                    if (
                      e.touches.length !== 1 ||
                      (e.target as Element).closest('video,audio')
                    )
                      return
                    data.x = String(e.touches[0].clientX)
                    data.y = String(e.touches[0].clientY)
                    if (!m.removed)
                      press.current = window.setTimeout(() => choose(m.id), 500)
                  }}
                  onTouchMove={(e) => {
                    const el = e.currentTarget,
                      dx = e.touches[0].clientX - Number(el.dataset.x),
                      dy = e.touches[0].clientY - Number(el.dataset.y)
                    if (Math.abs(dx) + Math.abs(dy) > 8)
                      clearTimeout(press.current)
                    if (!m.removed && Math.abs(dx) > 2 * Math.abs(dy))
                      el.style.transform =
                        'translateX(' + Math.max(-68, Math.min(68, dx)) + 'px)'
                  }}
                  onTouchCancel={(e) => {
                    clearTimeout(press.current)
                    e.currentTarget.style.transform = ''
                  }}
                  onTouchEnd={(e) => {
                    clearTimeout(press.current)
                    e.currentTarget.style.transform = ''
                    const data = e.currentTarget.dataset
                    const dx = e.changedTouches[0].clientX - Number(data.x)
                    const dy = e.changedTouches[0].clientY - Number(data.y)
                    delete data.x
                    if (
                      !m.removed &&
                      !e.touches.length &&
                      Math.abs(dx) >= 60 &&
                      Math.abs(dx) > 2 * Math.abs(dy)
                    ) {
                      quote(m.id)
                      revise('')
                      input.current?.focus()
                    }
                  }}
                >
                  {m.reply && (
                    <button
                      className="quoted truncate"
                      onClick={() => jump(m.reply!)}
                    >
                      ↳ {summary(map.get(m.reply))}
                    </button>
                  )}
                  {m.removed ? (
                    <i>Tin nhắn đã thu hồi</i>
                  ) : m.mime?.startsWith('image') ? (
                    <button
                      type="button"
                      aria-label="Phóng to ảnh"
                      onClick={() => zoom(url)}
                    >
                      <img
                        src={url}
                        alt="Ảnh trong cuộc trò chuyện"
                        loading="lazy"
                      />
                    </button>
                  ) : m.mime?.startsWith('audio') ? (
                    <audio src={url} controls preload="none" />
                  ) : m.mime ? (
                    <video src={url} controls playsInline preload="metadata" />
                  ) : (
                    m.body
                  )}
                </div>
                {!m.removed && (
                  <button
                    aria-label="Tùy chọn tin nhắn"
                    onClick={() => choose(menu === m.id ? '' : m.id)}
                  >
                    <Ellipsis />
                  </button>
                )}
              </div>
              <small className={mine ? 'text-right' : ''}>
                {m.pinned && '📌 '}
                {m.firstReaction}
                {m.secondReaction}{' '}
                {new Date(m.created).toLocaleTimeString('vi-VN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                {m.edited && !m.removed && ' · Đã sửa'}
                {mine &&
                  !m.removed &&
                  (m.seen
                    ? ' · Đã xem'
                    : m.delivered
                      ? ' · Đã nhận'
                      : ' · Đã gửi')}
              </small>
              {menu === m.id && !m.removed && (
                <div className="actions">
                  {reactions.map((x) => (
                    <button
                      key={x}
                      onClick={() =>
                        emit({
                          op: 'react',
                          id: m.id,
                          emoji:
                            m[second ? 'secondReaction' : 'firstReaction'] === x
                              ? null
                              : x,
                        })
                      }
                    >
                      {x}
                    </button>
                  ))}
                  <button
                    aria-label="Trả lời"
                    onClick={() => {
                      quote(m.id)
                      revise('')
                      choose('')
                      input.current?.focus()
                    }}
                  >
                    <Reply />
                  </button>
                  <button
                    aria-label={m.pinned ? 'Bỏ ghim' : 'Ghim'}
                    onClick={() =>
                      emit({ op: 'pin', id: m.id, value: !m.pinned })
                    }
                  >
                    <Pin />
                  </button>
                  {mine && !m.mime && (
                    <button
                      aria-label="Sửa"
                      onClick={() => {
                        revise(m.id)
                        quote('')
                        write(m.body)
                        choose('')
                        input.current?.focus()
                      }}
                    >
                      <Pencil />
                    </button>
                  )}
                  {mine && (
                    <button
                      aria-label="Thu hồi"
                      onClick={() =>
                        confirm('Thu hồi tin nhắn cho cả hai?') &&
                        emit({ op: 'remove', id: m.id })
                      }
                    >
                      <Undo2 />
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
      {lightbox && (
        <Modal title="Ảnh phóng to" className="lightbox" close={() => zoom('')}>
          <button onClick={() => zoom('')} aria-label="Đóng ảnh">
            <img src={lightbox} alt="Ảnh phóng to" />
          </button>
        </Modal>
      )}
      {!bottom && !search && !pins && (
        <button
          className="strip"
          onClick={() => {
            if (list.current) list.current.scrollTop = list.current.scrollHeight
          }}
        >
          ↓ Tin mới nhất {badge || ''}
        </button>
      )}
      {error && (
        <button className="strip" onClick={() => warn('')}>
          {error} ×
        </button>
      )}
      {context && (
        <button
          className="strip truncate"
          onClick={() => {
            if (edit) write('')
            quote('')
            revise('')
          }}
        >
          × {edit ? 'Chỉnh sửa' : 'Trả lời'} · {summary(context)}
        </button>
      )}
      {emoji && (
        <div className="actions">
          {[...reactions, '😘', '💕', '🌹', '🫶', '😍', '🤗'].map((x) => (
            <button
              key={x}
              onClick={() => {
                write((draft + x).slice(0, 3000))
                palette(false)
                input.current?.focus()
              }}
            >
              {x}
            </button>
          ))}
        </div>
      )}
      <form
        className="compose"
        onSubmit={(e) => {
          e.preventDefault()
          if (
            !busy &&
            !recording &&
            draft.trim() &&
            emit({
              op: edit ? 'edit' : 'send',
              id: edit,
              reply,
              body: draft,
              nonce: (() => {
                const value = JSON.stringify([draft, reply])
                if (nonce.current.value !== value)
                  nonce.current = { value, key: crypto.randomUUID() }
                return nonce.current.key
              })(),
            })
          ) {
            wait(true)
            warn('')
            find(false)
            showPins(false)
            atEnd(true)
          }
        }}
      >
        {preview ? (
          <>
            <button
              type="button"
              aria-label="Bỏ bản ghi"
              onClick={() => setPreview(undefined)}
            >
              <X />
            </button>
            <audio className="min-w-0 grow" controls src={voiceUrl} />
            <button
              type="button"
              aria-label="Gửi bản ghi"
              disabled={busy || !connected}
              onClick={() => upload(preview)}
            >
              <Send />
            </button>
          </>
        ) : recording ? (
          <>
            <button type="button" aria-label="Hủy ghi âm" onClick={cancelVoice}>
              <X />
            </button>
            <span className="grow">Đang ghi · {seconds} / 120 giây</span>
            <button type="button" onClick={voice}>
              <Square /> Dừng
            </button>
          </>
        ) : (
          <>
            {!edit && (
              <>
                <label aria-label="Gửi ảnh hoặc video">
                  <ImagePlus />
                  <input
                    className="sr-only"
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                    disabled={busy || !connected}
                    onChange={(e) => {
                      const files = Array.from(e.target.files || [])
                      ;(async () => {
                        for (const file of files)
                          if (!(await upload(file))) break
                      })()
                      e.target.value = ''
                    }}
                  />
                </label>
                <button
                  type="button"
                  aria-label="Ghi âm"
                  disabled={busy || !connected}
                  onClick={voice}
                >
                  <Mic />
                </button>
              </>
            )}
            <input
              aria-label="Tin nhắn"
              placeholder={busy ? 'Đang gửi…' : 'Nhắn người ấy…'}
              ref={input}
              maxLength={3000}
              value={draft}
              disabled={busy}
              onChange={(e) => {
                write(e.target.value)
                if (Date.now() - typingAt.current > 1300 && connected) {
                  typingAt.current = Date.now()
                  emit({ op: 'typing' })
                }
              }}
            />
            <button
              type="button"
              aria-label="Biểu tượng cảm xúc"
              onClick={() => palette(!emoji)}
            >
              <Smile />
            </button>
            <button
              aria-label="Gửi"
              disabled={busy || !draft.trim() || !connected}
            >
              <Send />
            </button>
          </>
        )}
      </form>
    </section>
  )
}
