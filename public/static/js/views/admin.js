/* NURAVEN — admin/editorial views: content lifecycle, review gate, feedback inbox */
import { api, formatDateTime, html, navigate, query, raw, reviewBadge, toString, toast } from '../core.js'
import { currentUser } from '../session.js'
import {
  emptyState,
  errorBlock,
  formatSourceLines,
  loadingBlock,
  pageHead,
  parseSourceLines,
  requireAuth,
  withBusy,
} from './common.js'

const EDITOR_ROLES = ['editor', 'admin']
const REVIEWER_ROLES = ['reviewer', 'admin']
const SENSITIVITY_LABEL = { general: 'Umum', religious_sensitive: 'Keagamaan / sensitif' }

function hasRole(user, roles) {
  return !!user && roles.includes(user.role)
}

function gateView(requiredRoles) {
  return html`
    <section class="panel stack" role="alert">
      <p class="eyebrow">Akses terbatas</p>
      <h1>Area admin</h1>
      <p class="muted">Akun Anda tidak memiliki peran yang diperlukan (${requiredRoles.join(' / ')}). Hubungi administrator jika ini keliru.</p>
      <div><a class="btn btn-ghost" href="/dashboard" data-link>Kembali ke dasbor</a></div>
    </section>`
}

/* ============================== Admin overview ============================== */

async function adminHomeView({ root }) {
  if (!requireAuth('/admin')) return
  const user = currentUser()
  if (!hasRole(user, EDITOR_ROLES)) {
    root.innerHTML = toString(gateView(EDITOR_ROLES))
    return
  }
  root.innerHTML = toString(loadingBlock('Memuat area admin…'))

  let content, feedback
  try {
    ;[content, feedback] = await Promise.all([api('/api/admin/content'), api('/api/admin/feedback')])
  } catch (err) {
    root.innerHTML = toString(errorBlock(err.message))
    return
  }
  const items = content.items || []
  const openFeedback = (feedback.items || []).filter((f) => f.status === 'open')
  const counts = {
    draft: items.filter((i) => i.review_status === 'draft').length,
    needs_review: items.filter((i) => i.review_status === 'needs_review').length,
    approved: items.filter((i) => i.review_status === 'approved').length,
    published: items.filter((i) => i.published_at).length,
    archived: items.filter((i) => i.review_status === 'archived').length,
  }

  root.innerHTML = toString(html`
    ${pageHead({
      eyebrow: 'Admin',
      title: 'Alur kerja konten',
      lead: 'Kelola draf, tinjauan, persetujuan, dan penerbitan. Konten hanya dapat diterbitkan setelah disetujui oleh reviewer dengan nama dan tanggal tinjauan.',
      actions: html`
        <div class="row" style="margin-top:.8rem">
          <a class="btn btn-primary" href="/admin/content/new" data-link>Konten baru</a>
          <a class="btn btn-ghost" href="/admin/feedback" data-link>Masukan (${openFeedback.length} terbuka)</a>
        </div>`,
    })}

    <div class="grid grid-3" style="margin-bottom:1.2rem">
      <div class="stat"><div class="stat-value">${counts.draft}</div><div class="stat-label">Draf</div></div>
      <div class="stat"><div class="stat-value">${counts.needs_review}</div><div class="stat-label">Menunggu tinjauan</div></div>
      <div class="stat"><div class="stat-value">${counts.published}</div><div class="stat-label">Diterbitkan</div></div>
    </div>

    <div class="notice notice-info" style="margin-bottom:1rem">
      <strong>Peran Anda: ${user.role}</strong>
      <p>
        ${hasRole(user, ['admin'])
          ? 'Anda dapat mengedit, meninjau, dan menerbitkan konten.'
          : hasRole(user, ['reviewer'])
            ? 'Anda dapat meninjau dan menerbitkan konten. Pengeditan konten memerlukan peran editor.'
            : 'Anda dapat membuat dan mengedit draf. Persetujuan dan penerbitan memerlukan peran reviewer.'}
      </p>
    </div>

    <section class="panel" aria-labelledby="content-list-title">
      <h2 id="content-list-title" style="font-size:1.2rem">Semua konten (${items.length})</h2>
      ${items.length === 0
        ? emptyState('Belum ada konten', 'Mulai dengan membuat draf pertama.', '/admin/content/new', 'Konten baru')
        : html`<div class="table-wrap">
            <table>
              <thead>
                <tr><th>Judul</th><th>Status</th><th>Sensitivitas</th><th>Versi</th><th>Diperbarui</th><th></th></tr>
              </thead>
              <tbody>
                ${items.map((item) => html`
                  <tr>
                    <td><strong>${item.title}</strong><br><small class="muted">${item.slug}</small></td>
                    <td>${reviewBadge(item.review_status)}${item.published_at ? html` <span class="badge badge-approved">Terbit</span>` : ''}</td>
                    <td>${SENSITIVITY_LABEL[item.sensitivity] || item.sensitivity}</td>
                    <td>v${item.version}</td>
                    <td><small>${formatDateTime(item.updated_at)}</small></td>
                    <td><a class="btn btn-ghost btn-sm" href="/admin/content/${item.id}" data-link>Kelola</a></td>
                  </tr>`)}
              </tbody>
            </table>
          </div>`}
    </section>
  `)
}

/* ============================== Content create/edit ============================== */

function contentForm(item, isNew) {
  return html`
    <form id="content-form" class="panel stack" novalidate>
      <div class="grid grid-2">
        <div class="field" style="margin:0">
          <label class="field-label" for="c-title">Judul</label>
          <input id="c-title" name="title" type="text" required minlength="3" maxlength="200" value="${item?.title || ''}" />
        </div>
        <div class="field" style="margin:0">
          <label class="field-label" for="c-slug">Slug</label>
          <input id="c-slug" name="slug" type="text" required pattern="[a-z0-9]+(-[a-z0-9]+)*" value="${item?.slug || ''}" ${isNew ? '' : raw('readonly')} />
          <span class="hint">Huruf kecil, angka, dan tanda hubung. ${isNew ? 'Tidak dapat diubah setelah dibuat.' : 'Tidak dapat diubah.'}</span>
        </div>
      </div>
      <div class="field" style="margin:0">
        <label class="field-label" for="c-summary">Ringkasan</label>
        <input id="c-summary" name="summary" type="text" maxlength="600" value="${item?.summary || ''}" />
      </div>
      <div class="grid grid-2">
        <div class="field" style="margin:0">
          <label class="field-label" for="c-topic">Topik</label>
          <input id="c-topic" name="topic" type="text" maxlength="60" value="${item?.topic || 'general'}" />
        </div>
        <div class="field" style="margin:0">
          <label class="field-label" for="c-audience">Audiens</label>
          <input id="c-audience" name="audience" type="text" maxlength="60" value="${item?.audience || 'general'}" />
        </div>
      </div>
      <div class="field" style="margin:0">
        <label class="field-label" for="c-sensitivity">Sensitivitas</label>
        <select id="c-sensitivity" name="sensitivity">
          <option value="general" ${item?.sensitivity === 'general' || !item ? raw('selected') : ''}>Umum</option>
          <option value="religious_sensitive" ${item?.sensitivity === 'religious_sensitive' ? raw('selected') : ''}>Keagamaan / sensitif (wajib reviewer manusia)</option>
        </select>
        <span class="hint">Konten sensitif tidak dapat diterbitkan tanpa setidaknya satu sumber yang dicantumkan.</span>
      </div>
      <div class="field" style="margin:0">
        <label class="field-label" for="c-body">Isi</label>
        <textarea id="c-body" name="body" required minlength="10" maxlength="30000" style="min-height:220px">${item?.body || ''}</textarea>
      </div>
      <div class="field" style="margin:0">
        <label class="field-label" for="c-sources">Sumber / referensi <span class="muted">(satu per baris: label | url)</span></label>
        <textarea id="c-sources" name="sources" style="min-height:90px" placeholder="Buku A, bab 2 | https://contoh.org/sumber">${formatSourceLines(item?.source_refs_json ? safeParse(item.source_refs_json) : [])}</textarea>
      </div>
      <div class="field" style="margin:0">
        <label class="field-label" for="c-correction">Kontak koreksi <span class="muted">(opsional)</span></label>
        <input id="c-correction" name="correctionContact" type="text" maxlength="200" value="${item?.correction_contact || ''}" />
      </div>
      <div id="content-form-error" role="alert"></div>
      <div class="row">
        <button class="btn btn-primary" type="submit">${isNew ? 'Simpan draf' : 'Simpan perubahan'}</button>
        <a class="btn btn-ghost" href="/admin" data-link>Batal</a>
      </div>
    </form>`
}

function safeParse(value) {
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readContentForm(form) {
  const fd = new FormData(form)
  const body = {
    title: String(fd.get('title') || '').trim(),
    summary: String(fd.get('summary') || '').trim(),
    topic: String(fd.get('topic') || 'general').trim(),
    audience: String(fd.get('audience') || 'general').trim(),
    sensitivity: String(fd.get('sensitivity') || 'general'),
    body: String(fd.get('body') || '').trim(),
    sourceRefs: parseSourceLines(String(fd.get('sources') || '')),
    correctionContact: String(fd.get('correctionContact') || '').trim(),
  }
  const slug = String(fd.get('slug') || '').trim()
  if (slug) body.slug = slug
  return body
}

async function adminContentNewView({ root }) {
  if (!requireAuth('/admin/content/new')) return
  const user = currentUser()
  if (!hasRole(user, EDITOR_ROLES)) {
    root.innerHTML = toString(gateView(EDITOR_ROLES))
    return
  }
  root.innerHTML = toString(html`
    <a class="btn btn-quiet btn-sm" href="/admin" data-link style="margin-bottom:.6rem">← Area admin</a>
    ${pageHead({ eyebrow: 'Admin', title: 'Konten baru', lead: 'Konten baru selalu dimulai sebagai draf. Kirim ke tinjauan setelah siap.' })}
    ${contentForm(null, true)}
  `)

  const form = root.querySelector('#content-form')
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const errorHost = form.querySelector('#content-form-error')
    errorHost.innerHTML = ''
    const btn = form.querySelector('button[type="submit"]')
    await withBusy(btn, async () => {
      try {
        const data = await api('/api/admin/content', { method: 'POST', body: readContentForm(form) })
        toast('Draf disimpan.')
        navigate(`/admin/content/${data.item.id}`)
      } catch (err) {
        errorHost.innerHTML = toString(html`<div class="notice notice-danger" role="alert"><p>${err.message}</p></div>`)
      }
    })
  })
}

async function adminContentDetailView({ root, params }) {
  if (!requireAuth(`/admin/content/${params.id}`)) return
  const user = currentUser()
  if (!hasRole(user, EDITOR_ROLES)) {
    root.innerHTML = toString(gateView(EDITOR_ROLES))
    return
  }
  root.innerHTML = toString(loadingBlock('Memuat konten…'))

  let data
  try {
    data = await api(`/api/admin/content/${params.id}`)
  } catch (err) {
    root.innerHTML = toString(errorBlock(err.message))
    return
  }
  const item = data.item
  const reviews = data.reviews || []
  drawDetail()

  function drawDetail() {
    const canReview = hasRole(currentUser(), REVIEWER_ROLES)
    root.innerHTML = toString(html`
      <a class="btn btn-quiet btn-sm" href="/admin" data-link style="margin-bottom:.6rem">← Area admin</a>
      ${pageHead({
        eyebrow: 'Admin',
        title: item.title,
        lead: item.summary || '',
        actions: html`<div class="meta-line" style="margin-top:.6rem">
          ${reviewBadge(item.review_status)}
          ${item.published_at ? html`<span class="badge badge-approved">Terbit ${formatDateTime(item.published_at)}</span>` : html`<span class="badge badge-plain">Belum terbit</span>`}
          <span>Versi ${item.version}</span>
          <span>Sensitivitas: ${SENSITIVITY_LABEL[item.sensitivity] || item.sensitivity}</span>
        </div>`,
      })}

      <div class="grid grid-2-1" style="margin-bottom:1rem">
        <section class="panel" aria-labelledby="workflow-title">
          <h2 id="workflow-title" style="font-size:1.2rem">Alur kerja</h2>
          <p class="muted">
            Status saat ini: <strong>${item.review_status}</strong>.
            ${item.reviewer_name ? html`<br>Reviewer tercatat: <strong>${item.reviewer_name}</strong> (${formatDateTime(item.reviewed_at)})` : html`<br>Belum ada tinjauan tercatat.`}
          </p>
          <div class="row" style="margin-bottom:1rem">
            ${['draft', 'rejected', 'needs_review'].includes(item.review_status)
              ? html`<button class="btn btn-ghost btn-sm" type="button" data-action="submit-review">Kirim ke tinjauan</button>`
              : ''}
            ${canReview && item.review_status === 'approved' && !item.published_at
              ? html`<button class="btn btn-primary btn-sm" type="button" data-action="publish">Terbitkan</button>`
              : ''}
            ${canReview && item.published_at
              ? html`<button class="btn btn-ghost btn-sm" type="button" data-action="unpublish">Tarik dari publikasi</button>`
              : ''}
            ${canReview && item.review_status !== 'archived'
              ? html`<button class="btn btn-quiet btn-sm" type="button" data-action="archive">Arsipkan</button>`
              : ''}
          </div>
          ${item.review_status === 'approved' && !item.published_at
            ? html`<div class="notice notice-ok"><strong>Siap diterbitkan</strong><p>Konten ini telah disetujui. Terbitkan untuk menampilkannya di perpustakaan publik.</p></div>`
            : ''}
          ${item.published_at
            ? html`<div class="notice notice-info"><strong>Sedang terbit</strong><p>Perubahan pada isi akan mengembalikan konten ke status menunggu tinjauan dan menariknya dari publikasi.</p></div>`
            : ''}
        </section>

        <aside class="panel" aria-labelledby="gate-title">
          <h2 id="gate-title" style="font-size:1.2rem">Gerbang tinjauan</h2>
          <ul class="list-plain">
            <li>Status disetujui: <strong>${item.review_status === 'approved' ? 'ya' : 'belum'}</strong></li>
            <li>Nama reviewer tercatat: <strong>${item.reviewer_name ? 'ya' : 'belum'}</strong></li>
            <li>Tanggal tinjauan: <strong>${item.reviewed_at ? 'ya' : 'belum'}</strong></li>
            <li>Sumber untuk konten sensitif: <strong>${item.sensitivity === 'religious_sensitive' ? (safeParse(item.source_refs_json).length > 0 ? 'ya' : 'belum') : 'tidak berlaku'}</strong></li>
          </ul>
          <p class="muted" style="font-size:.85rem">Gerbang ini ditegakkan di server dan tidak dapat dilewati oleh peran apa pun.</p>
        </aside>
      </div>

      ${canReview && item.review_status !== 'archived'
        ? html`
          <section class="panel" style="margin-bottom:1rem" aria-labelledby="review-title">
            <h2 id="review-title" style="font-size:1.2rem">Catat keputusan tinjauan</h2>
            <p class="muted">Hanya reviewer manusia yang berkualifikasi untuk topik ini yang boleh mencatat keputusan. Jangan mengarang nama atau kualifikasi.</p>
            <form id="review-form" class="stack" novalidate>
              <div class="grid grid-2">
                <div class="field" style="margin:0">
                  <label class="field-label" for="reviewer-name">Nama reviewer</label>
                  <input id="reviewer-name" name="reviewerName" type="text" required minlength="2" maxlength="120" />
                </div>
                <div class="field" style="margin:0">
                  <label class="field-label" for="review-decision">Keputusan</label>
                  <select id="review-decision" name="decision">
                    <option value="approved">Setujui</option>
                    <option value="changes_requested">Minta perubahan</option>
                    <option value="rejected">Tolak</option>
                  </select>
                </div>
              </div>
              <div class="field" style="margin:0">
                <label class="field-label" for="source-check">Pemeriksaan sumber</label>
                <input id="source-check" name="sourceCheck" type="text" maxlength="1000" placeholder="Misalnya: sumber diverifikasi terhadap dokumen cetak" />
              </div>
              <div class="field" style="margin:0">
                <label class="field-label" for="review-notes">Catatan</label>
                <textarea id="review-notes" name="notes" maxlength="2000"></textarea>
              </div>
              <div><button class="btn btn-primary" type="submit">Simpan keputusan</button></div>
            </form>
          </section>`
        : ''}

      <section class="panel" style="margin-bottom:1rem" aria-labelledby="edit-title">
        <h2 id="edit-title" style="font-size:1.2rem">Edit konten</h2>
        ${contentForm(item, false)}
      </section>

      <section class="panel" aria-labelledby="history-title">
        <h2 id="history-title" style="font-size:1.2rem">Riwayat tinjauan (${reviews.length})</h2>
        ${reviews.length === 0
          ? html`<p class="muted">Belum ada keputusan tinjauan yang tercatat.</p>`
          : html`<ul class="list-plain">
              ${reviews.map((r) => html`
                <li>
                  <div class="row-between">
                    <strong>${r.reviewer_name}</strong>
                    <small class="muted">${formatDateTime(r.created_at)}</small>
                  </div>
                  <div class="meta-line">
                    <span class="badge ${r.decision === 'approved' ? 'badge-approved' : r.decision === 'rejected' ? 'badge-rejected' : 'badge-needs_review'}">${r.decision}</span>
                    ${r.source_check ? html`<span>Pemeriksaan: ${r.source_check}</span>` : ''}
                  </div>
                  ${r.notes ? html`<p class="muted" style="margin:.3rem 0 0">${r.notes}</p>` : ''}
                </li>`)}
            </ul>`}
      </section>
    `)
  }

  function applyServerItem(updated) {
    if (updated) Object.assign(item, updated)
    drawDetail()
    attachHandlers()
  }

  function attachHandlers() {
    root.querySelector('#content-form')?.addEventListener('submit', async (e) => {
      e.preventDefault()
      const form = e.target
      const errorHost = form.querySelector('#content-form-error')
      errorHost.innerHTML = ''
      const btn = form.querySelector('button[type="submit"]')
      await withBusy(btn, async () => {
        try {
          const data = await api(`/api/admin/content/${item.id}`, { method: 'PATCH', body: readContentForm(form) })
          toast('Perubahan disimpan.')
          applyServerItem(data.item)
        } catch (err) {
          errorHost.innerHTML = toString(html`<div class="notice notice-danger" role="alert"><p>${err.message}</p></div>`)
        }
      })
    })

    root.querySelector('#review-form')?.addEventListener('submit', async (e) => {
      e.preventDefault()
      const form = e.target
      const fd = new FormData(form)
      const btn = form.querySelector('button[type="submit"]')
      await withBusy(btn, async () => {
        try {
          const data = await api(`/api/admin/content/${item.id}/review`, {
            method: 'POST',
            body: {
              reviewerName: String(fd.get('reviewerName') || '').trim(),
              decision: String(fd.get('decision') || 'approved'),
              sourceCheck: String(fd.get('sourceCheck') || '').trim(),
              notes: String(fd.get('notes') || '').trim(),
            },
          })
          toast('Keputusan tinjauan disimpan.')
          if (data.item) Object.assign(item, data.item)
          await reloadDetail()
        } catch (err) {
          toast(err.message, 'error')
        }
      })
    })

    root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const action = btn.getAttribute('data-action')
        if (action === 'reload') return
        const endpoints = {
          'submit-review': 'submit-review',
          publish: 'publish',
          unpublish: 'unpublish',
          archive: 'archive',
        }
        const path = endpoints[action]
        if (!path) return
        if (action === 'archive' && !window.confirm('Arsipkan konten ini? Konten akan ditarik dari publikasi.')) return
        await withBusy(btn, async () => {
          try {
            await api(`/api/admin/content/${item.id}/${path}`, { method: 'POST' })
            toast('Status diperbarui.')
            await reloadDetail()
          } catch (err) {
            toast(err.message, 'error')
          }
        })
      })
    })
  }

  async function reloadDetail() {
    try {
      const fresh = await api(`/api/admin/content/${item.id}`)
      Object.assign(item, fresh.item)
      reviews.length = 0
      reviews.push(...(fresh.reviews || []))
    } catch (err) {
      toast(err.message, 'error')
    }
    drawDetail()
    attachHandlers()
  }

  attachHandlers()
}

/* ============================== Feedback inbox ============================== */

async function adminFeedbackView({ root }) {
  if (!requireAuth('/admin/feedback')) return
  if (!hasRole(currentUser(), EDITOR_ROLES)) {
    root.innerHTML = toString(gateView(EDITOR_ROLES))
    return
  }
  root.innerHTML = toString(loadingBlock('Memuat masukan…'))
  let data
  try {
    data = await api('/api/admin/feedback')
  } catch (err) {
    root.innerHTML = toString(errorBlock(err.message))
    return
  }
  const items = data.items || []

  root.innerHTML = toString(html`
    <a class="btn btn-quiet btn-sm" href="/admin" data-link style="margin-bottom:.6rem">← Area admin</a>
    ${pageHead({ eyebrow: 'Admin', title: 'Masukan & koreksi', lead: 'Permintaan koreksi dan laporan kesalahan dari pengguna.' })}
    ${items.length === 0
      ? emptyState('Belum ada masukan', 'Laporan dari halaman Tentang akan muncul di sini.')
      : html`<div class="stack">
          ${items.map((f) => html`
            <article class="card">
              <div class="row-between">
                <strong>${f.category}</strong>
                <span class="badge ${f.status === 'open' ? 'badge-needs_review' : 'badge-approved'}">${f.status}</span>
              </div>
              <p style="margin:.5rem 0;white-space:pre-wrap">${f.message}</p>
              <div class="meta-line">
                <span>${formatDateTime(f.created_at)}</span>
                ${f.content_item_id ? html`<span>Konten: ${f.content_item_id}</span>` : ''}
              </div>
              ${f.status === 'open'
                ? html`<div class="row" style="margin-top:.6rem"><button class="btn btn-ghost btn-sm" type="button" data-resolve="${f.id}">Tandai selesai</button></div>`
                : ''}
            </article>`)}
        </div>`}
  `)

  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-resolve]')
    if (!btn) return
    await withBusy(btn, async () => {
      try {
        await api(`/api/admin/feedback/${btn.getAttribute('data-resolve')}/resolve`, { method: 'POST' })
        toast('Ditandai selesai.')
        navigate('/admin/feedback', { replace: true })
      } catch (err) {
        toast(err.message, 'error')
      }
    })
  })
}

export function registerAdminRoutes({ route }) {
  route('/admin', adminHomeView)
  route('/admin/content/new', adminContentNewView)
  route('/admin/content/:id', adminContentDetailView)
  route('/admin/feedback', adminFeedbackView)
}
