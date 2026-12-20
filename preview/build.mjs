// Run from the project root with node preview/build.mjs. Keep this separate from the desktop build.
import {build} from 'vite'
import {writeFile} from 'node:fs/promises'
for (const [input,filename,title] of [['preview/main.js','Atlantasy-formtabell.html','Atlantasy · Ligaoversikt'],['preview/intros.js','Atlantasy-oppstart.html','Atlantasy · Oppstart']]) {
const {output} = await build({
  publicDir: false,
  build: {
    write: false, assetsInlineLimit: 1000000, cssCodeSplit: false,
    rollupOptions: {input, output:{format:'iife', inlineDynamicImports:true}}
  }
})
const script = output.find(x=>x.type==='chunk').code.replaceAll('</script', '<\\/script')
const css = output.find(x=>x.fileName.endsWith('.css')).source
await writeFile(filename, `<!doctype html><html lang="nb">
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><style>${css}</style>
<body><div id="app"></div><script>${script}</script></body></html>`)
}
