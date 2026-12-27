/* NURAVEN — core client helpers (no dependencies) */

/* ---------- safe HTML templating ---------- */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const RAW = Symbol('raw')
export const raw = (s) => ({ [RAW]: s })
export function html(strings, ...values) {
  let out = ''
  strings.forEach((str, i) => {
    out += str
    if (i < values.length) out += render(values[i])
  })
  return raw(out)
}
function render(v) {
  if (v === null || v === undefined || v === false) return ''
  if (v && typeof v === 'object' && RAW in v) return v[RAW]
  if (Array.isArray(v)) return v.map(render).join('')
  return esc(v)
}
export function toString(markup) {
  return markup && RAW in markup ? markup[RAW] : String(markup ?? '')
}

/* ---------- formatting ---------- */
export function formatDate(iso, opts = {}) {
  if (!iso) return '—'
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: opts.month || 'short', year: 'numeric', timeZone: 'UTC' })
}
export function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
export const REVIEW_LABEL = {
  draft: 'Draf',
  needs_review: 'Menunggu tinjauan',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  archived: 'Diarsipkan',
}
export function reviewBadge(status) {
  const label = REVIEW_LABEL[status] || status || '—'
  return html`<span class="badge badge-${esc(status)}">${label}</span>`
}

/* ---------- API client ---------- */
export async function api(path, options = {}) {
  const opts = { credentials: 'same-origin', headers: {}, ...options }
  if (opts.body !== undefined && typeof opts.body !== 'string') {
    opts.headers['Content-Type'] = 'application/json'
    opts.body = JSON.stringify(opts.body)
  }
  opts.headers.Accept = 'application/json'
  let res
  try {
    res = await fetch(path, opts)
  } catch {
    throw new ApiError('NETWORK', 'Tidak dapat terhubung. Periksa koneksi Anda lalu coba lagi.', 0)
  }
  let data = null
  const ct = res.headers.get('content-type') || ''
  if (ct.includes('application/json')) {
    try { data = await res.json() } catch { data = null }
  }
  if (!res.ok) {
    const message = data?.error?.message || 'Permintaan tidak berhasil.'
    throw new ApiError(data?.error?.code || 'ERROR', message, res.status)
  }
  return data
}
export class ApiError extends Error {
  constructor(code, message, status) {
    super(message)
    this.code = code
    this.status = status
  }
}

/* ---------- toast ---------- */
export function toast(message, kind = 'ok') {
  const region = document.getElementById('toast-region')
  if (!region) return
  const node = document.createElement('div')
  node.className = `toast${kind === 'error' ? ' is-error' : ''}`
  node.textContent = message
  region.appendChild(node)
  setTimeout(() => node.remove(), 4200)
}

/* ---------- tiny router ---------- */
const routes = []
export function route(pattern, handler) {
  // pattern: '/knowledge/:slug' → regex with named groups
  const keys = []
  const re = new RegExp(
    '^' + pattern.replace(/\/:([A-Za-z0-9_]+)/g, (_, k) => { keys.push(k); return '/([^/]+)' }) + '/?$',
  )
  routes.push({ re, keys, handler, pattern })
}
export function navigate(path, { replace = false } = {}) {
  if (replace) history.replaceState({}, '', path)
  else history.pushState({}, '', path)
  return resolveRoute()
}
export function currentPath() {
  const p = location.pathname.replace(/\/+$/, '') || '/'
  return p
}
export function query() {
  return Object.fromEntries(new URLSearchParams(location.search))
}
export function link(href, label, attrs = '') {
  return html`<a href="${href}" data-link ${raw(attrs)}>${label}</a>`
}

let renderContext = null
export function setRenderContext(ctx) { renderContext = ctx }
export function ctx() { return renderContext }

export async function resolveRoute() {
  const path = currentPath()
  for (const r of routes) {
    const m = path.match(r.re)
    if (m) {
      const params = {}
      r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]) })
      const root = document.getElementById('app')
      root.setAttribute('aria-busy', 'true')
      try {
        await r.handler({ params, path, root })
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          navigate(`/signin?next=${encodeURIComponent(path)}`, { replace: true })
          return
        }
        root.innerHTML = toString(html`
          <section class="panel stack" role="alert">
            <h1>Terjadi kesalahan</h1>
            <p class="muted">${err?.message || 'Permintaan tidak berhasil.'}</p>
            <div><button class="btn btn-primary" type="button" data-action="reload">Coba lagi</button></div>
          </section>`)
      } finally {
        root.removeAttribute('aria-busy')
      }
      return
    }
  }
  document.getElementById('app').innerHTML = toString(html`
    <section class="panel stack">
      <p class="eyebrow">404</p>
      <h1>Halaman tidak ditemukan</h1>
      <p class="muted">Tautan mungkin sudah berubah atau tidak pernah ada.</p>
      <div><a class="btn btn-primary" href="/" data-link>Kembali ke beranda</a></div>
    </section>`)
}

/* ---------- misc ---------- */
export function debounce(fn, ms = 250) {
  let t
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms) }
}
export function formData(form) {
  const out = {}
  for (const [k, v] of new FormData(form).entries()) out[k] = typeof v === 'string' ? v : v
  return out
}
export function setFieldError(form, name, message) {
  const input = form.querySelector(`[name="${name}"]`)
  if (!input) return
  input.setAttribute('aria-invalid', 'true')
  const errorId = `${input.id || name}-error`
  let node = form.querySelector(`#${errorId}`)
  if (!node) {
    node = document.createElement('span')
    node.className = 'error'
    node.id = errorId
    input.insertAdjacentElement('afterend', node)
  }
  node.textContent = message
  input.setAttribute('aria-describedby', errorId)
}
export function clearFieldErrors(form) {
  form.querySelectorAll('.error').forEach((n) => n.remove())
  form.querySelectorAll('[aria-invalid]').forEach((n) => n.removeAttribute('aria-invalid'))
}
