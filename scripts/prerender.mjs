// Compile the same page registry for Node and write a complete document for each URL.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { renderToString, renderToStaticMarkup } from 'react-dom/server'
import { build, loadEnv } from 'vite'

await build({
  logLevel: 'warn',
  build: {
    ssr: 'src/App.tsx',
    outDir: 'node_modules/.tmp/pages',
    copyPublicDir: false,
    rollupOptions: { output: { entryFileNames: 'pages.mjs', chunkFileNames: '[name]-[hash].mjs' } },
  },
})

const { getPage, paths } = await import('../node_modules/.tmp/pages/pages.mjs')
const template = await readFile('dist/index.html', 'utf8')
const { SITE_URL } = loadEnv('production', process.cwd(), 'SITE_URL')
const origin = new URL(SITE_URL || 'https://tryfieldworks.com').origin
const image = `${origin}/og.png`
const imageAlt = 'Fieldworks boxes on a conveyor belt, with one orange box among the gray ones.'

function pageMetadata(path, title, description) {
  const tags = {
    description,
    'og:type': 'website',
    'og:site_name': 'Fieldworks Engineering',
    'og:title': title,
    'og:description': description,
    'og:url': origin + path,
    'og:image': image,
    'og:image:type': 'image/png',
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': imageAlt,
    'twitter:card': 'summary_large_image',
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': image,
    'twitter:image:alt': imageAlt,
  }
  return Object.entries(tags)
    .map(([key, value]) => {
      const attribute = key.startsWith('og:') ? 'property' : 'name'
      return `<meta ${attribute}="${key}" content="${renderToStaticMarkup(value)}">`
    })
    .join('\n    ')
}

for (const path of paths) {
  const { title, description, content } = await getPage(path)
  const html = template
    .replace(/<title>.*?<\/title>/, () => `<title>${renderToStaticMarkup(title)}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/, () => pageMetadata(path, title, description))
    .replace('<div id="root"></div>', () => `<div id="root">${renderToString(content)}</div>`)
  const file = path === '/404' ? 'dist/404.html' : path === '/' ? 'dist/index.html' : `dist${path}/index.html`
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, html)
}
console.log(`Generated ${paths.length} HTML pages`)
