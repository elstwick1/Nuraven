/* NURAVEN — shared view helpers */
import { html, navigate, toString, toast } from '../core.js'
import { currentUser } from '../session.js'

export function pageHead({ eyebrow = '', title, lead = '', actions = null }) {
  return html`
    <header class="section-head">
      ${eyebrow ? html`<p class="eyebrow">${eyebrow}</p>` : ''}
      <h1>${title}</h1>
      ${lead ? html`<p class="lead">${lead}</p>` : ''}
      ${actions || ''}
    </header>
  `
}

export function loadingBlock(label = 'Memuat…') {
  return html`
    <div class="loading-block" role="status">
      <span class="spinner" aria-hidden="true"></span><span>${label}</span>
    </div>
  `
}

export function errorBlock(message) {
  return html`
    <div class="notice notice-danger" role="alert">
      <strong>Ada yang tidak beres</strong>
      <p>${message || 'Permintaan tidak berhasil. Coba lagi.'}</p>
    </div>
  `
}

export function emptyState(title, text, actionHref = '', actionLabel = '') {
  return html`
    <div class="empty-state">
      <h3>${title}</h3>
      <p>${text}</p>
      ${actionHref ? html`<a class="btn btn-primary" href="${actionHref}" data-link>${actionLabel}</a>` : ''}
    </div>
  `
}

/** Redirect to sign-in when not authenticated. Returns true when allowed. */
export function requireAuth(nextPath) {
  if (!currentUser()) {
    navigate(`/signin?next=${encodeURIComponent(nextPath)}`, { replace: true })
    return false
  }
  return true
}

export function confirmAction(message) {
  return window.confirm(message)
}

/** Disable a button while an async action runs. */
export async function withBusy(btn, fn) {
  if (!btn) return fn()
  const original = btn.disabled
  btn.disabled = true
  try {
    return await fn()
  } finally {
    btn.disabled = original
  }
}

/** "label | url" per line → source refs array. */
export function parseSourceLines(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, ...rest] = line.split('|')
      return { label: (label || '').trim().slice(0, 300), url: rest.join('|').trim().slice(0, 500) }
    })
    .filter((ref) => ref.label.length > 0)
}

export function formatSourceLines(refs) {
  if (!Array.isArray(refs)) return ''
  return refs.map((r) => `${r.label || ''}${r.url ? ` | ${r.url}` : ''}`).join('\n')
}

export function paragraphs(text) {
  const blocks = String(text || '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)
  return blocks.map((block) => {
    const lines = block.split('\n')
    if (lines.every((l) => /^\s*(\d+[.)]|[-*])\s+/.test(l))) {
      return html`<ol class="plain-steps">${lines.map((l) => html`<li>${l.replace(/^\s*(\d+[.)]|[-*])\s+/, '')}</li>`)}</ol>`
    }
    return html`<p>${block}</p>`
  })
}

export { toast, navigate }
