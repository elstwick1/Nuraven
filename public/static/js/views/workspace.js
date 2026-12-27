/* NURAVEN — private workspace: dashboard, learning plans, journey plans, journal, settings */
import { api, formatDate, formatDateTime, html, navigate, query, toString, toast } from '../core.js'
import { currentUser, setUser } from '../session.js'
import { confirmAction, emptyState, errorBlock, loadingBlock, pageHead, requireAuth, withBusy } from './common.js'

/* ============================== Dashboard ============================== */

async function dashboardView({ root }) {
  if (!requireAuth('/dashboard')) return
  const user = currentUser()
  root.innerHTML = toString(loadingBlock('Menyiapkan dasbor…'))

  let learning, journeys, journal
  try {
    ;[learning, journeys, journal] = await Promise.all([
      api('/api/learning-plans'),
      api('/api/journey-plans'),
      api('/api/journal'),
    ])
  } catch (err) {
    root.innerHTML = toString(errorBlock(err.message))
    return
  }

  const lp = learning.plans || []
  const lpItems = learning.items || []
  const jp = journeys.plans || []
  const jpItems = journeys.items || []
  const entries = journal.entries || []
  const donePlanItems = lpItems.filter((i) => i.completed_at).length
  const doneChecklist = jpItems.filter((i) => i.completed_at).length

  root.innerHTML = toString(html`
    ${pageHead({
      eyebrow: 'Dasbor',
      title: `Assalamualaikum${user.display_name ? `, ${user.display_name}` : ''}`,
      lead: 'Lanjutkan langkah Anda hari ini. Semua data di bawah ini bersifat pribadi untuk akun Anda.',
      actions: html`
        <div class="row" style="margin-top:.8rem">
          <a class="btn btn-primary" href="/learning" data-link>Rencana belajar</a>
          <a class="btn btn-ghost" href="/journeys" data-link>Checklist perjalanan</a>
          <a class="btn btn-ghost" href="/journal" data-link>Jurnal pribadi</a>
        </div>`,
    })}

    <div class="grid grid-3" style="margin-bottom:1.4rem">
      <div class="stat"><div class="stat-value">${lp.length}</div><div class="stat-label">Rencana belajar</div></div>
      <div class="stat"><div class="stat-value">${jp.length}</div><div class="stat-label">Rencana perjalanan</div></div>
      <div class="stat"><div class="stat-value">${entries.length}</div><div class="stat-label">Entri jurnal pribadi</div></div>
    </div>

    <div class="grid grid-2">
      <section class="panel" aria-labelledby="dash-learn-title">
        <div class="row-between">
          <h2 id="dash-learn-title" style="font-size:1.25rem">Rencana belajar</h2>
          <a class="btn btn-quiet btn-sm" href="/learning" data-link>Kelola</a>
        </div>
        ${lp.length === 0
          ? html`<p class="muted">Belum ada rencana belajar.</p>
              <a class="btn btn-ghost btn-sm" href="/learning" data-link>Buat rencana pertama</a>`
          : html`<ul class="list-plain">
              ${lp.slice(0, 3).map((plan) => {
                const items = lpItems.filter((i) => i.plan_id === plan.id)
                const done = items.filter((i) => i.completed_at).length
                const pct = items.length ? Math.round((done / items.length) * 100) : 0
                return html`
                  <li>
                    <div class="row-between">
                      <strong><a href="/learning/plan/${plan.id}" data-link>${plan.title}</a></strong>
                      <span class="muted">${done}/${items.length}</span>
                    </div>
                    <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres ${plan.title}">
                      <span style="width:${pct}%"></span>
                    </div>
                  </li>`
              })}
            </ul>`}
        <p class="muted" style="margin-top:.8rem;font-size:.85rem">Total langkah selesai: ${donePlanItems}</p>
      </section>

      <section class="panel" aria-labelledby="dash-journey-title">
        <div class="row-between">
          <h2 id="dash-journey-title" style="font-size:1.25rem">Checklist perjalanan</h2>
          <a class="btn btn-quiet btn-sm" href="/journeys" data-link>Kelola</a>
        </div>
        ${jp.length === 0
          ? html`<p class="muted">Belum ada rencana perjalanan.</p>
              <a class="btn btn-ghost btn-sm" href="/journeys" data-link>Buat rencana perjalanan</a>`
          : html`<ul class="list-plain">
              ${jp.slice(0, 3).map((plan) => {
                const items = jpItems.filter((i) => i.journey_plan_id === plan.id)
                const done = items.filter((i) => i.completed_at).length
                const pct = items.length ? Math.round((done / items.length) * 100) : 0
                return html`
                  <li>
                    <div class="row-between">
                      <strong><a href="/journeys/plan/${plan.id}" data-link>${plan.title}</a></strong>
                      <span class="muted">${done}/${items.length}</span>
                    </div>
                    <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres ${plan.title}">
                      <span style="width:${pct}%"></span>
                    </div>
                    ${plan.start_date || plan.end_date
                      ? html`<small class="muted">${formatDate(plan.start_date)} – ${formatDate(plan.end_date)}</small>`
                      : ''}
                  </li>`
              })}
            </ul>`}
        <p class="muted" style="margin-top:.8rem;font-size:.85rem">Total item selesai: ${doneChecklist}</p>
      </section>
    </div>

    <section class="panel" style="margin-top:1rem" aria-labelledby="dash-journal-title">
      <div class="row-between">
        <h2 id="dash-journal-title" style="font-size:1.25rem">Refleksi terbaru</h2>
        <a class="btn btn-quiet btn-sm" href="/journal" data-link>Buka jurnal</a>
      </div>
      ${entries.length === 0
        ? html`<p class="muted">Belum ada entri jurnal. Jurnal bersifat pribadi dan tidak pernah ditampilkan publik.</p>`
        : html`<ul class="list-plain">
            ${entries.slice(0, 3).map((entry) => html`
              <li>
                <div class="row-between">
                  <strong>${entry.title || 'Tanpa judul'}</strong>
                  <small class="muted">${formatDateTime(entry.created_at)}</small>
                </div>
                <p class="muted" style="margin:.2rem 0 0">${String(entry.body || '').slice(0, 140)}${entry.body && entry.body.length > 140 ? '…' : ''}</p>
              </li>`)}
          </ul>`}
    </section>

    <div class="notice notice-info" style="margin-top:1rem">
      <strong>Pengingat privasi</strong>
      <p>Jangan menyimpan paspor, kartu pembayaran, data kesehatan, atau lokasi presisi di NURAVEN. Lihat <a href="/settings" data-link>Pengaturan</a> untuk ekspor atau menghapus akun.</p>
    </div>
  `)
}

/* ============================== Learning plans ============================== */

async function learningListView({ root }) {
  if (!requireAuth('/learning')) return
  root.innerHTML = toString(loadingBlock('Memuat rencana belajar…'))

  let data
  try {
    data = await api('/api/learning-plans')
  } catch (err) {
    root.innerHTML = toString(errorBlock(err.message))
    return
  }
  const plans = data.plans || []
  const items = data.items || []

  root.innerHTML = toString(html`
    ${pageHead({
      eyebrow: 'Ruang belajar',
      title: 'Rencana belajar',
      lead: 'Susun rencana belajar Anda sendiri dan tautkan materi dari perpustakaan.',
    })}

    <section class="panel" aria-labelledby="new-plan-title">
      <h2 id="new-plan-title" style="font-size:1.2rem">Buat rencana baru</h2>
      <form id="new-plan-form" class="stack" novalidate>
        <div class="field" style="margin:0">
          <label class="field-label" for="plan-title">Judul rencana</label>
          <input id="plan-title" name="title" type="text" required maxlength="160" placeholder="Misalnya: Belajar dasar-dasar adab perjalanan" />
        </div>
        <div class="field" style="margin:0">
          <label class="field-label" for="plan-desc">Deskripsi <span class="muted">(opsional)</span></label>
          <textarea id="plan-desc" name="description" maxlength="2000" placeholder="Catatan singkat tujuan rencana ini"></textarea>
        </div>
        <div><button class="btn btn-primary" type="submit">Simpan rencana</button></div>
      </form>
    </section>

    <section class="section">
      <h2>Rencana Anda (${plans.length})</h2>
      ${plans.length === 0
        ? emptyState('Belum ada rencana belajar', 'Buat rencana pertama Anda di atas untuk mulai melacak progres.')
        : html`<div class="grid grid-2">
            ${plans.map((plan) => {
              const planItems = items.filter((i) => i.plan_id === plan.id)
              const done = planItems.filter((i) => i.completed_at).length
              const pct = planItems.length ? Math.round((done / planItems.length) * 100) : 0
              return html`
                <article class="card">
                  <div class="row-between">
                    <h3 style="margin:0"><a href="/learning/plan/${plan.id}" data-link>${plan.title}</a></h3>
                    <span class="badge badge-plain">${done}/${planItems.length}</span>
                  </div>
                  ${plan.description ? html`<p class="muted" style="margin-top:.4rem">${plan.description}</p>` : ''}
                  <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres ${plan.title}">
                    <span style="width:${pct}%"></span>
                  </div>
                  <div class="row" style="margin-top:.8rem">
                    <a class="btn btn-ghost btn-sm" href="/learning/plan/${plan.id}" data-link>Buka</a>
                    <button class="btn btn-quiet btn-sm" type="button" data-delete-plan="${plan.id}">Hapus</button>
                  </div>
                </article>`
            })}
          </div>`}
    </section>
  `)

  const form = root.querySelector('#new-plan-form')
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const fd = new FormData(form)
    const btn = form.querySelector('button[type="submit"]')
    await withBusy(btn, async () => {
      try {
        await api('/api/learning-plans', {
          method: 'POST',
          body: { title: String(fd.get('title') || '').trim(), description: String(fd.get('description') || '').trim() },
        })
        toast('Rencana belajar disimpan.')
        navigate(`/learning`)
      } catch (err) {
        toast(err.message, 'error')
      }
    })
  })

  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-delete-plan]')
    if (!btn) return
    if (!confirmAction('Hapus rencana belajar ini beserta seluruh langkahnya? Tindakan ini tidak dapat dibatalkan.')) return
    await withBusy(btn, async () => {
      try {
        await api(`/api/learning-plans/${btn.getAttribute('data-delete-plan')}`, { method: 'DELETE' })
        toast('Rencana dihapus.')
        navigate('/learning', { replace: true })
      } catch (err) {
        toast(err.message, 'error')
      }
    })
  })
}

async function learningPlanDetailView({ root, params }) {
  if (!requireAuth(`/learning/plan/${params.id}`)) return
  root.innerHTML = toString(loadingBlock('Memuat rencana…'))

  let data, library
  try {
    data = await api('/api/learning-plans')
    library = await api('/api/content')
  } catch (err) {
    root.innerHTML = toString(errorBlock(err.message))
    return
  }

  const plan = (data.plans || []).find((p) => p.id === params.id)
  if (!plan) {
    root.innerHTML = toString(html`
      ${pageHead({ eyebrow: 'Rencana belajar', title: 'Rencana tidak ditemukan', lead: 'Rencana ini tidak ada atau bukan milik akun Anda.' })}
      <a class="btn btn-ghost" href="/learning" data-link>← Kembali</a>`)
    return
  }
  const items = (data.items || []).filter((i) => i.plan_id === plan.id)
  const published = library.items || []
  const done = items.filter((i) => i.completed_at).length
  const pct = items.length ? Math.round((done / items.length) * 100) : 0

  root.innerHTML = toString(html`
    <a class="btn btn-quiet btn-sm" href="/learning" data-link style="margin-bottom:.6rem">← Semua rencana</a>
    ${pageHead({ eyebrow: 'Rencana belajar', title: plan.title, lead: plan.description || '' })}

    <div class="panel" style="margin-bottom:1rem">
      <div class="row-between">
        <strong>Progres</strong>
        <span class="muted">${done} dari ${items.length} langkah selesai</span>
      </div>
      <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres rencana">
        <span style="width:${pct}%"></span>
      </div>
    </div>

    <section class="panel" aria-labelledby="plan-items-title">
      <h2 id="plan-items-title" style="font-size:1.2rem">Langkah belajar</h2>
      ${items.length === 0
        ? html`<p class="muted">Belum ada langkah. Tambahkan langkah pertama di bawah.</p>`
        : html`<div role="list">
            ${items.map((item) => html`
              <div role="listitem" class="check-item ${item.completed_at ? 'is-done' : ''}">
                <input type="checkbox" id="pi-${item.id}" data-plan-item="${item.id}" ${item.completed_at ? 'checked' : ''} />
                <label class="check-label" for="pi-${item.id}">${item.custom_title}</label>
                <span class="check-actions">
                  <button class="btn btn-quiet btn-sm" type="button" data-delete-plan-item="${item.id}" aria-label="Hapus langkah ${item.custom_title}">Hapus</button>
                </span>
              </div>`)}
          </div>`}

      <form id="add-plan-item" class="stack" style="margin-top:1rem" novalidate>
        <div class="field" style="margin:0">
          <label class="field-label" for="item-title">Tambah langkah</label>
          <input id="item-title" name="title" type="text" required maxlength="200" placeholder="Misalnya: Baca materi persiapan dasar" />
        </div>
        <div class="field" style="margin:0">
          <label class="field-label" for="item-resource">Tautkan ke materi <span class="muted">(opsional)</span></label>
          <select id="item-resource" name="contentItemId">
            <option value="">— Tidak ada —</option>
            ${published.map((c) => html`<option value="${c.id}">${c.title}</option>`)}
          </select>
        </div>
        <div><button class="btn btn-primary" type="submit">Tambah langkah</button></div>
      </form>
    </section>

    <div class="row" style="margin-top:1rem">
      <button class="btn btn-ghost btn-sm" type="button" onclick="window.print()">Cetak / simpan PDF</button>
      <button class="btn btn-quiet btn-sm" type="button" data-delete-plan="${plan.id}">Hapus rencana</button>
    </div>
  `)

  root.querySelector('#add-plan-item').addEventListener('submit', async (e) => {
    e.preventDefault()
    const form = e.target
    const fd = new FormData(form)
    const btn = form.querySelector('button[type="submit"]')
    const contentItemId = String(fd.get('contentItemId') || '') || null
    await withBusy(btn, async () => {
      try {
        await api(`/api/learning-plans/${plan.id}/items`, {
          method: 'POST',
          body: { title: String(fd.get('title') || '').trim(), contentItemId },
        })
        toast('Langkah ditambahkan.')
        navigate(`/learning/plan/${plan.id}`, { replace: true })
      } catch (err) {
        toast(err.message, 'error')
      }
    })
  })

  root.querySelectorAll('[data-plan-item]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const id = cb.getAttribute('data-plan-item')
      try {
        await api(`/api/plan-items/${id}`, { method: 'PATCH', body: { completed: cb.checked } })
        const wrap = cb.closest('.check-item')
        wrap.classList.toggle('is-done', cb.checked)
        const doneNow = root.querySelectorAll('[data-plan-item]:checked').length
        const total = root.querySelectorAll('[data-plan-item]').length
        const pctNow = total ? Math.round((doneNow / total) * 100) : 0
        const bar = root.querySelector('.progress > span')
        if (bar) bar.style.width = `${pctNow}%`
        toast(cb.checked ? 'Langkah ditandai selesai.' : 'Langkah dibuka kembali.')
      } catch (err) {
        cb.checked = !cb.checked
        toast(err.message, 'error')
      }
    })
  })

  root.addEventListener('click', async (e) => {
    const delItem = e.target.closest('[data-delete-plan-item]')
    if (delItem) {
      if (!confirmAction('Hapus langkah ini?')) return
      try {
        await api(`/api/plan-items/${delItem.getAttribute('data-delete-plan-item')}`, { method: 'DELETE' })
        navigate(`/learning/plan/${plan.id}`, { replace: true })
      } catch (err) {
        toast(err.message, 'error')
      }
      return
    }
    const delPlan = e.target.closest('[data-delete-plan]')
    if (delPlan) {
      if (!confirmAction('Hapus rencana belajar ini beserta seluruh langkahnya?')) return
      try {
        await api(`/api/learning-plans/${plan.id}`, { method: 'DELETE' })
        toast('Rencana dihapus.')
        navigate('/learning', { replace: true })
      } catch (err) {
        toast(err.message, 'error')
      }
    }
  })
}

/* ============================== Journey plans ============================== */

async function journeysListView({ root }) {
  if (!requireAuth('/journeys')) return
  root.innerHTML = toString(loadingBlock('Memuat rencana perjalanan…'))

  let data, templates
  try {
    ;[data, templates] = await Promise.all([api('/api/journey-plans'), api('/api/checklist-templates')])
  } catch (err) {
    root.innerHTML = toString(errorBlock(err.message))
    return
  }
  const plans = data.plans || []
  const items = data.items || []
  const tplList = templates.templates || []

  root.innerHTML = toString(html`
    ${pageHead({
      eyebrow: 'Persiapan perjalanan',
      title: 'Rencana perjalanan',
      lead: 'Checklist persiapan perjalanan pribadi. NURAVEN tidak memproses pemesanan dan tidak meminta data paspor atau identitas.',
    })}

    <section class="panel" aria-labelledby="new-journey-title">
      <h2 id="new-journey-title" style="font-size:1.2rem">Buat rencana perjalanan</h2>
      <form id="new-journey-form" class="stack" novalidate>
        <div class="field" style="margin:0">
          <label class="field-label" for="journey-title">Judul perjalanan</label>
          <input id="journey-title" name="title" type="text" required maxlength="160" placeholder="Misalnya: Perjalanan keluarga bulan depan" />
        </div>
        <div class="grid grid-2">
          <div class="field" style="margin:0">
            <label class="field-label" for="journey-category">Kategori tujuan <span class="muted">(opsional)</span></label>
            <input id="journey-category" name="destinationCategory" type="text" maxlength="80" placeholder="Misalnya: Umrah, keluarga, studi" />
          </div>
          <div class="field" style="margin:0">
            <label class="field-label" for="journey-template">Template checklist</label>
            <select id="journey-template" name="templateId">
              <option value="">— Kosong —</option>
              ${tplList.map((t) => html`<option value="${t.id}">${t.title}</option>`)}
            </select>
          </div>
        </div>
        <div class="grid grid-2">
          <div class="field" style="margin:0">
            <label class="field-label" for="journey-start">Tanggal mulai <span class="muted">(opsional)</span></label>
            <input id="journey-start" name="startDate" type="date" />
          </div>
          <div class="field" style="margin:0">
            <label class="field-label" for="journey-end">Tanggal selesai <span class="muted">(opsional)</span></label>
            <input id="journey-end" name="endDate" type="date" />
          </div>
        </div>
        <div class="field" style="margin:0">
          <label class="field-label" for="journey-notes">Catatan <span class="muted">(opsional)</span></label>
          <textarea id="journey-notes" name="notes" maxlength="4000" placeholder="Catatan umum. Jangan menulis nomor paspor atau dokumen identitas di sini."></textarea>
        </div>
        <div><button class="btn btn-primary" type="submit">Simpan rencana</button></div>
      </form>
    </section>

    <section class="section">
      <h2>Rencana Anda (${plans.length})</h2>
      ${plans.length === 0
        ? emptyState('Belum ada rencana perjalanan', 'Buat rencana pertama Anda di atas, lalu tambahkan item checklist.')
        : html`<div class="grid grid-2">
            ${plans.map((plan) => {
              const planItems = items.filter((i) => i.journey_plan_id === plan.id)
              const done = planItems.filter((i) => i.completed_at).length
              const pct = planItems.length ? Math.round((done / planItems.length) * 100) : 0
              return html`
                <article class="card">
                  <div class="row-between">
                    <h3 style="margin:0"><a href="/journeys/plan/${plan.id}" data-link>${plan.title}</a></h3>
                    <span class="badge badge-plain">${done}/${planItems.length}</span>
                  </div>
                  <div class="meta-line" style="margin:.4rem 0">
                    ${plan.destination_category ? html`<span>${plan.destination_category}</span>` : ''}
                    ${plan.start_date || plan.end_date
                      ? html`<span>${formatDate(plan.start_date)} – ${formatDate(plan.end_date)}</span>`
                      : html`<span class="muted">Tanpa tanggal</span>`}
                  </div>
                  <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres ${plan.title}">
                    <span style="width:${pct}%"></span>
                  </div>
                  <div class="row" style="margin-top:.8rem">
                    <a class="btn btn-ghost btn-sm" href="/journeys/plan/${plan.id}" data-link>Buka</a>
                    <button class="btn btn-quiet btn-sm" type="button" data-delete-journey="${plan.id}">Hapus</button>
                  </div>
                </article>`
            })}
          </div>`}
    </section>
  `)

  root.querySelector('#new-journey-form').addEventListener('submit', async (e) => {
    e.preventDefault()
    const form = e.target
    const fd = new FormData(form)
    const btn = form.querySelector('button[type="submit"]')
    await withBusy(btn, async () => {
      try {
        await api('/api/journey-plans', {
          method: 'POST',
          body: {
            title: String(fd.get('title') || '').trim(),
            destinationCategory: String(fd.get('destinationCategory') || '').trim(),
            templateId: String(fd.get('templateId') || '') || null,
            startDate: String(fd.get('startDate') || '') || null,
            endDate: String(fd.get('endDate') || '') || null,
            notes: String(fd.get('notes') || '').trim(),
          },
        })
        toast('Rencana perjalanan disimpan.')
        navigate('/journeys')
      } catch (err) {
        toast(err.message, 'error')
      }
    })
  })

  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-delete-journey]')
    if (!btn) return
    if (!confirmAction('Hapus rencana perjalanan ini beserta checklist-nya? Tindakan ini tidak dapat dibatalkan.')) return
    await withBusy(btn, async () => {
      try {
        await api(`/api/journey-plans/${btn.getAttribute('data-delete-journey')}`, { method: 'DELETE' })
        toast('Rencana perjalanan dihapus.')
        navigate('/journeys', { replace: true })
      } catch (err) {
        toast(err.message, 'error')
      }
    })
  })
}

async function journeyDetailView({ root, params }) {
  if (!requireAuth(`/journeys/plan/${params.id}`)) return
  root.innerHTML = toString(loadingBlock('Memuat rencana perjalanan…'))

  let data
  try {
    data = await api('/api/journey-plans')
  } catch (err) {
    root.innerHTML = toString(errorBlock(err.message))
    return
  }
  const plan = (data.plans || []).find((p) => p.id === params.id)
  if (!plan) {
    root.innerHTML = toString(html`
      ${pageHead({ eyebrow: 'Perjalanan', title: 'Rencana tidak ditemukan', lead: 'Rencana ini tidak ada atau bukan milik akun Anda.' })}
      <a class="btn btn-ghost" href="/journeys" data-link>← Kembali</a>`)
    return
  }
  const items = (data.items || []).filter((i) => i.journey_plan_id === plan.id)
  const done = items.filter((i) => i.completed_at).length
  const pct = items.length ? Math.round((done / items.length) * 100) : 0

  root.innerHTML = toString(html`
    <a class="btn btn-quiet btn-sm" href="/journeys" data-link style="margin-bottom:.6rem">← Semua rencana perjalanan</a>
    ${pageHead({ eyebrow: 'Persiapan perjalanan', title: plan.title, lead: plan.destination_category || '' })}

    <div class="panel" style="margin-bottom:1rem">
      <div class="meta-line" style="margin-bottom:.6rem">
        <span>${plan.start_date || plan.end_date ? `${formatDate(plan.start_date)} – ${formatDate(plan.end_date)}` : 'Tanpa tanggal'}</span>
        ${plan.notes ? html`<span class="muted">${plan.notes}</span>` : ''}
      </div>
      <div class="row-between">
        <strong>Progres checklist</strong>
        <span class="muted">${done} dari ${items.length} selesai</span>
      </div>
      <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres checklist">
        <span style="width:${pct}%"></span>
      </div>
    </div>

    <section class="panel" aria-labelledby="checklist-title">
      <h2 id="checklist-title" style="font-size:1.2rem">Checklist</h2>
      ${items.length === 0
        ? html`<p class="muted">Checklist masih kosong. Tambahkan item pertama di bawah.</p>`
        : html`<div role="list">
            ${items.map((item) => html`
              <div role="listitem" class="check-item ${item.completed_at ? 'is-done' : ''}">
                <input type="checkbox" id="ci-${item.id}" data-checklist-item="${item.id}" ${item.completed_at ? 'checked' : ''} />
                <label class="check-label" for="ci-${item.id}">${item.label}</label>
                <span class="check-actions">
                  <button class="btn btn-quiet btn-sm" type="button" data-delete-checklist="${item.id}" aria-label="Hapus item ${item.label}">Hapus</button>
                </span>
              </div>`)}
          </div>`}

      <form id="add-checklist-item" class="stack" style="margin-top:1rem" novalidate>
        <div class="field" style="margin:0">
          <label class="field-label" for="checklist-label">Tambah item checklist</label>
          <input id="checklist-label" name="label" type="text" required maxlength="200" placeholder="Misalnya: Konfirmasi jadwal keberangkatan" />
        </div>
        <div><button class="btn btn-primary" type="submit">Tambah item</button></div>
      </form>
    </section>

    <div class="row" style="margin-top:1rem">
      <button class="btn btn-ghost btn-sm" type="button" onclick="window.print()">Cetak / simpan PDF</button>
      <button class="btn btn-quiet btn-sm" type="button" data-delete-journey="${plan.id}">Hapus rencana</button>
    </div>
  `)

  root.querySelector('#add-checklist-item').addEventListener('submit', async (e) => {
    e.preventDefault()
    const form = e.target
    const fd = new FormData(form)
    const btn = form.querySelector('button[type="submit"]')
    await withBusy(btn, async () => {
      try {
        await api(`/api/journey-plans/${plan.id}/checklist-items`, {
          method: 'POST',
          body: { label: String(fd.get('label') || '').trim() },
        })
        toast('Item ditambahkan.')
        navigate(`/journeys/plan/${plan.id}`, { replace: true })
      } catch (err) {
        toast(err.message, 'error')
      }
    })
  })

  root.querySelectorAll('[data-checklist-item]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const id = cb.getAttribute('data-checklist-item')
      try {
        await api(`/api/checklist-items/${id}`, { method: 'PATCH', body: { completed: cb.checked } })
        cb.closest('.check-item').classList.toggle('is-done', cb.checked)
        const doneNow = root.querySelectorAll('[data-checklist-item]:checked').length
        const total = root.querySelectorAll('[data-checklist-item]').length
        const pctNow = total ? Math.round((doneNow / total) * 100) : 0
        const bar = root.querySelector('.progress > span')
        if (bar) bar.style.width = `${pctNow}%`
        toast(cb.checked ? 'Item ditandai selesai.' : 'Item dibuka kembali.')
      } catch (err) {
        cb.checked = !cb.checked
        toast(err.message, 'error')
      }
    })
  })

  root.addEventListener('click', async (e) => {
    const delItem = e.target.closest('[data-delete-checklist]')
    if (delItem) {
      if (!confirmAction('Hapus item checklist ini?')) return
      try {
        await api(`/api/checklist-items/${delItem.getAttribute('data-delete-checklist')}`, { method: 'DELETE' })
        navigate(`/journeys/plan/${plan.id}`, { replace: true })
      } catch (err) {
        toast(err.message, 'error')
      }
      return
    }
    const delPlan = e.target.closest('[data-delete-journey]')
    if (delPlan) {
      if (!confirmAction('Hapus rencana perjalanan ini beserta checklist-nya?')) return
      try {
        await api(`/api/journey-plans/${plan.id}`, { method: 'DELETE' })
        toast('Rencana perjalanan dihapus.')
        navigate('/journeys', { replace: true })
      } catch (err) {
        toast(err.message, 'error')
      }
    }
  })
}

/* ============================== Journal ============================== */

async function journalView({ root }) {
  if (!requireAuth('/journal')) return
  root.innerHTML = toString(loadingBlock('Memuat jurnal pribadi…'))

  let data
  try {
    data = await api('/api/journal')
  } catch (err) {
    root.innerHTML = toString(errorBlock(err.message))
    return
  }
  const entries = data.entries || []

  root.innerHTML = toString(html`
    ${pageHead({
      eyebrow: 'Jurnal pribadi',
      title: 'Refleksi',
      lead: 'Catatan ini hanya terlihat oleh Anda. Jurnal tidak pernah ditampilkan publik dan tidak dapat dibaca administrator.',
    })}

    <div class="notice notice-warn" style="margin-bottom:1rem">
      <strong>Privasi &amp; batasan</strong>
      <p>Jangan menulis nomor paspor, kartu pembayaran, data kesehatan, atau informasi sensitif lainnya. Anda dapat mengekspor atau menghapus jurnal kapan saja.</p>
    </div>

    <section class="panel" aria-labelledby="new-journal-title">
      <h2 id="new-journal-title" style="font-size:1.2rem">Tulis entri baru</h2>
      <form id="new-journal-form" class="stack" novalidate>
        <div class="field" style="margin:0">
          <label class="field-label" for="journal-title">Judul <span class="muted">(opsional)</span></label>
          <input id="journal-title" name="title" type="text" maxlength="160" placeholder="Misalnya: Refleksi hari ini" />
        </div>
        <div class="field" style="margin:0">
          <label class="field-label" for="journal-body">Refleksi</label>
          <textarea id="journal-body" name="body" required maxlength="10000" placeholder="Tiga baris cukup: apa yang terjadi hari ini, apa yang Anda pelajari, apa yang ingin dilakukan berbeda."></textarea>
        </div>
        <div><button class="btn btn-primary" type="submit">Simpan entri</button></div>
      </form>
    </section>

    <section class="section">
      <h2>Entri Anda (${entries.length})</h2>
      ${entries.length === 0
        ? emptyState('Jurnal masih kosong', 'Entri pertama Anda akan tersimpan secara pribadi di akun ini.')
        : html`<div class="stack">
            ${entries.map((entry) => html`
              <article class="card">
                <div class="row-between">
                  <h3 style="margin:0">${entry.title || 'Tanpa judul'}</h3>
                  <small class="muted">${formatDateTime(entry.created_at)}</small>
                </div>
                <p style="white-space:pre-wrap;margin:.5rem 0">${entry.body}</p>
                <div class="row">
                  <button class="btn btn-quiet btn-sm" type="button" data-delete-journal="${entry.id}">Hapus</button>
                </div>
              </article>`)}
          </div>`}
    </section>
  `)

  root.querySelector('#new-journal-form').addEventListener('submit', async (e) => {
    e.preventDefault()
    const form = e.target
    const fd = new FormData(form)
    const btn = form.querySelector('button[type="submit"]')
    await withBusy(btn, async () => {
      try {
        await api('/api/journal', {
          method: 'POST',
          body: { title: String(fd.get('title') || '').trim(), body: String(fd.get('body') || '').trim() },
        })
        toast('Entri jurnal disimpan secara pribadi.')
        navigate('/journal', { replace: true })
      } catch (err) {
        toast(err.message, 'error')
      }
    })
  })

  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-delete-journal]')
    if (!btn) return
    if (!confirmAction('Hapus entri jurnal ini? Tindakan ini tidak dapat dibatalkan.')) return
    await withBusy(btn, async () => {
      try {
        await api(`/api/journal/${btn.getAttribute('data-delete-journal')}`, { method: 'DELETE' })
        toast('Entri dihapus.')
        navigate('/journal', { replace: true })
      } catch (err) {
        toast(err.message, 'error')
      }
    })
  })
}

/* ============================== Settings ============================== */

async function settingsView({ root }) {
  if (!requireAuth('/settings')) return
  const user = currentUser()

  root.innerHTML = toString(html`
    ${pageHead({
      eyebrow: 'Pengaturan',
      title: 'Akun, privasi & data',
      lead: 'Kelola akun, ekspor data Anda, atau hapus akun sepenuhnya.',
    })}

    <div class="grid grid-2">
      <section class="panel" aria-labelledby="profile-title">
        <h2 id="profile-title" style="font-size:1.2rem">Profil</h2>
        <dl class="list-plain">
          <li><strong>Email</strong><br><span class="muted">${user.email}</span></li>
          <li><strong>Nama tampilan</strong><br><span class="muted">${user.display_name || '—'}</span></li>
          <li><strong>Peran</strong><br><span class="muted">${user.role}</span></li>
        </dl>
        <p class="muted" style="font-size:.85rem">Perubahan email dan nama belum tersedia di pratinjau ini.</p>
      </section>

      <section class="panel" aria-labelledby="pw-title">
        <h2 id="pw-title" style="font-size:1.2rem">Ubah kata sandi</h2>
        <form id="pw-form" class="stack" novalidate>
          <div class="field" style="margin:0">
            <label class="field-label" for="current-password">Kata sandi saat ini</label>
            <input id="current-password" name="currentPassword" type="password" autocomplete="current-password" required />
          </div>
          <div class="field" style="margin:0">
            <label class="field-label" for="new-password">Kata sandi baru</label>
            <input id="new-password" name="newPassword" type="password" autocomplete="new-password" required minlength="10" />
            <span class="hint">Minimal 10 karakter. Semua sesi lain akan dikeluarkan.</span>
          </div>
          <div><button class="btn btn-primary" type="submit">Perbarui kata sandi</button></div>
        </form>
      </section>
    </div>

    <section class="panel" style="margin-top:1rem" aria-labelledby="export-title">
      <h2 id="export-title" style="font-size:1.2rem">Ekspor data</h2>
      <p class="muted">Unduh seluruh data Anda (rencana belajar, rencana perjalanan, checklist, dan jurnal) sebagai berkas JSON.</p>
      <button class="btn btn-ghost" type="button" id="export-btn">Unduh data saya (JSON)</button>
    </section>

    <section class="panel" style="margin-top:1rem;border-color:#efc9c5" aria-labelledby="danger-title">
      <h2 id="danger-title" style="font-size:1.2rem;color:var(--danger-600)">Hapus akun</h2>
      <p class="muted">Menghapus akun akan menghapus rencana, checklist, dan jurnal Anda secara permanen. Tindakan ini tidak dapat dibatalkan.</p>
      <form id="delete-form" class="stack" novalidate>
        <div class="field" style="margin:0">
          <label class="field-label" for="delete-confirm">Ketik <strong>DELETE</strong> untuk mengonfirmasi</label>
          <input id="delete-confirm" name="confirm" type="text" autocomplete="off" required />
        </div>
        <div><button class="btn btn-danger" type="submit">Hapus akun saya</button></div>
      </form>
    </section>
  `)

  root.querySelector('#pw-form').addEventListener('submit', async (e) => {
    e.preventDefault()
    const form = e.target
    const fd = new FormData(form)
    const btn = form.querySelector('button[type="submit"]')
    await withBusy(btn, async () => {
      try {
        await api('/api/auth/change-password', {
          method: 'POST',
          body: {
            currentPassword: String(fd.get('currentPassword') || ''),
            newPassword: String(fd.get('newPassword') || ''),
          },
        })
        form.reset()
        toast('Kata sandi diperbarui. Sesi lain telah dikeluarkan.')
      } catch (err) {
        toast(err.message, 'error')
      }
    })
  })

  root.querySelector('#export-btn').addEventListener('click', async () => {
    try {
      const res = await fetch('/api/account/export', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      if (!res.ok) throw new Error('Ekspor tidak berhasil.')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `nuraven-export-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast('Data Anda diunduh.')
    } catch (err) {
      toast(err.message, 'error')
    }
  })

  root.querySelector('#delete-form').addEventListener('submit', async (e) => {
    e.preventDefault()
    const form = e.target
    const fd = new FormData(form)
    const confirmValue = String(fd.get('confirm') || '').trim()
    if (confirmValue !== 'DELETE') {
      toast('Ketik DELETE untuk mengonfirmasi.', 'error')
      return
    }
    if (!confirmAction('Hapus akun dan seluruh data Anda secara permanen? Tindakan ini tidak dapat dibatalkan.')) return
    const btn = form.querySelector('button[type="submit"]')
    await withBusy(btn, async () => {
      try {
        await api('/api/account', { method: 'DELETE', body: { confirm: confirmValue } })
        setUser(null)
        toast('Akun Anda telah dihapus.')
        navigate('/')
      } catch (err) {
        toast(err.message, 'error')
      }
    })
  })
}

export function registerWorkspaceRoutes({ route }) {
  route('/dashboard', dashboardView)
  route('/learning', learningListView)
  route('/learning/plan/:id', learningPlanDetailView)
  route('/journeys', journeysListView)
  route('/journeys/plan/:id', journeyDetailView)
  route('/journal', journalView)
  route('/settings', settingsView)
}
