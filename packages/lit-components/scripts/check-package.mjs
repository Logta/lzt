// 公開する形のファイルを作り、中身を確かめる。先に `pnpm build` が要る。
// npm pack ではなく pnpm pack を使う。npm pack は catalog: の版を書き換えない。
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const dir = mkdtempSync(join(tmpdir(), 'lzt-package-'))
const problems = []

try {
  execFileSync('pnpm', ['pack', '--pack-destination', dir], { cwd: root, stdio: 'pipe' })
  const [tarball] = readdirSync(dir)
  const list = execFileSync('tar', ['-tzf', join(dir, tarball)], { encoding: 'utf8' })
  const files = list
    .trim()
    .split('\n')
    .map(file => file.replace(/^package\//, ''))
  const read = file => execFileSync('tar', ['-xzOf', join(dir, tarball), `package/${file}`], { encoding: 'utf8' })

  const manifest = read('package.json')
  const { name, private: isPrivate, license, repository, exports } = JSON.parse(manifest)
  if (name !== '@logta/lzt') problems.push(`名前が @logta/lzt ではない: ${name}`)
  if (isPrivate) problems.push('private になっている')
  if (!license || !repository) problems.push('license か repository が無い')
  if (/"(catalog|workspace):/.test(manifest)) problems.push('catalog: か workspace: が残っている')

  const targets = Object.values(exports).flatMap(target =>
    typeof target === 'string' ? target : Object.values(target)
  )
  for (const target of targets) {
    if (!files.includes(target.replace(/^\.\//, ''))) problems.push(`exports の指すファイルが無い: ${target}`)
  }

  if (!files.includes('README.md')) problems.push('README.md が無い。npm のページが空になる')

  // リポジトリのルートの本文と、パッケージのディレクトリの写しが食い違っていないか
  for (const file of [resolve(root, 'LICENSE'), resolve(root, '../../LICENSE')]) {
    if (!files.includes('LICENSE') || !existsSync(file) || read('LICENSE') !== readFileSync(file, 'utf8'))
      problems.push(`LICENSE が ${file} と違う`)
  }

  // 一緒に入れたコードの著作権表示。どのビルドにも Lit の一部が入る
  for (const [build, bundled] of [
    ['wc', '@lit/reactive-element'],
    ['react', '@lit/react'],
    ['bundle', '@zag-js/combobox']
  ]) {
    const file = `dist/${build}/third-party-licenses.md`
    if (!files.includes(file) || !read(file).includes(`## ${bundled} `))
      problems.push(`${file} に ${bundled} の著作権表示が無い`)
  }

  // Icon の図形。Lucide(ISC)の一部は Feather(MIT)から来ているので、両方の許諾文が要る
  for (const build of ['wc', 'bundle']) {
    const file = `dist/${build}/third-party-licenses.md`
    const notice = files.includes(file) ? read(file) : ''
    for (const text of ['## lucide ', 'Lucide Icons and Contributors', 'Cole Bemis']) {
      if (!notice.includes(text)) problems.push(`${file} に Lucide の「${text.trim()}」が無い`)
    }
  }

  // 型だけが、依存に無いパッケージを指していても、アプリでは黙って any になる
  for (const missing of ['@lit/react', 'lucide']) {
    const strays = files.filter(file => file.endsWith('.d.ts') && new RegExp(`['"]${missing}['"]`).test(read(file)))
    if (strays.length) problems.push(`依存に無い ${missing} を型が指している: ${strays.join(', ')}`)
  }

  const extra = files.filter(
    file => !file.startsWith('dist/') && !['package.json', 'LICENSE', 'README.md'].includes(file)
  )
  const maps = files.filter(file => file.endsWith('.map'))
  if (extra.length) problems.push(`配らないファイルがある: ${extra.slice(0, 5).join(', ')} など${extra.length}件`)
  if (maps.length) problems.push(`配らない src を指す .map がある: ${maps.length}件`)
  if (!problems.length) console.log(`${name}: ${files.length} 件のファイルを確かめました`)
} finally {
  rmSync(dir, { recursive: true })
}

if (problems.length) {
  console.error(problems.map(problem => `- ${problem}`).join('\n'))
  process.exitCode = 1
}
