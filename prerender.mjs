import { build } from 'vite'
import { readdir, readFile, writeFile } from 'node:fs/promises'
process.env.NODE_ENV = 'production'

const isGitHubPages = process.env.GITHUB_ACTIONS === 'true' || process.env.GITHUB_CDN === '1'
if (isGitHubPages) {
  process.env.GITHUB_CDN = '1'
}

const { createElement } = await import('react')
const { renderToString } = await import('react-dom/server')

// Pre-render the initial tab. Media observers and event handlers attach on hydration.
await build({
  build: {
    ssr: 'src/App.tsx',
    outDir: '.prerender',
    copyPublicDir: false,
    rollupOptions: { output: { entryFileNames: 'portfolio.mjs' } },
  },
})
const { default: App } = await import('./.prerender/portfolio.mjs')
let html = await readFile('dist/index.html', 'utf8')
let markup = renderToString(createElement(App))

if (isGitHubPages) {
  const CDN = 'https://zex666.cloud'
  // 1. Rewrite render-blocking CSS & main JS bundle to EdgeOne CDN with instant local fallback
  html = html.replace(
    /<link rel="stylesheet" crossorigin href="\.\/assets\/([^"]+\.css)">/,
    (_, file) =>
      `<link rel="stylesheet" crossorigin href="${CDN}/assets/${file}" onerror="this.onerror=null;this.href='./assets/${file}'">`
  )
  html = html.replace(
    /<script type="module" crossorigin src="\.\/assets\/([^"]+\.js)"><\/script>/,
    (_, file) =>
      `<script>window.addEventListener('error',function(e){var t=e&&e.target;if(t&&t.tagName==='IMG'&&t.src&&t.src.indexOf('${CDN}/assets/')===0){window.__CDN_BROKEN__=true;t.src='./assets/'+t.src.slice('${CDN}/assets/'.length)}},true);</script>` +
      `<script type="module" crossorigin src="${CDN}/assets/${file}" onerror="window.__CDN_BROKEN__=true;import('./assets/${file}')"></script>`
  )
  // 2. Rewrite any SSR image preloads to EdgeOne CDN so browser never opens slow github.io image sockets
  markup = markup.replace(
    /<link rel="preload" as="image" href="\.\/assets\/([^"]+)"/g,
    `<link rel="preload" as="image" href="${CDN}/assets/$1"`
  )

  // 3. Accelerate 671 KB Three.js engine inside 3D model iframes with synchronous local fallback
  const modelDir = 'dist/assets/models'
  for (const name of await readdir(modelDir)) {
    if (!name.endsWith('.html')) continue
    const filePath = `${modelDir}/${name}`
    const modelHtml = await readFile(filePath, 'utf8')
    await writeFile(
      filePath,
      modelHtml.replace(
        '<script src="./three.min.js"></script>',
        `<script src="${CDN}/assets/models/three.min.js"></script><script>window.THREE||document.write('<script src="./three.min.js"><\\/script>');</script>`
      )
    )
  }
}

await writeFile(
  'dist/index.html',
  html.replace('<div id="root"></div>', () => '<div id="root">' + markup + '</div>')
)
