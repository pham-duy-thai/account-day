import { Modal } from './ui'
import { useEffect, useRef, useState } from 'react'
import { Phone, Video, PhoneOff, Mic, MicOff } from 'lucide-react'
type Signal = {
  key: string
  signal: string
  value?: { video: boolean; sdp: RTCSessionDescriptionInit }
}
export function useCall(
  name: string,
  iceServers: RTCIceServer[],
  emit: (data: object) => boolean,
  online: boolean,
) {
  const pc = useRef<RTCPeerConnection | null>(null),
    stream = useRef<MediaStream | null>(null),
    key = useRef(''),
    remote = useRef<HTMLVideoElement>(null),
    self = useRef<HTMLVideoElement>(null)
  const [stage, set] = useState(''),
    [incoming, offer] = useState<Signal>(),
    [muted, mute] = useState(false),
    [video, show] = useState(false)
  const timer = useRef<number>(0)
  function end(send = true, reason = '') {
    if (send && key.current)
      emit({ op: 'call', signal: 'end', key: key.current })
    key.current = ''
    clearTimeout(timer.current)
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    if (self.current) self.current.srcObject = null
    if (remote.current) remote.current.srcObject = null
    pc.current?.close()
    pc.current = null
    mute(false)
    set(reason)
    offer(undefined)
  }
  useEffect(() => () => end(false), [])
  useEffect(() => {
    if (!online && key.current) end(false, 'Đã mất kết nối')
  }, [online])
  async function start(video: boolean, invitation?: Signal) {
    const id = (key.current = invitation?.key || crypto.randomUUID())
    show(video)
    offer(undefined)
    set('Đang kết nối…')
    try {
      const local = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: video ? { facingMode: 'user' } : false,
      })
      if (id !== key.current) {
        local.getTracks().forEach((t) => t.stop())
        return
      }
      stream.current = local
      if (self.current) self.current.srcObject = local
      const peer = (pc.current = new RTCPeerConnection({ iceServers }))
      local.getTracks().forEach((t) => peer.addTrack(t, local))
      peer.ontrack = (e) => {
        if (remote.current && id === key.current)
          remote.current.srcObject = e.streams[0]
      }
      peer.onconnectionstatechange = () => {
        if (id !== key.current) return
        if (peer.connectionState === 'connected') {
          clearTimeout(timer.current)
          set('Đang trò chuyện')
        }
        if (peer.connectionState === 'failed')
          end(true, 'Không kết nối được cuộc gọi')
      }
      timer.current = window.setTimeout(
        () => end(true, 'Không có phản hồi'),
        50000,
      )
      if (invitation) await peer.setRemoteDescription(invitation.value!.sdp)
      await peer.setLocalDescription(
        invitation ? await peer.createAnswer() : await peer.createOffer(),
      )
      if (peer.iceGatheringState !== 'complete')
        await new Promise<void>((resolve) => {
          const timeout = setTimeout(resolve, 5000)
          peer.onicegatheringstatechange = () => {
            if (peer.iceGatheringState === 'complete') {
              clearTimeout(timeout)
              resolve()
            }
          }
        })
      if (key.current !== id) return
      if (
        !emit({
          op: 'call',
          signal: invitation ? 'answer' : 'offer',
          key: id,
          value: { video, sdp: peer.localDescription },
        })
      )
        end(false, 'Mất kết nối')
      else if (!invitation) set('Đang gọi…')
    } catch {
      if (id === key.current)
        end(true, 'Không mở được cuộc gọi. Kiểm tra mạng, camera và micrô.')
    }
  }
  function receive(j: Signal) {
    if (
      j.signal === 'offer' &&
      j.value?.sdp?.type === 'offer' &&
      !key.current
    ) {
      key.current = j.key
      offer(j)
      show(!!j.value.video)
      set(j.value.video ? 'Cuộc gọi video đến' : 'Cuộc gọi thoại đến')
    } else if (j.key === key.current) {
      if (j.signal === 'answer' && j.value?.sdp?.type === 'answer')
        pc.current?.setRemoteDescription(j.value.sdp).catch(() => {
          if (key.current === j.key) end()
        })
      if (j.signal === 'end' || j.signal === 'busy') end(false)
    }
  }
  const overlay = stage ? (
    <Modal title="Cuộc gọi" active={!!key.current} className="call">
      <div>
        <h2>{name}</h2>
        <p>{stage}</p>
        <video
          ref={remote}
          autoPlay
          playsInline
          hidden={!video || !!incoming || !key.current}
        />
        <video
          ref={self}
          autoPlay
          muted
          playsInline
          hidden={!video || !!incoming || !key.current}
        />
        <div className="flex justify-center gap-4 mt-4">
          {incoming ? (
            <button
              className="circle accept"
              aria-label="Nhận cuộc gọi"
              onClick={() => start(video, incoming)}
            >
              <Phone />
            </button>
          ) : (
            key.current && (
              <button
                className="circle"
                aria-label="Bật tắt micrô"
                onClick={() => {
                  stream.current
                    ?.getAudioTracks()
                    .forEach((t) => (t.enabled = muted))
                  mute(!muted)
                }}
              >
                {muted ? <MicOff /> : <Mic />}
              </button>
            )
          )}
          <button
            className="circle hangup"
            aria-label="Kết thúc"
            onClick={() => end()}
          >
            <PhoneOff />
          </button>
        </div>
      </div>
    </Modal>
  ) : null
  const buttons = (
    <>
      <button
        disabled={!online || !!stage}
        aria-label="Gọi thoại"
        onClick={() => start(false)}
      >
        <Phone />
      </button>
      <button
        disabled={!online || !!stage}
        aria-label="Gọi video"
        onClick={() => start(true)}
      >
        <Video />
      </button>
    </>
  )
  return {
    overlay,
    buttons,
    receive,
    redial: online && !stage ? (video: boolean) => start(video) : undefined,
  }
}
