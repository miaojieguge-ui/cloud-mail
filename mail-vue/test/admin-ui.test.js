import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getAdminChartTheme } from '../src/utils/admin-chart-theme.js'

const read = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8')
const luminance = hex => {
  const [r,g,b] = hex.slice(1).match(/../g).map(x => Number.parseInt(x,16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4)
  return .2126*r + .7152*g + .0722*b
}
const contrast = (a,b) => (Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05)
test('dashboard text and axis labels have accessible contrast in both palettes', () => {
  for (const dark of [false,true]) {
    const theme = getAdminChartTheme(dark)
    assert.ok(contrast(theme.color,theme.background) >= 4.5)
    assert.ok(contrast(theme.axisColor,theme.background) >= 4.5)
    assert.ok(contrast(theme.primary,theme.background) >= 3)
    assert.equal(new Set(theme.palette).size,6)
    assert.notEqual(theme.primary,theme.secondary)
  }
})
test('system-settings navigation corresponds to all existing sections', () => {
  const src = read('views/sys-setting/index.vue')
  const cards = [...src.matchAll(/<div class="settings-card[^"]*" data-settings-section="([^"]+)"/g)].map(m=>m[1])
  const sectionIds = [...src.matchAll(/\{id: '([^']+)', (?:key|label):/g)].map(m=>m[1])
  assert.equal(cards.length,10)
  assert.deepEqual(cards,sectionIds)
  assert.match(src,/setScrollTop/)
})
test('the original account actions and permission guards remain present', () => {
  const src = read('layout/account/index.vue')
  for (const action of ['changeAccount','setAllReceive','copyAccount','openSetName','setAsTop','remove']) assert.match(src,new RegExp('@click(?:\\.stop)?="'+action+'\\('))
  assert.match(src, /v-perm="'account:add'"/)
  assert.match(src, /hasPerm\('account:delete'\)/)
  assert.match(src, /hasPerm\('email:send'\)/)
})
test('admin lists share the layout and toolbar styles', () => {
  for (const route of ['user','role','reg-key','all-email']) {
    assert.match(read('views/'+route+'/index.vue'), /cm-admin-panel/)
    assert.match(read('views/'+route+'/index.vue'), /cm-admin-heading/)
  }
})
