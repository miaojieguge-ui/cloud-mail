import {test} from 'node:test'
import assert from 'node:assert/strict'
import {copyComposeForm, hasMessageBody, hasDraftContents, composeFingerprint, normalizeFingerprintContent, escapeMailText, quotePlainText, draftMatches, canPreviewAttachment} from '../src/utils/compose-draft.js'

test('save / send snapshot copies nested recipients and attachments without draft list metadata', () => {
  const original = {receiveEmail:['a@example.test'], ccEmail:['b@example.test'], attachments:[{filename:'a.png',content:'AAA',size:3,contentType:'image/png',uiOnly:true}], draftId:4, createTime:'today', attachmentCount:1}
  const snapshot = copyComposeForm(original)
  assert.equal(snapshot.draftId,4)
  assert.equal(snapshot.createTime,undefined)
  assert.equal(snapshot.attachmentCount,undefined)
  assert.equal(snapshot.attachments[0].uiOnly,undefined)
  original.receiveEmail.push('c@example.test')
  original.attachments[0].filename='changed'
  assert.deepEqual(snapshot.receiveEmail,['a@example.test'])
  assert.equal(snapshot.attachments[0].filename,'a.png')
})

test('empty TinyMCE paragraphs are not message content but images and text are', () => {
  assert.equal(hasMessageBody('<div><br></div><p>&nbsp;</p>'),false)
  assert.equal(hasMessageBody('<p>hello</p>'),true)
  assert.equal(hasMessageBody('<img src="data:image/png;base64,abc">'),true)
  assert.equal(hasMessageBody('<table><tr><td></td></tr></table>'),true)
})
test('attachments-only and CC-only drafts count as content', () => {
  assert.equal(hasDraftContents({attachments:[{filename:'test.pdf'}]}),true)
  assert.equal(hasDraftContents({ccEmail:['a@example.test']}),true)
  assert.equal(hasDraftContents({content:'<p>&nbsp;</p>'}),false)
})
test('fingerprint detects recipient and attachment edits, ignores derived and local IDs', () => {
  const snapshot = {subject:'Hi',content:'<p>Text</p>',text:'Text',draftId:4,receiveEmail:['a@example.test']}
  assert.equal(composeFingerprint(snapshot),composeFingerprint({...snapshot,text:'Derived',draftId:8}))
  assert.notEqual(composeFingerprint(snapshot),composeFingerprint({...snapshot,ccEmail:['a@example.test']}))
  assert.notEqual(composeFingerprint(snapshot),composeFingerprint({...snapshot,attachments:[{filename:'x',size:1}]}))
  const attachment = {filename:'x',size:1,content:'aa'}
  const withAttachment = {...snapshot,attachments:[attachment]}
  const before = composeFingerprint(withAttachment)
  assert.equal(composeFingerprint(withAttachment),before)
  attachment.content = 'bb'
  assert.notEqual(composeFingerprint(withAttachment),before)
})
test('quoted metadata and plaintext cannot inject markup', () => {
  assert.equal(escapeMailText('<img x="y">&'), '&lt;img x=&quot;y&quot;&gt;&amp;')
  assert.match(quotePlainText('</pre><script>bad</script>'),/&lt;\/pre&gt;&lt;script&gt;bad/)
  assert.doesNotMatch(quotePlainText('<script>bad</script>'),/<script>/)
})
test('local draft search is case-insensitive across recipient, sender, subject and text', () => {
  const draft = {subject:'Product collaboration',receiveEmail:['amy@example.test'],text:'Sample shipment'}
  assert.equal(draftMatches(draft,' COLLABORATION '),true)
  assert.equal(draftMatches(draft,'amy@'),true)
  assert.equal(draftMatches(draft,'SHIPMENT'),true)
  assert.equal(draftMatches(draft,'missing'),false)
})
test('attachment preview accepts common raster images, not active HTML or SVG', () => {
  assert.equal(canPreviewAttachment({contentType:'image/png'}),true)
  assert.equal(canPreviewAttachment({contentType:'image/svg+xml'}),false)
  assert.equal(canPreviewAttachment({contentType:'text/html'}),false)
})

test('programmatic HTML normalization does not mark pristine replies as edited or hide changed recipients', () => {
  const form = {content:'<div><br></div>',receiveEmail:['a@example.test']}
  const original = composeFingerprint(form)
  const normalized = normalizeFingerprintContent(original,form.content,'<div>&nbsp;</div>')
  assert.equal(normalized,composeFingerprint({...form,content:'<div>&nbsp;</div>'}))
  assert.notEqual(normalized,composeFingerprint({...form,content:'<div>&nbsp;</div>',receiveEmail:['b@example.test']}))
  assert.equal(normalizeFingerprintContent(original,'wrong','other'),original)
})
