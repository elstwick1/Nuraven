/* NURAVEN — app boot, navigation, auth state wiring */
import { api, html, navigate, resolveRoute, route, toString, toast } from './core.js'
import { currentUser, onUserChange, setUser } from './session.js'
import { registerPublicRoutes, renderNavAuth } from './views/public.js'
import { registerWorkspaceRoutes } from './views/workspace.js'
import { registerAdminRoutes } from './views/admin.js'

/* ---------- nav visibility by auth/role ---------- */
function applyNavVisibility(user) {
  const nav = document.getElementById('primary-nav')
  if (!nav) return
  nav.querySelectorAll('[data-requires-role]').forEach((el) => {
    const roles = el.getAttribute('data-requires-role').split(',')
    el.hidden = !(user && roles.includes(user.role))
  })
  nav.querySelectorAll('[data-requires-auth]').forEach((el) => {
    el.hidden = !user
  })
}

onUserChange((user) => {
  renderNavAuth(user)
  applyNavVisibility(user)
})

/* ---------- global click delegation ---------- */
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-link]')
  if (a && a.origin === location.origin && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
    e.preventDefault()
    closeNav()
    navigate(a.pathname + a.search)
    window.scrollTo({ top: 0 })
    return
  }
  const reload = e.target.closest('[data-action="reload"]')
  if (reload) resolveRoute()
})

/* ---------- mobile nav ---------- */
const navToggle = document.getElementById('nav-toggle')
const navEl = document.getElementById('primary-nav')
function closeNav() {
  if (!navEl) return
  navEl.classList.remove('is-open')
  navToggle?.setAttribute('aria-expanded', 'false')
}
navToggle?.addEventListener('click', () => {
  const open = navEl.classList.toggle('is-open')
  navToggle.setAttribute('aria-expanded', String(open))
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeNav()
})

/* ---------- routes ---------- */
registerPublicRoutes({ route, navigate })
registerWorkspaceRoutes({ route, navigate })
registerAdminRoutes({ route, navigate })

/* ---------- helpers exported for views ---------- */
export function rerender() {
  return resolveRoute()
}
export { currentUser, toast, html, toString, api, navigate }

/* ---------- boot ---------- */
async function boot() {
  try {
    const data = await api('/api/auth/me')
    setUser(data.user ?? null)
  } catch {
    setUser(null)
  }
  // Inject role-gated nav links once (hidden until a matching role signs in).
  injectNavGates()
  await resolveRoute()
}

function injectNavGates() {
  const nav = navEl
  if (!nav || nav.querySelector('[data-admin-link]')) return
  const admin = document.createElement('a')
  admin.href = '/admin'
  admin.setAttribute('data-link', '')
  admin.setAttribute('data-requires-role', 'editor,reviewer,admin')
  admin.setAttribute('data-admin-link', '')
  admin.textContent = 'Admin'
  admin.hidden = true
  nav.insertBefore(admin, document.getElementById('nav-auth'))
}

window.addEventListener('popstate', () => {
  closeNav()
  resolveRoute()
})
document.addEventListener('DOMContentLoaded', boot)
if (document.readyState !== 'loading') boot()

/* ---------- PWA service worker (registered only in secure contexts) ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
