import { useEffect } from 'react'

// Activity extends a PIN session only while someone is using the app.
// The API and the WebSocket server independently enforce the deadline.
export function useIdleLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    let active = false
    let stopped = false
    let checked = Date.now()
    const touch = () => { active = true }
    async function check() {
      if (stopped) return
      const calling = !!document.querySelector('.call[data-active="true"]')
      if (!active && !calling && Date.now() - checked < 300000) return
      const update = active || calling
      active = false
      const body = new FormData()
      body.set('op', 'active')
      try {
        const res = update
          ? await fetch('/api?activity=1', { method: 'POST', headers: { 'X-Love': '1' }, body })
          : await fetch('/api?paired=1', { cache: 'no-store' })
        if (stopped) return
        if ([401, 423].includes(res.status)) location.replace('/')
        if (update && res.ok) checked = Date.now()
      } catch {
        if (!stopped && Date.now() - checked >= 300000) location.replace('/')
      }
    }
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart']
    events.forEach(event => window.addEventListener(event, touch))
    const timer = window.setInterval(check, 15000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    return () => {
      stopped = true
      clearInterval(timer)
      events.forEach(event => window.removeEventListener(event, touch))
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pageshow', check)
    }
  }, [enabled])
}
