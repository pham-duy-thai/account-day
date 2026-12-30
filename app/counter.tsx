import { useEffect, useState } from 'react'
import { CalendarHeart, Heart } from 'lucide-react'
import { day, fmt, iso, src } from './shared'

export type Profile = {
  cover?: string
  names: string[]
  nicks: string[]
  photos: string[]
  start: string
  birthdays?: string[]
}
export function Counter({
  p,
  online,
  second,
  moods,
}: {
  p: Profile
  online: boolean
  second: boolean
  moods: string[]
}) {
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
        <img
          fetchPriority="high"
          className="cover"
          src={p.cover ? src(p.cover) : '/shore.jpg'}
          alt="Ảnh bìa của hai đứa"
        />
        <div className="people">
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
                {online && i !== +second && <small>🟢 Trực tuyến</small>}
                {moods[i] && <small>{moods[i]}</small>}
              </div>
            </div>
          ))}
        </div>
        <div className="duration">
          <p className="tag mt-7">Chúng mình đã yêu nhau</p>
          <div className="dayCount">
            <strong>{days}</strong> ngày
          </div>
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
        </div>
      </section>
      <section className="panel milestones">
        <div className="nextdate">
          <div className="tag">Hẹn nhau vào {fmt(iso(next.t))}</div>
          <h2>{next.title}</h2>
          <progress
            aria-label="Tiến độ đến cột mốc tiếp theo"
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
        {[false, true].map((past) => (
          <div key={String(past)}>
            <small>{past ? 'Đã qua' : 'Hôm nay và sắp tới'}</small>
            {past && !milestones.some((m) => m.t + day <= now) && (
              <p>Đang chờ cột mốc đầu tiên</p>
            )}
            {milestones
              .filter((m) => m.t + day <= now === past)
              .map((m) => {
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
          </div>
        ))}
      </section>
    </>
  )
}
