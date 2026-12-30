import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import en from '../src/i18n/en.js'
import zh from '../src/i18n/zh.js'

const src = new URL('../src/', import.meta.url)
const read = path => readFileSync(new URL(path, src), 'utf8')
function sourceFiles(dir) {
  return readdirSync(dir,{withFileTypes:true}).flatMap(entry => {
    const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''),dir)
    return entry.isDirectory() ? sourceFiles(url) : /\.(vue|js)$/.test(entry.name) ? [url] : []
  })
}
test('Chinese and English translation catalogs have identical keys and placeholders', () => {
  assert.deepEqual(Object.keys(zh).sort(),Object.keys(en).sort())
  const placeholders = s=>[...s.matchAll(/\{([\w]+)\}/g)].map(m=>m[1]).sort()
  for (const key of Object.keys(en)) {
    assert.ok(typeof en[key]==='string' && en[key].trim(),key)
    assert.ok(typeof zh[key]==='string' && zh[key].trim(),key)
    assert.deepEqual(placeholders(en[key]),placeholders(zh[key]),key)
  }
})
test('every statically referenced translation exists in both catalogs', () => {
  for (const file of sourceFiles(src)) {
    const content=readFileSync(file,'utf8')
    for(const [,key] of content.matchAll(/(?:\$t|\bt)\(\s*['"]([\w-]+)['"]/g)) {
      assert.ok(Object.hasOwn(en,key),key+' in '+file.pathname)
      assert.ok(Object.hasOwn(zh,key),key+' in '+file.pathname)
    }
  }
})
test('startup API timeout and explicit retry remain in place', () => {
  assert.match(read('init/init.js'),/startupRequest = \{timeout: 15000\}/)
  assert.match(read('init/init.js'),/websiteConfig\(startupRequest\)/)
  assert.match(read('init/init.js'),/loginUserInfo\(startupRequest\)/)
  assert.match(read('main.js'),/startup-error-title/)
  assert.match(read('main.js'),/retry\.addEventListener\('click', \(\) => location\.reload\(\)/)
  assert.match(read('init/init.js'),/if \(!localStorage\.getItem\('token'\)\) return null/)
})
test('mail list failure retry is explicit, not an automatic infinite scroll retry', () => {
  const source=read('components/email-scroll/index.vue')
  assert.match(source, /mail-list-error.*role="alert"/)
  assert.match(source, /!loading\.value && !loadError\.value/)
  assert.match(source, /if \(failedRefresh \|\| !emailList\.length\) refresh\(\)/)
  assert.match(source,/firstLoad\.value = false\s+followLoading\.value = false\s+loadError\.value = true/)
})
test('dashboard resize reuses instances and disposes on deactivation', () => {
  const source=read('views/analysis/index.vue')
  assert.match(source,/for \(const chart of \[senderPie, increaseLine, emailColumn, sendGauge\]\) chart\.resize\(\)/)
  assert.match(source,/if \(narrow !== pieNarrow\) createSenderPie\(\)/)
  assert.match(source,/onDeactivated\(\(\) => \{ active = false; disconnectCharts\(\) \}\)/)
  assert.match(source,/animation: !reducedMotion/)
})
