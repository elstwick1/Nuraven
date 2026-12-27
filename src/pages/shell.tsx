/**
 * SPA shell. The app is a mobile-first PWA: this page is a thin, accessible
 * document that loads same-origin CSS and ES modules (CSP: script-src 'self').
 * All views are rendered client-side by /static/js/app.js after reading data
 * from the JSON API. Server-side authorization is enforced in the API only —
 * the UI is not a security boundary.
 */
export function shellHtml(options: { requestId: string }): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>NURAVEN — Faith, Knowledge &amp; Meaningful Journeys</title>
  <meta name="description" content="NURAVEN adalah ruang belajar dan persiapan perjalanan yang tenang dan privat: rencana belajar, checklist perjalanan, progres, dan jurnal refleksi pribadi." />
  <meta name="theme-color" content="#1f3d2b" />
  <meta name="robots" content="noindex" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <link rel="icon" href="/static/img/favicon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="/static/css/app.css" />
  <meta name="nuraven-request-id" content="${escapeAttr(options.requestId)}" />
</head>
<body>
  <a class="skip-link" href="#main">Lewati ke konten utama</a>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/" data-link aria-label="NURAVEN — beranda">
        <span class="brand-mark" aria-hidden="true"></span>
        <span class="brand-name">NURAVEN</span>
      </a>
      <button class="nav-toggle" id="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-nav">
        <span class="nav-toggle-bar" aria-hidden="true"></span>
        <span class="sr-only">Buka menu</span>
      </button>
      <nav id="primary-nav" class="primary-nav" aria-label="Navigasi utama">
        <a href="/knowledge" data-link>Pengetahuan</a>
        <a href="/journeys" data-link>Persiapan Perjalanan</a>
        <a href="/learning" data-link>Ruang Belajar</a>
        <a href="/about" data-link>Tentang</a>
        <span id="nav-auth"></span>
      </nav>
    </div>
  </header>

  <main id="main" tabindex="-1">
    <div id="app" class="container" aria-live="polite">
      <div class="loading-block" role="status">
        <span class="spinner" aria-hidden="true"></span>
        <span>Memuat NURAVEN…</span>
      </div>
      <noscript>
        <div class="notice notice-warn">
          <h2>JavaScript diperlukan</h2>
          <p>NURAVEN membutuhkan JavaScript untuk menampilkan ruang belajar pribadi. Anda tetap dapat membaca ringkasan proyek di <a href="/about">halaman Tentang</a>.</p>
        </div>
      </noscript>
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div>
        <p class="footer-brand">NURAVEN</p>
        <p class="footer-tagline">Faith, Knowledge &amp; Meaningful Journeys</p>
      </div>
      <nav aria-label="Tautan kaki" class="footer-links">
        <a href="/about" data-link>Tentang &amp; status</a>
        <a href="/knowledge" data-link>Perpustakaan</a>
        <a href="/settings" data-link>Privasi &amp; data</a>
      </nav>
      <p class="footer-note">
        NURAVEN adalah <strong>pratinjau</strong>. Menarik diri: tidak ada pemesanan, pembayaran, atau fatwa AI.
        Konten keagamaan baru diterbitkan setelah ditinjau reviewer manusia yang berkualifikasi.
      </p>
    </div>
  </footer>

  <div id="toast-region" class="toast-region" role="status" aria-live="polite" aria-atomic="false"></div>
  <script type="module" src="/static/js/app.js"></script>
</body>
</html>`
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
