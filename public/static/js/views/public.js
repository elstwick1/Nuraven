/* NURAVEN — public views: landing, about, knowledge library, auth screens */
import { api, formatDate, html, raw, reviewBadge, toString, navigate, query } from '../core.js'
import { currentUser, setUser } from '../session.js'
import { emptyState, errorBlock, loadingBlock, pageHead, toast, paragraphs } from './common.js'

export function renderNavAuth(user) {
  const host = document.getElementById('nav-auth')
  if (!host) return
  if (user) {
    host.innerHTML = toString(html`
      <a href="/dashboard" data-link class="nav-link">Dasbor</a>
      <button type="button" class="btn btn-ghost btn-sm" data-action="logout">Keluar</button>
    `)
  } else {
    host.innerHTML = toString(html`
      <a href="/signin" data-link class="nav-link">Masuk</a>
      <a href="/signup" data-link class="btn btn-primary btn-sm">Buat akun</a>
    `)
  }
}

/* Sign out is handled here so the header button works on every page. */
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action="logout"]')
  if (!btn) return
  try {
    await api('/api/auth/logout', { method: 'POST' })
  } catch { /* ignore — cookie will be cleared on next visit */ }
  setUser(null)
  toast('Anda telah keluar.')
  navigate('/')
})

const PILLARS = [
  {
    title: 'Journeys',
    text: 'Checklist persiapan perjalanan yang tenang dan terstruktur — tanpa pemesanan, tanpa data sensitif.',
  },
  {
    title: 'Knowledge',
    text: 'Perpustakaan materi ringkas dengan sumber, status tinjauan, dan tanggal pembaruan yang jelas.',
  },
  {
    title: 'Reflection',
    text: 'Jurnal refleksi pribadi dan rencana belajar yang tersimpan hanya untuk akun Anda.',
  },
]

async function landingView({ root }) {
  let items = []
  try {
    const data = await api('/api/content')
    items = data.items || []
  } catch { items = [] }

  const user = currentUser()
  root.innerHTML = toString(html`
    <section class="hero" aria-labelledby="hero-title">
      <p class="eyebrow">Faith, Knowledge &amp; Meaningful Journeys</p>
      <h1 id="hero-title">Ruang yang tenang untuk belajar dan bersiap.</h1>
      <p class="lead">
        NURAVEN membantu Anda menyusun rencana belajar, checklist persiapan perjalanan,
        dan catatan refleksi pribadi — dalam satu tempat yang sederhana dan menghargai privasi.
      </p>
      <div class="hero-actions">
        ${user
          ? html`<a class="btn btn-gold" href="/dashboard" data-link>Buka dasbor</a>`
          : html`<a class="btn btn-gold" href="/signup" data-link>Mulai sekarang</a>`}
        <a class="btn btn-ghost" href="/knowledge" data-link>Lihat perpustakaan</a>
      </div>
      <p class="hero-note">
        <span class="badge badge-gold">Pratinjau</span>
        Belum ada pemesanan, pembayaran, atau fatwa AI. Konten keagamaan menunggu tinjauan reviewer manusia.
      </p>
    </section>

    <section class="section" aria-labelledby="pillars-title">
      <div class="section-head">
        <h2 id="pillars-title">Tiga pilar</h2>
        <p class="lead">Satu tempat untuk persiapan yang terarah, bukan sekumpulan catatan yang tersebar.</p>
      </div>
      <div class="grid grid-3">
        ${PILLARS.map((p, i) => html`
          <article class="card card-accent">
            <p class="eyebrow">0${i + 1}</p>
            <h3>${p.title}</h3>
            <p class="muted">${p.text}</p>
          </article>`)}
      </div>
    </section>

    <section class="section" aria-labelledby="how-title">
      <div class="panel">
        <div class="section-head" style="margin-bottom:1rem">
          <h2 id="how-title">Bagaimana cara kerjanya</h2>
        </div>
        <ol class="how-list">
          <li><strong>Pilih materi yang sudah ditinjau.</strong> Setiap materi menampilkan sumber dan status tinjauannya.</li>
          <li><strong>Susun rencana.</strong> Buat rencana belajar atau checklist persiapan perjalanan Anda sendiri.</li>
          <li><strong>Lacak progres.</strong> Tandai langkah yang selesai dan kembali kapan saja.</li>
          <li><strong>Tulis refleksi.</strong> Jurnal pribadi Anda hanya terlihat oleh Anda.</li>
          <li><strong>Ekspor atau hapus.</strong> Unduh data Anda kapan pun, atau hapus akun sepenuhnya.</li>
        </ol>
      </div>
    </section>

    <section class="section" aria-labelledby="trust-title">
      <div class="grid grid-2-1">
        <div>
          <h2 id="trust-title">Yang bisa dan tidak bisa Anda harapkan</h2>
          <div class="stack">
            <div class="notice notice-ok">
              <strong>Yang NURAVEN lakukan</strong>
              <p>Menyimpan rencana, checklist, progres, dan jurnal pribadi Anda; menampilkan materi yang telah melewati proses tinjauan editorial; menyediakan ekspor dan hapus data.</p>
            </div>
            <div class="notice notice-warn">
              <strong>Yang NURAVEN tidak lakukan</strong>
              <p>Tidak ada pemesanan tiket atau hotel, tidak ada pembayaran, tidak ada nasihat hukum/medis/keimigrasian, tidak ada fatwa atau penetapan hukum agama oleh AI, dan tidak ada pengumpulan paspor, identitas, atau data kesehatan.</p>
            </div>
          </div>
        </div>
        <aside class="card card-quiet" aria-labelledby="status-title">
          <h3 id="status-title">Status transparan</h3>
          <ul class="list-plain">
            <li><strong>Konten keagamaan</strong><br><span class="muted">Menunggu reviewer manusia yang berkualifikasi — belum diterbitkan.</span></li>
            <li><strong>Nama &amp; merek</strong><br><span class="muted">Belum melalui clearance merek dagang.</span></li>
            <li><strong>Status produk</strong><br><span class="muted">Pratinjau awal, bukan peluncuran publik.</span></li>
          </ul>
          <a class="btn btn-ghost btn-sm" href="/about" data-link>Baca detail status</a>
        </aside>
      </div>
    </section>

    <section class="section" aria-labelledby="library-title">
      <div class="row-between">
        <div class="section-head" style="margin-bottom:0">
          <h2 id="library-title">Dari perpustakaan</h2>
          <p class="lead">Materi ringkas yang sudah lolos tinjauan editorial internal.</p>
        </div>
        <a class="btn btn-ghost btn-sm" href="/knowledge" data-link>Semua materi</a>
      </div>
      ${items.length === 0
        ? html`<div class="notice" style="margin-top:1rem"><p>Belum ada materi terbit pada lingkungan ini.</p></div>`
        : html`<div class="grid grid-3" style="margin-top:1rem">
            ${items.slice(0, 3).map((item) => contentCard(item))}
          </div>`}
    </section>

    <section class="section">
      <div class="panel" style="text-align:center">
        <h2>Siap menyusun rencana pertama?</h2>
        <p class="muted" style="max-width:52ch;margin:0 auto 1.2rem">
          Akun hanya diperlukan untuk menyimpan rencana dan jurnal pribadi. Membaca perpustakaan tidak memerlukan akun.
        </p>
        <div class="row" style="justify-content:center">
          ${user
            ? html`<a class="btn btn-primary" href="/dashboard" data-link>Buka dasbor</a>`
            : html`<a class="btn btn-primary" href="/signup" data-link>Buat akun</a>
                   <a class="btn btn-ghost" href="/knowledge" data-link>Jelajahi dulu</a>`}
        </div>
      </div>
    </section>
  `)
}

function contentCard(item) {
  return html`
    <article class="card">
      <div class="row-between" style="margin-bottom:.4rem">
        <span class="badge badge-plain">${item.topic}</span>
        ${reviewBadge(item.reviewStatus)}
      </div>
      <h3><a href="/knowledge/${item.slug}" data-link>${item.title}</a></h3>
      <p class="muted">${item.summary}</p>
      <div class="meta-line">
        <span>Diperbarui ${formatDate(item.publishedAt || item.reviewedAt)}</span>
        <span>v${item.version}</span>
      </div>
    </article>
  `
}

/* ------------------------------- About ------------------------------- */

async function aboutView({ root }) {
  root.innerHTML = toString(html`
    <div class="prose">
      ${pageHead({
        eyebrow: 'Tentang',
        title: 'Apa itu NURAVEN — dan apa yang belum',
        lead: 'Halaman ini menjelaskan ruang lingkup, batasan, dan status jujur proyek.',
      })}

      <section class="section">
        <h2>Ruang lingkup versi 1</h2>
        <p>NURAVEN adalah PWA (aplikasi web yang dapat dipasang) yang berfokus pada seluler untuk pembelajaran terstruktur dan persiapan perjalanan. Pengguna dapat membuat rencana belajar, checklist persiapan perjalanan, melacak progres, menulis jurnal refleksi pribadi, dan mengekspor data mereka.</p>
        <ul>
          <li>Perpustakaan materi dengan sumber, versi, dan status tinjauan.</li>
          <li>Rencana belajar dan checklist perjalanan pribadi.</li>
          <li>Jurnal refleksi pribadi (tidak pernah publik).</li>
          <li>Ekspor data dan penghapusan akun.</li>
          <li>Alur editorial untuk konten: draf → tinjauan → disetujui → diterbitkan.</li>
        </ul>
      </section>

      <section class="section">
        <h2>Yang tidak termasuk versi 1</h2>
        <ul>
          <li>Pemesanan tiket, hotel, atau paket perjalanan.</li>
          <li>Pembayaran atau langganan.</li>
          <li>Fatwa, penetapan hukum agama, atau nasihat keagamaan otoritatif — termasuk oleh AI.</li>
          <li>Nasihat visa, medis, atau keimigrasian.</li>
          <li>Pengumpulan paspor, dokumen identitas, kartu pembayaran, data kesehatan, atau lokasi presisi.</li>
          <li>Jurnal publik atau umpan sosial.</li>
        </ul>
      </section>

      <section class="section">
        <h2>Kebijakan tinjauan konten</h2>
        <p>Setiap materi memiliki status tinjauan. Materi bertanda <span class="badge badge-approved">Disetujui</span> telah melewati tinjauan editorial internal. Materi yang menyangkut topik keagamaan atau sensitif <strong>tidak diterbitkan</strong> sebelum ditinjau oleh reviewer manusia yang berkualifikasi, dengan sumber yang dicatat, tanggal tinjauan, dan jalur koreksi.</p>
        <div class="notice notice-info">
          <strong>Status saat ini</strong>
          <p>Belum ada reviewer keagamaan yang berkualifikasi yang tercatat untuk proyek ini. Karena itu, tidak ada materi keagamaan yang ditampilkan sebagai konten publik. Materi tersebut tersimpan sebagai draf di area admin.</p>
        </div>
      </section>

      <section class="section">
        <h2>Privasi</h2>
        <p>NURAVEN hanya mengumpulkan data yang diperlukan untuk fitur yang Anda minta: alamat email, nama tampilan opsional, dan konten yang Anda buat sendiri (rencana, checklist, jurnal). Jurnal tidak ditampilkan kepada administrator, tidak diindeks, dan tidak dimasukkan ke log.</p>
        <p>Anda dapat mengekspor seluruh data Anda dari halaman <a href="/settings" data-link>Pengaturan</a> dan menghapus akun beserta datanya.</p>
      </section>

      <section class="section">
        <h2>Status yang jujur</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Area</th><th>Status</th></tr></thead>
            <tbody>
              <tr><td>Posisi merek</td><td>Draf kerja</td></tr>
              <tr><td>Clearance merek dagang</td><td><span class="badge badge-needs_review">Belum diverifikasi</span></td></tr>
              <tr><td>Aplikasi &amp; API</td><td>Diimplementasikan; diuji di lingkungan lokal</td></tr>
              <tr><td>Konten keagamaan</td><td><span class="badge badge-needs_review">Menunggu tinjauan manusia</span></td></tr>
              <tr><td>Status peluncuran</td><td>Pratinjau — belum produksi</td></tr>
              <tr><td>Biaya</td><td>Prioritas Rp0; tier gratis Cloudflare</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="section">
        <h2>Kemitraan &amp; kepemilikan</h2>
        <p>NURAVEN adalah produk mandiri. Bisnis perjalanan keluarga tetap dimiliki dan dioperasikan secara terpisah; NURAVEN tidak mengklaim kepemilikan, dan kemitraan hanya berjalan berdasarkan perjanjian tertulis.</p>
      </section>

      <section class="section">
        <h2>Laporkan kesalahan atau sarankan koreksi</h2>
        <form id="feedback-form" class="panel stack" novalidate>
          <div class="field">
            <label class="field-label" for="fb-category">Kategori</label>
            <select id="fb-category" name="category">
              <option value="general">Umum</option>
              <option value="correction">Permintaan koreksi</option>
              <option value="content_error">Kesalahan konten</option>
              <option value="accessibility">Aksesibilitas</option>
              <option value="privacy">Privasi</option>
              <option value="other">Lainnya</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="fb-message">Pesan</label>
            <textarea id="fb-message" name="message" required minlength="5" maxlength="4000"
              placeholder="Jelaskan apa yang perlu diperbaiki. Jangan sertakan data pribadi atau dokumen sensitif."></textarea>
            <span class="hint">Jangan mencantumkan paspor, kartu pembayaran, atau data kesehatan.</span>
          </div>
          <div><button class="btn btn-primary" type="submit">Kirim masukan</button></div>
        </form>
      </section>
    </div>
  `)

  const form = root.querySelector('#feedback-form')
  form?.addEventListener('submit', async (e) => {
    e.preventDefault()
    const fd = new FormData(form)
    const btn = form.querySelector('button[type="submit"]')
    btn.disabled = true
    try {
      await api('/api/feedback', {
        method: 'POST',
        body: { category: fd.get('category') || 'general', message: String(fd.get('message') || '') },
      })
      form.reset()
      toast('Terima kasih. Masukan Anda sudah tercatat.')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      btn.disabled = false
    }
  })
}

/* ------------------------------- Knowledge ------------------------------- */

async function knowledgeListView({ root }) {
  const q = query()
  const search = q.q || ''
  const topic = q.topic || 'all'

  root.innerHTML = toString(html`
    ${pageHead({
      eyebrow: 'Perpustakaan',
      title: 'Pengetahuan',
      lead: 'Materi ringkas yang telah melewati tinjauan editorial internal. Setiap materi mencantumkan sumber dan status tinjauannya.',
    })}
    <div id="knowledge-filters" class="panel stack" style="margin-bottom:1.2rem">
      <div class="field" style="margin:0">
        <label class="field-label" for="knowledge-search">Cari materi</label>
        <input id="knowledge-search" type="search" name="q" value="${search}" placeholder="Misalnya: rencana, belajar, privasi" autocomplete="off" />
      </div>
      <div id="topic-pills" class="pill-row" role="group" aria-label="Filter topik"></div>
    </div>
    <div id="knowledge-results" aria-live="polite">${loadingBlock('Memuat materi…')}</div>
  `)

  const resultsHost = root.querySelector('#knowledge-results')
  const pillsHost = root.querySelector('#topic-pills')
  const searchInput = root.querySelector('#knowledge-search')

  let topics = []
  try {
    const data = await api('/api/content/topics')
    topics = data.topics || []
  } catch { topics = [] }

  function drawPills() {
    pillsHost.innerHTML = toString(html`
      <button type="button" class="pill" data-topic="all" aria-pressed="${topic === 'all'}">Semua</button>
      ${topics.map((t) => html`
        <button type="button" class="pill" data-topic="${t.topic}" aria-pressed="${topic === t.topic}">
          ${t.topic} (${t.count})
        </button>`)}
    `)
  }

  async function load(query, topicValue) {
    resultsHost.innerHTML = toString(loadingBlock('Memuat materi…'))
    try {
      const params = new URLSearchParams()
      if (query) params.set('q', query)
      if (topicValue && topicValue !== 'all') params.set('topic', topicValue)
      const data = await api(`/api/content${params.toString() ? `?${params}` : ''}`)
      const items = data.items || []
      resultsHost.innerHTML = toString(
        items.length === 0
          ? emptyState('Tidak ada materi yang cocok', 'Coba kata kunci lain atau pilih topik yang berbeda.')
          : html`<div class="grid grid-2">${items.map((item) => contentCard(item))}</div>`,
      )
    } catch (err) {
      resultsHost.innerHTML = toString(errorBlock(err.message))
    }
  }

  drawPills()
  await load(search, topic)

  let timer
  searchInput.addEventListener('input', () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const value = searchInput.value.trim()
      const url = new URL(location.href)
      if (value) url.searchParams.set('q', value)
      else url.searchParams.delete('q')
      history.replaceState({}, '', url)
      load(value, topic)
    }, 280)
  })

  pillsHost.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-topic]')
    if (!btn) return
    const value = btn.getAttribute('data-topic')
    const url = new URL(location.href)
    if (value === 'all') url.searchParams.delete('topic')
    else url.searchParams.set('topic', value)
    history.replaceState({}, '', url)
    drawPills()
    load(searchInput.value.trim(), value)
  })
}

async function knowledgeDetailView({ root, params }) {
  root.innerHTML = toString(loadingBlock('Memuat materi…'))
  let item
  try {
    const data = await api(`/api/content/${encodeURIComponent(params.slug)}`)
    item = data.item
  } catch (err) {
    root.innerHTML = toString(html`
      <div class="prose">
        ${pageHead({ eyebrow: 'Perpustakaan', title: 'Materi tidak tersedia', lead: 'Materi ini tidak ditemukan atau belum dipublikasikan.' })}
        <a class="btn btn-ghost" href="/knowledge" data-link>Kembali ke perpustakaan</a>
      </div>`)
    return
  }

  root.innerHTML = toString(html`
    <article class="prose knowledge-article">
      <p class="eyebrow">${item.topic}</p>
      <h1>${item.title}</h1>
      <p class="lead">${item.summary}</p>
      <div class="meta-line" style="margin-bottom:1.4rem">
        ${reviewBadge(item.reviewStatus)}
        <span>Ditinjau: ${item.reviewerName || '—'}</span>
        <span>Tanggal tinjauan: ${formatDate(item.reviewedAt)}</span>
        <span>Diterbitkan: ${formatDate(item.publishedAt)}</span>
        <span>Versi ${item.version}</span>
      </div>

      <div class="panel stack">
        ${paragraphs(item.body)}
      </div>

      <section class="section" aria-labelledby="sources-title">
        <h2 id="sources-title">Sumber &amp; referensi</h2>
        ${item.sourceRefs && item.sourceRefs.length > 0
          ? html`<ul>${item.sourceRefs.map((ref) => html`
              <li>${ref.url ? html`<a href="${ref.url}" rel="noopener noreferrer" target="_blank">${ref.label}</a>` : html`${ref.label}`}</li>`)}
            </ul>`
          : html`<p class="muted">Belum ada sumber eksternal yang dicantumkan untuk materi ini. Materi ini berupa ringkasan editorial umum.</p>`}
      </section>

      <section class="section">
        <div class="notice notice-info">
          <strong>Catatan penting</strong>
          <p>Materi ini bersifat edukasi umum dan bukan nasihat hukum, medis, keimigrasian, atau keagamaan yang otoritatif.
          Untuk hal yang mengikat, rujuk sumber resmi dan, bila perlu, tenaga ahli yang berkualifikasi.
          Kontak koreksi: ${item.correctionContact || 'lihat halaman Tentang'}.</p>
        </div>
      </section>

      <div class="row">
        <a class="btn btn-ghost" href="/knowledge" data-link>← Semua materi</a>
        ${currentUser()
          ? html`<a class="btn btn-primary" href="/learning" data-link>Buat rencana belajar</a>`
          : html`<a class="btn btn-primary" href="/signup" data-link>Buat akun untuk menyimpan rencana</a>`}
      </div>
    </article>
  `)
}

/* ------------------------------- Auth screens ------------------------------- */

function authShell({ title, lead, formHtml, footerHtml }) {
  return html`
    <section class="panel" style="max-width:460px;margin:1rem auto">
      <p class="eyebrow">Akun NURAVEN</p>
      <h1>${title}</h1>
      <p class="muted">${lead}</p>
      ${formHtml}
      <hr>
      <div class="muted" style="font-size:.92rem">${footerHtml}</div>
    </section>
  `
}

async function signInView({ root }) {
  const next = query().next || '/dashboard'
  root.innerHTML = toString(authShell({
    title: 'Masuk',
    lead: 'Masuk untuk membuka rencana, checklist, dan jurnal pribadi Anda.',
    formHtml: html`
      <form id="signin-form" novalidate>
        <div class="field">
          <label class="field-label" for="email">Email</label>
          <input id="email" name="email" type="email" autocomplete="email" required />
        </div>
        <div class="field">
          <label class="field-label" for="password">Kata sandi</label>
          <input id="password" name="password" type="password" autocomplete="current-password" required />
        </div>
        <div id="signin-error" role="alert"></div>
        <button class="btn btn-primary btn-block" type="submit">Masuk</button>
      </form>`,
    footerHtml: html`Belum punya akun? <a href="/signup" data-link>Buat akun</a>.`,
  }))

  const form = root.querySelector('#signin-form')
  const errorHost = root.querySelector('#signin-error')
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    errorHost.innerHTML = ''
    const fd = new FormData(form)
    const btn = form.querySelector('button[type="submit"]')
    btn.disabled = true
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: { email: String(fd.get('email') || ''), password: String(fd.get('password') || '') },
      })
      setUser(data.user)
      toast('Selamat datang kembali.')
      navigate(next)
    } catch (err) {
      errorHost.innerHTML = toString(html`<div class="notice notice-danger" role="alert"><p>${err.message}</p></div>`)
    } finally {
      btn.disabled = false
    }
  })
}

async function signUpView({ root }) {
  root.innerHTML = toString(authShell({
    title: 'Buat akun',
    lead: 'Akun diperlukan untuk menyimpan rencana, checklist, dan jurnal pribadi.',
    formHtml: html`
      <form id="signup-form" novalidate>
        <div class="field">
          <label class="field-label" for="displayName">Nama tampilan <span class="muted">(opsional)</span></label>
          <input id="displayName" name="displayName" type="text" autocomplete="nickname" maxlength="80" />
        </div>
        <div class="field">
          <label class="field-label" for="email">Email</label>
          <input id="email" name="email" type="email" autocomplete="email" required />
        </div>
        <div class="field">
          <label class="field-label" for="password">Kata sandi</label>
          <input id="password" name="password" type="password" autocomplete="new-password" required minlength="10" />
          <span class="hint">Minimal 10 karakter. Gunakan frasa sandi yang mudah Anda ingat.</span>
        </div>
        <div id="signup-error" role="alert"></div>
        <button class="btn btn-primary btn-block" type="submit">Buat akun</button>
      </form>`,
    footerHtml: html`
      Dengan membuat akun, Anda memahami bahwa ini adalah pratinjau. Jangan menyimpan dokumen sensitif (paspor, kartu pembayaran, data kesehatan) di NURAVEN.
      Sudah punya akun? <a href="/signin" data-link>Masuk</a>.`,
  }))

  const form = root.querySelector('#signup-form')
  const errorHost = root.querySelector('#signup-error')
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    errorHost.innerHTML = ''
    const fd = new FormData(form)
    const btn = form.querySelector('button[type="submit"]')
    btn.disabled = true
    try {
      const data = await api('/api/auth/register', {
        method: 'POST',
        body: {
          email: String(fd.get('email') || ''),
          password: String(fd.get('password') || ''),
          displayName: String(fd.get('displayName') || ''),
        },
      })
      setUser(data.user)
      toast('Akun berhasil dibuat.')
      navigate('/dashboard')
    } catch (err) {
      errorHost.innerHTML = toString(html`<div class="notice notice-danger" role="alert"><p>${err.message}</p></div>`)
    } finally {
      btn.disabled = false
    }
  })
}

export function registerPublicRoutes({ route }) {
  route('/', landingView)
  route('/about', aboutView)
  route('/knowledge', knowledgeListView)
  route('/knowledge/:slug', knowledgeDetailView)
  route('/signin', signInView)
  route('/signup', signUpView)
}
