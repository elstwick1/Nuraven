/*
 * NURAVEN — service worker
 * Scope: conservative, privacy-first caching.
 *  * Caches ONLY the static app shell (HTML, CSS, JS, icons).
 *  * NEVER caches /api/* responses: plans, checklists and journal are private
 *    user data and must not be written to shared or persistent caches.
 *  * Offline behaviour: the shell loads and shows an honest offline notice;
 *    private data is unavailable offline (documented in README/SECURITY).
 */
const CACHE = 'nuraven-shell-v1'
const SHELL = ['/', '/static/css/app.css', '/static/js/app.js', '/static/js/core.js', '/static/js/session.js',
  '/static/js/views/public.js', '/static/js/views/workspace.js', '/static/js/views/admin.js', '/static/js/views/common.js',
  '/manifest.webmanifest', '/static/img/icon-192.svg', '/static/img/icon-512.svg']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
    ).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET') return
  if (url.origin !== self.location.origin) return

  // Private API data: always network, never cached.
  if (url.pathname.startsWith('/api/')) return

  // Navigation requests: network first, fall back to the cached shell.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/')),
    )
    return
  }

  // Static assets: cache first, then network (and refresh the cache).
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached
      return fetch(event.request).then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(event.request, copy))
        }
        return response
      })
    }),
  )
})
