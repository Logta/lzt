// 公開するタグを確かめて、CHANGELOG のその版の節を出力する。
//   node scripts/release-notes.mjs v0.1.0
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const { version } = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
const changelog = readFileSync(resolve(root, '../../CHANGELOG.md'), 'utf8')
const [tag] = process.argv.slice(2)

const fail = message => {
  console.error(message)
  process.exit(1)
}

if (tag !== `v${version}`) fail(`タグ ${tag} と package.json の版 ${version} が違います`)

// 節の見出しは `## 0.1.0 (2027-01-01)`
const section = changelog
  .split(/^## /m)
  .slice(1)
  .find(text => text.split(/\s/, 1)[0] === version)
const notes = section?.slice(section.indexOf('\n')).trim()
if (!notes) fail(`CHANGELOG.md に ${version} の節が無いか、空です`)

console.log(notes)
