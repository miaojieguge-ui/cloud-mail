import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mailboxFromRoute, hasSelectedMessage, clampMailboxWidth} from '../src/utils/mailbox-layout.js'

test('maps list and detail routes to their mailbox', () => {
  assert.equal(mailboxFromRoute({name:'email'}),'inbox')
  assert.equal(mailboxFromRoute({name:'send'}),'sent')
  assert.equal(mailboxFromRoute({name:'star'}),'starred')
  assert.equal(mailboxFromRoute({name:'all-email'}),'all-mail')
  assert.equal(mailboxFromRoute({name:'content',params:{mailbox:'sent'}}),'sent')
  assert.equal(mailboxFromRoute({name:'content',params:{mailbox:'unknown'}}),null)
  assert.equal(mailboxFromRoute({name:'settings'}),null)
})
test('selection must match mailbox and authenticated owner', () => {
  const selection = {email:{emailId:12},mailbox:'inbox',owner:'one@example.test'}
  assert.equal(hasSelectedMessage(selection,'inbox','one@example.test'),true)
  assert.equal(hasSelectedMessage(selection,'starred','one@example.test'),false)
  assert.equal(hasSelectedMessage(selection,'inbox','two@example.test'),false)
  assert.equal(hasSelectedMessage(selection,'inbox',''),false)
  assert.equal(hasSelectedMessage({email:null},'inbox','one@example.test'),false)
})
test('split panel bounds adapt to available width', () => {
  assert.equal(clampMailboxWidth(50,1100),270)
  assert.equal(clampMailboxWidth(2000,1100),528)
  assert.equal(clampMailboxWidth(450,650),312)
  assert.equal(clampMailboxWidth('invalid',1000),360)
  assert.equal(clampMailboxWidth(360,2000),360)
})
