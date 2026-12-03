import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, acc)
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) acc.push(full)
  }
  return acc
}

function scan(files, needles) {
  const hits = []
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8')
    for (const needle of needles) {
      if (needle.re.test(text)) {
        hits.push(`${path.relative(root, file)} :: ${needle.name}`)
      }
    }
  }
  return hits
}

const domainFiles = walk(path.join(root, 'src/domain'))
const uiFiles = walk(path.join(root, 'src/ui'))

const domainHits = scan(domainFiles, [
  { name: 'react', re: /from\s+['"]react['"]/ },
  { name: 'react-dom', re: /from\s+['"]react-dom['"]/ },
  { name: 'localStorage', re: /localStorage/ },
  { name: 'indexedDB', re: /indexedDB/i },
  { name: 'Date.now', re: /Date\.now\s*\(/ },
  { name: 'document', re: /\bdocument\b/ },
  { name: 'window', re: /\bwindow\b/ },
  { name: 'layer import', re: /from\s+['"][^'"]*(?:\/data\/|\/ui\/|\/repositories\/)/ },
])

const uiHits = scan(uiFiles, [
  { name: 'localStorage', re: /localStorage/ },
  { name: 'indexedDB', re: /indexedDB/i },
  { name: 'net formula', re: /totalCarbs\s*-\s*fiber/ },
  { name: 'times nine', re: /\*\s*9\b/ },
])

console.log(`domain files: ${domainFiles.length}`)
console.log(`domain hits: ${domainHits.length}`)
for (const hit of domainHits) console.log(`  ${hit}`)
console.log(`ui files: ${uiFiles.length}`)
console.log(`ui hits: ${uiHits.length}`)
for (const hit of uiHits) console.log(`  ${hit}`)

if (domainHits.length > 0 || uiHits.length > 0) process.exit(1)
