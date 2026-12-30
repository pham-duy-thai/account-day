const cacheName = 'love-public-v2'
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(['/offline.html', '/love-192.png']))
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(self.clients.claim()),
)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (url.origin !== location.origin) return
  if (event.request.mode === 'navigate' && url.pathname === '/')
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/offline.html')),
    )
  if (url.pathname === '/love-192.png')
    event.respondWith(
      caches.match('/love-192.png').then((r) => r || fetch(event.request)),
    )
})
self.addEventListener('push', (event) =>
  event.waitUntil(
    self.registration.showNotification('Ngày Mình Yêu', {
      body: 'Người ấy vừa gửi tin nhắn cho bạn.',
      icon: '/love-192.png',
      tag: 'love-chat',
    }),
  ),
)
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      const page = windows.find((w) => new URL(w.url).pathname === '/')
      if (!page) return self.clients.openWindow('/#chat')
      await page.focus()
      page.postMessage('open-chat')
    })(),
  )
})
