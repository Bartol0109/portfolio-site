import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)))
const pdfName = 'Bartol-Barac-CV.pdf'
const src = path.join(root, pdfName)
const dist = path.join(root, 'dist')

if (!fs.existsSync(src)) {
  console.error(`Missing ${pdfName}`)
  process.exit(1)
}

fs.mkdirSync(dist, { recursive: true })
fs.copyFileSync(src, path.join(dist, pdfName))
console.log(`Shipped ${pdfName} to dist/`)
