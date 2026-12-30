// Run against production output, not development server or public editor vendor files.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync, statSync, readFileSync} from 'node:fs'
const dist = new URL('../dist/',import.meta.url)
const files = readdirSync(new URL('assets/',dist)).filter(name=>name.endsWith('.js'))
test('no generated application chunk exceeds 500 kB', () => {
  assert.ok(files.length > 0,'run the production build first')
  for(const file of files) {
    const size=statSync(new URL('assets/'+file,dist)).size
    assert.ok(size<=500000,file+' = '+size+' bytes')
  }
})
test('chart engine and renderer are separate and not preloaded from application entry', () => {
  for(const prefix of ['chart-engine-','chart-renderer-','analysis-']) assert.ok(files.some(x=>x.startsWith(prefix)),prefix)
  const html=readFileSync(new URL('index.html',dist),'utf8')
  assert.doesNotMatch(html, /<link[^>]*modulepreload[^>]*chart-(?:engine|renderer)/)
  assert.doesNotMatch(html,/tinymce(?:\.min)?\.js/)
})
