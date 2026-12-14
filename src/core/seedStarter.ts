import type { ProjectFile } from './types'
import { uid } from './uid'

const INDEX_HTML = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ProjectLab Starter</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <header class="hero">
    <h1>سلام، ProjectLab</h1>
    <p>این یک صفحه شروع ساده است. آن را ویرایش کنید.</p>
  </header>
  <main>
    <section>
      <h2>قدم بعدی</h2>
      <ul>
        <li>متن و استایل را عوض کنید</li>
        <li>صفحه جدید بسازید</li>
        <li>پیش‌نمایش را در تب Preview ببینید</li>
      </ul>
    </section>
  </main>
  <script src="main.js"></script>
</body>
</html>
`

const STYLES_CSS = `*,
*::before,
*::after {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif;
  line-height: 1.6;
  color: #0f172a;
  background: #f8fafc;
}

.hero {
  padding: 3rem 1.5rem;
  background: linear-gradient(135deg, #1d4ed8, #7c3aed);
  color: #fff;
  text-align: center;
}

.hero h1 {
  margin: 0 0 0.5rem;
  font-size: 2rem;
}

main {
  max-width: 720px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}

ul {
  padding-inline-start: 1.25rem;
}
`

const MAIN_JS = `document.addEventListener('DOMContentLoaded', () => {
  console.log('ProjectLab starter ready');
});
`

export function buildStarterFiles(): ProjectFile[] {
  const now = new Date().toISOString()
  return [
    {
      id: uid('file'),
      path: 'index.html',
      kind: 'file',
      content: INDEX_HTML,
      updatedAt: now,
    },
    {
      id: uid('file'),
      path: 'styles.css',
      kind: 'file',
      content: STYLES_CSS,
      updatedAt: now,
    },
    {
      id: uid('file'),
      path: 'main.js',
      kind: 'file',
      content: MAIN_JS,
      updatedAt: now,
    },
  ]
}
