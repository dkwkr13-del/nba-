import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
const html = await readFile('dist/offline/index.html', 'utf8')
assert(html.includes('COURTSIDE'))
assert(
  !/<script[^>]*\ssrc=|<link[^>]*rel="stylesheet"/i.test(html),
  '외부 스크립트 또는 스타일 의존성이 남아 있습니다.',
)
await mkdir('../play', { recursive: true })
await writeFile('../play/COURTSIDE.html', html)
console.log('play/COURTSIDE.html · SHA-256 ' + createHash('sha256').update(html).digest('hex'))
