// Compile the same page registry for Node and write a complete document for each URL.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { renderToString, renderToStaticMarkup } from 'react-dom/server'
import { build } from 'vite'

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
for (const path of paths) {
  const { title, description, content } = await getPage(path)
  const html = template
    .replace(/<title>.*?<\/title>/, () => `<title>${renderToStaticMarkup(title)}</title>`)
    .replace(
      /<meta\s+name="description"[^>]*>/,
      () => `<meta name="description" content="${renderToStaticMarkup(description)}">`,
    )
    .replace('<div id="root"></div>', () => `<div id="root">${renderToString(content)}</div>`)
  const file = path === '/404' ? 'dist/404.html' : path === '/' ? 'dist/index.html' : `dist${path}/index.html`
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, html)
}
console.log(`Generated ${paths.length} HTML pages`)
