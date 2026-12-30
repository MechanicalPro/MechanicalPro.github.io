import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'
process.env.NODE_ENV = 'production'
const { createElement } = await import('react')
const { renderToString } = await import('react-dom/server')

// Pre-render the initial tab. Media observers and event handlers attach on hydration.
await build({build:{ssr:'src/App.tsx',outDir:'.prerender',copyPublicDir:false,rollupOptions:{output:{entryFileNames:'portfolio.mjs'}}}})
const { default: App } = await import('./.prerender/portfolio.mjs')
const html = await readFile('dist/index.html','utf8')
const markup = renderToString(createElement(App))
await writeFile('dist/index.html',html.replace('<div id="root"></div>',()=>'<div id="root">'+markup+'</div>'))

