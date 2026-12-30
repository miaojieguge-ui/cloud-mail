<template>
  <div class="send" v-show="show" role="dialog" aria-modal="true" :aria-label="composeTitle" @click.self="close">
    <div class="write-box">
      <div class="compose-header">
        <div class="compose-heading">
          <div class="compose-symbol"><Icon icon="lucide:mail" width="21" height="21"/></div>
          <div><h2>{{ composeTitle }}</h2><div class="compose-sender"><span>{{ t('sender') }} ·</span> <strong>{{ form.name }}</strong> <span>{{ form.sendEmail }}</span></div></div>
        </div>
        <div class="compose-header-actions">
          <button class="compose-icon" type="button" :disabled="busy" :title="t('closePanel')" :aria-label="t('closePanel')" @click="close"><Icon icon="lucide:x" width="22" height="22"/></button>
        </div>
      </div>
      <div class="container" :inert="sending || saving">
        <div class="address-fields">
          <el-input-tag :aria-label="t('recipient')" @add-tag="addTagChange" tag-type="primary" @input="value => updateSuggest('receive', value)" size="large" v-model="form.receiveEmail" >
            <template #prefix>
              <div class="item-title" >{{ $t('recipient') }}</div>
              <el-select
                  ref="mySelect"
                  class="write-select"
                  popper-class="write-select"
                  :show-arrow="false"
                  :no-match-text="' '"
                  :no-data-text="' '"
                  @visible-change="status => suggestStatusChange('receive', status)"
                  @change="value => suggestChange('receive', value)"
              >
                <el-option
                    v-for="item in selectRecipientList"
                    :key="item"
                    :label="item"
                    :value="item"
                    style="color: #999896;"
                />
              </el-select>
            </template>
            <template #suffix>
              <div class="address-actions">
                <button type="button" class="address-toggle" v-if="form.manyType !== 'divide' && !showCc" @click.stop="openCc">{{ t('cc') }}</button>
                <button type="button" class="address-toggle" v-if="form.manyType !== 'divide' && !showBcc" @click.stop="openBcc">{{ t('bcc') }}</button>
                <button class="compose-icon small" type="button" :aria-label="t('recentContacts')" :title="t('recentContacts')" @click.stop="openContacts('receive')"><Icon icon="lucide:user-plus" width="18"/></button>
              </div>
            </template>
          </el-input-tag>
          <el-input-tag :aria-label="t('cc')" v-if="form.manyType !== 'divide' && showCc" ref="ccInputRef" tag-type="primary" size="large" v-model="form.ccEmail" @input="value => updateSuggest('cc', value)" @add-tag="addCcTag">
            <template #prefix>
              <div class="item-title">{{ $t('cc') }}</div>
              <el-select
                  ref="ccSelectRef"
                  class="write-select"
                  popper-class="write-select"
                  :show-arrow="false"
                  :no-match-text="' '"
                  :no-data-text="' '"
                  @visible-change="status => suggestStatusChange('cc', status)"
                  @change="value => suggestChange('cc', value)"
              >
                <el-option
                    v-for="item in ccSuggestList"
                    :key="item"
                    :label="item"
                    :value="item"
                    style="color: #999896;"
                />
              </el-select>
            </template>
            <template #suffix>
              <div class="address-actions">
                <button class="compose-icon small" type="button" :aria-label="t('recentContacts')" :title="t('recentContacts')" @click.stop="openContacts('cc')"><Icon icon="lucide:user-plus" width="18"/></button>
              </div>
            </template>
          </el-input-tag>
          <el-input-tag :aria-label="t('bcc')" v-if="form.manyType !== 'divide' && showBcc" ref="bccInputRef" tag-type="primary" size="large" v-model="form.bccEmail" @input="value => updateSuggest('bcc', value)" @add-tag="addBccTag">
            <template #prefix>
              <div class="item-title">{{ $t('bcc') }}</div>
              <el-select
                  ref="bccSelectRef"
                  class="write-select"
                  popper-class="write-select"
                  :show-arrow="false"
                  :no-match-text="' '"
                  :no-data-text="' '"
                  @visible-change="status => suggestStatusChange('bcc', status)"
                  @change="value => suggestChange('bcc', value)"
              >
                <el-option
                    v-for="item in bccSuggestList"
                    :key="item"
                    :label="item"
                    :value="item"
                    style="color: #999896;"
                />
              </el-select>
            </template>
            <template #suffix>
              <div class="address-actions">
                <button class="compose-icon small" type="button" :aria-label="t('recentContacts')" :title="t('recentContacts')" @click.stop="openContacts('bcc')"><Icon icon="lucide:user-plus" width="18"/></button>
              </div>
            </template>
          </el-input-tag>
        </div>
        <div class="subject-row">
          <label for="compose-subject">{{ t('subject') }}</label>
          <el-input id="compose-subject" v-model="form.subject" :aria-label="t('subject')" :placeholder="t('subjectInputDesc')" size="large" @focus="hideEmptyCcBcc" />
        </div>
        <div class="compose-editor">
          <tinyEditor :active="show" :def-value="form.content" ref="editor" @change="change" @normalized="adoptNormalizedContent" @focus="focusChange" @ready="editorReady = $event" />
        </div>
        <div class="attachment-zone" :class="{ 'is-dragging': draggingAttachments }" @dragover.prevent="draggingAttachments = true" @dragleave.self="draggingAttachments = false" @drop.prevent="dropFiles">
          <div v-if="form.attachments.length" class="attachment-heading"><strong>{{ t('attachments') }} · {{ form.attachments.length }}</strong><span>{{ formatBytes(totalAttachmentBytes) }}</span></div>
          <div v-if="form.attachments.length" class="att-list">
            <div class="att-item" v-for="(item,index) in form.attachments" :key="index">
              <Icon v-bind="getIconByName(item.filename)" class="attachment-file-icon" />
              <div class="attachment-details"><span :title="item.filename">{{ item.filename }}</span><small>{{ formatBytes(item.size) }}</small></div>
              <button v-if="canPreviewAttachment(item)" class="compose-icon small" type="button" :title="t('preview')" :aria-label="t('preview') + ' ' + item.filename" @click="previewAttachment(item)"><Icon icon="lucide:eye" width="16"/></button>
              <button class="compose-icon small" type="button" :title="t('downloadAttachment')" :aria-label="t('downloadAttachment') + ' ' + item.filename" @click="downloadAttachment(item)"><Icon icon="lucide:download" width="16"/></button>
              <button class="compose-icon small" type="button" :title="t('delete')" :aria-label="t('delete') + ' ' + item.filename" @click="delAtt(index)"><Icon icon="lucide:x" width="17"/></button>
            </div>
          </div>
          <div class="attachment-add-row">
            <button class="attachment-button" type="button" :disabled="busy" @click="chooseFile"><Icon icon="lucide:paperclip" width="18"/> {{ t('addAttachment') }}</button>
            <span v-if="readingAttachments" role="status">{{ t('readingAttachments') }}</span>
            <span v-else class="drop-hint">{{ t('dropAttachments') }}</span>
            <input ref="fileInput" type="file" multiple hidden @change="fileChanged"/>
          </div>
        </div>
        <div class="compose-footer">
          <div class="compose-send-actions">
            <el-dropdown split-button type="primary" trigger="click" :disabled="busy || !editorReady" @click="sendEmail" @command="selectSendMode">
              {{ sendButtonLabel }}
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="together">{{ togetherSendLabel }}</el-dropdown-item>
                  <el-dropdown-item command="divide">{{ separateSendLabel }}</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <el-button :disabled="busy" :loading="saving" @click="saveCurrentDraft">{{ t('saveDraft') }}</el-button>
            <button type="button" class="compose-icon" :disabled="busy" :title="t('clear')" :aria-label="t('clear')" @click="clearContent"><Icon icon="lucide:eraser" width="19" /></button>
          </div>
          <span class="compose-status" role="status">{{ draftStatus }}</span>
        </div>
      </div>
      <div v-if="sending || saving" class="compose-progress" role="status">
        <el-progress v-if="sending" :percentage="percent" :stroke-width="5" />
        <span>{{ sending ? t('sending') : t('savingDraft') }}</span>
      </div>
    </div>
    <el-dialog v-model="previewOpen" :title="previewName" append-to-body @closed="releasePreview" class="compose-preview-dialog">
      <img v-if="previewUrl" class="attachment-preview-image" :src="previewUrl" :alt="previewName" />
    </el-dialog>
    <el-dialog top="10vh" v-model="showContacts" @closed="clearSelectContact" :title="t('recentContacts')">
      <el-table class="contacts-table" ref="contactsTabRef" row-key="email" :data="contacts" style="height: 445px" @row-click="toggleContactRow">
        <el-table-column type="selection" width="32" />
        <el-table-column property="email" :label="t('emailAccount')" >
          <template #default="props">
            <div class="email-row">{{ props.row.email }}</div>
          </template>
        </el-table-column>
        <el-table-column width="55" label="" >
          <template #default>
            <div style="display: flex;">
              <Icon icon="mage:user" style="color: var(--el-text-color-primary)" width="22" height="22" color="#606266" />
            </div>
          </template>
        </el-table-column>
      </el-table>
      <div class="contacts-bottom">
        <el-button type="default" @click="deleteContact">{{t('clear')}}</el-button>
        <el-button type="primary" @click="chooseContact">{{t('selectContacts')}}</el-button>
      </div>
    </el-dialog>
  </div>
</template>
<script setup>
import tinyEditor from '@/components/tiny-editor/index.vue'
import {nextTick, onMounted, onUnmounted, reactive, ref, computed, watch} from "vue";
import {Icon} from "@iconify/vue";
import {useUserStore} from "@/store/user.js";
import {useUiStore} from "@/store/ui.js";
import {emailSend} from "@/request/email.js";
import {isEmail} from "@/utils/verify-utils.js";
import {useAccountStore} from "@/store/account.js";
import {useEmailStore} from "@/store/email.js";
import {fileToBase64, formatBytes} from "@/utils/file-utils.js";
import {getIconByName} from "@/utils/icon-utils.js";
import {toOssDomain} from "@/utils/convert.js";
import {formatDetailDate} from "@/utils/day.js";
import {useSettingStore} from "@/store/setting.js";
import {userDraftStore} from "@/store/draft.js";
import {useWriterStore} from "@/store/writer.js";
import {useI18n} from "vue-i18n";
import router from "@/router/index.js";
import {ElMessageBox} from "element-plus";
import {copyComposeForm, hasMessageBody, hasDraftContents, composeFingerprint, normalizeFingerprintContent, escapeMailText, quotePlainText, canPreviewAttachment} from "@/utils/compose-draft.js";

defineExpose({
  open,
  openReply,
  openForward,
  openDraft
})

const {t} = useI18n()
const writerStore = useWriterStore();
const draftStore = userDraftStore()
const settingStore = useSettingStore()
const emailStore = useEmailStore();
const accountStore = useAccountStore()
const editor = ref({})
const userStore = useUserStore();
const uiStore = useUiStore();
const show = ref(false);
const percent = ref(0)
const sending = ref(false)
const saving = ref(false)
const editorReady = ref(false)
const readingAttachments = ref(false)
const draggingAttachments = ref(false)
const fileInput = ref(null)
const previewOpen = ref(false)
const previewName = ref('')
const previewUrl = ref('')
const baseline = ref('')
const savedFingerprint = ref('')
const busy = computed(() => sending.value || saving.value || readingAttachments.value)
let closing = false
let previousFocus = null
watch(show, open => {
  uiStore.composerOpen = open
  if (!open) nextTick(() => previousFocus?.isConnected && previousFocus.focus())
})
const contactsTabRef = ref({})
const showContacts = ref(false)
const contactTarget = ref('receive')
const showCc = ref(false)
const showBcc = ref(false)
const ccInputRef = ref()
const bccInputRef = ref()
const mySelect = ref()
const ccSelectRef = ref()
const bccSelectRef = ref()
const suggestOpen = { receive: false, cc: false, bcc: false }
const form = reactive({
  sendEmail: '',
  receiveEmail: [],
  ccEmail: [],
  bccEmail: [],
  accountId: -1,
  name: '',
  subject: '',
  content: '',
  sendType: '',
  manyType: 'together',
  text: '',
  emailId: 0,
  attachments: [],
  draftId: null,
})

const selectRecipientList = ref([])
const ccSuggestList = ref([])
const bccSuggestList = ref([])
const suggestListMap = { receive: selectRecipientList, cc: ccSuggestList, bcc: bccSuggestList }
const suggestSelectMap = { receive: mySelect, cc: ccSelectRef, bcc: bccSelectRef }
const suggestFieldMap = { receive: 'receiveEmail', cc: 'ccEmail', bcc: 'bccEmail' }

const contacts = computed(() => writerStore.sendRecipientRecord.map(item => ({email: item})))
const togetherSendLabel = computed(() => {
  if (form.sendType === 'reply') return t('reply')
  if (form.sendType === 'forward') return t('forward')
  return t('send')
})
const separateSendLabel = computed(() => {
  if (form.sendType === 'reply') return t('separateReply')
  if (form.sendType === 'forward') return t('separateForward')
  return t('separateSend')
})
const sendButtonLabel = computed(() => {
  if (form.manyType === 'divide') return separateSendLabel.value
  return togetherSendLabel.value
})

const composeTitle = computed(() => form.sendType === 'reply' ? t('reply') : form.sendType === 'forward' ? t('forward') : t('compose'))
const totalAttachmentBytes = computed(() => form.attachments.reduce((sum, item) => sum + Number(item.size || 0), 0))
const draftStatus = computed(() => {
  if (saving.value) return t('savingDraft')
  if (form.draftId != null && savedFingerprint.value === composeFingerprint(form)) return t('draftSaved')
  if (hasDraftContents(form) && baseline.value !== composeFingerprint(form)) return t('draftUnsaved')
  return ''
})

function clearCcBcc() {
  form.ccEmail = []
  form.bccEmail = []
  showCc.value = false
  showBcc.value = false
}

async function selectSendMode(mode) {
  if (busy.value || mode === form.manyType) return
  if (mode === 'divide' && (form.ccEmail.length || form.bccEmail.length)) {
    try {
      await ElMessageBox.confirm(t('divideCcWarning'),{confirmButtonText:t('confirm'),cancelButtonText:t('cancel'),type:'warning'})
    } catch { return }
  }
  form.manyType = mode
  if (mode === 'divide') clearCcBcc()
}

function targetAddressKey() {
  if (contactTarget.value === 'cc') return 'ccEmail'
  if (contactTarget.value === 'bcc') return 'bccEmail'
  return 'receiveEmail'
}

function openContacts(target = 'receive') {
  contactTarget.value = target
  showContacts.value = true
  nextTick(() => {
    form[targetAddressKey()].forEach(item => {
      if (writerStore.sendRecipientRecord.includes(item)) {
        contactsTabRef.value.toggleRowSelection({email: item});
      }
    })
  })
}

function deleteContact() {
  ElMessageBox.confirm(t('confirmDeletionOfContacts'), {
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
    type: 'warning'
  }).then(() => {
    const contactList = contactsTabRef.value.getSelectionRows().map(item => item.email);
    const key = targetAddressKey()
    form[key] = form[key].filter(item => !contactList.includes(item));
    writerStore.sendRecipientRecord = writerStore.sendRecipientRecord.filter(item => !contactList.includes(item));
  })
}

function chooseContact() {

  const contactList = contactsTabRef.value.getSelectionRows().map(item => item.email);
  const key = targetAddressKey()
  contactList.forEach(item => {
    if (!form[key].includes(item)) {
      form[key].push(item);
    }
  })

  form[key] = form[key].filter(item => {
    return contactList.includes(item) || !writerStore.sendRecipientRecord.includes(item);
  });

  showContacts.value = false
}

function clearSelectContact() {
  contactsTabRef.value.clearSelection();
}

function toggleContactRow(row, column) {
  if (column?.type === 'selection') return
  contactsTabRef.value.toggleRowSelection(row)
}

function toggleSuggest(target) {
  suggestSelectMap[target].value?.toggleMenu()
}

function suggestStatusChange(target, status) {
  suggestOpen[target] = status
}

function suggestChange(target, value) {
  const list = form[suggestFieldMap[target]]
  if (value && !list.includes(value)) list.push(value)
}

function updateSuggest(target, value) {
  const field = suggestFieldMap[target]
  const list = writerStore.sendRecipientRecord.filter(item => value && !form[field].includes(item) && item.startsWith(value)).slice(0, 10)
  suggestListMap[target].value = list

  if (!suggestOpen[target] && list.length > 0) {
    toggleSuggest(target)
  }

  if (suggestOpen[target] && list.length === 0) {
    toggleSuggest(target)
  }
}

function closeOpenSuggest() {
  for (const target of ['receive', 'cc', 'bcc']) {
    if (suggestOpen[target]) toggleSuggest(target)
  }
}

function addAddressTag(list, val) {
  const emails = Array.from(new Set(
      String(val).split(/[,，;；\s]+/).map(item => item.trim()).filter(item => item)
  ));

  list.splice(list.length - 1, 1)

  let has = false
  emails.forEach(email => {
    if (isEmail(email) && !list.includes(email)) {
      list.push(email)
      has = true
    } else if (!isEmail(email)) {
      ElMessage({message:t('invalidRecipient') + ': ' + email, type:'warning', plain:true})
    }
  })
  return has
}

function addTagChange(val) {
  if (addAddressTag(form.receiveEmail, val) && suggestOpen.receive) toggleSuggest('receive')
}

function addCcTag(val) {
  if (addAddressTag(form.ccEmail, val) && suggestOpen.cc) toggleSuggest('cc')
}

function addBccTag(val) {
  if (addAddressTag(form.bccEmail, val) && suggestOpen.bcc) toggleSuggest('bcc')
}

function openCc() {
  showCc.value = true
  nextTick(() => ccInputRef.value?.focus?.())
}

function openBcc() {
  showBcc.value = true
  nextTick(() => bccInputRef.value?.focus?.())
}

function hideEmptyCcBcc() {
  if (showCc.value && form.ccEmail.length === 0) {
    showCc.value = false
  }
  if (showBcc.value && form.bccEmail.length === 0) {
    showBcc.value = false
  }
}

async function clearContent() {
  if (busy.value) return
  try {
    await ElMessageBox.confirm(t('clearContentConfirm'), {
      confirmButtonText: t('confirm'), cancelButtonText: t('cancel'), type: 'warning'
    })
    const sender = {sendEmail:form.sendEmail, accountId:form.accountId, name:form.name, draftId:form.draftId}
    resetForm()
    Object.assign(form, sender)
    editor.value?.focus()
  } catch {}
}

function delAtt(index) {
  if (!busy.value) form.attachments.splice(index, 1)
}
function chooseFile() {
  if (!busy.value) fileInput.value?.click()
}
async function fileChanged(event) {
  const files = [...(event.target.files || [])]
  event.target.value = ''
  await addFiles(files)
}
function dropFiles(event) {
  draggingAttachments.value = false
  if (!busy.value) addFiles([...event.dataTransfer.files])
}
async function addFiles(files) {
  if (busy.value || !files.length) return
  readingAttachments.value = true
  try {
    for (const file of files) {
      try {
        const content = await fileToBase64(file)
        form.attachments.push({content, filename:file.name, size:file.size, contentType:file.type || 'application/octet-stream'})
      } catch {
        ElMessage({message:t('attachmentReadFailed') + ': ' + file.name, type:'error', plain:true})
      }
    }
  } finally {
    readingAttachments.value = false
  }
}
function attachmentBlob(item) {
  const binary = atob(item.content || '')
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0))
  return new Blob([bytes], {type:item.contentType || 'application/octet-stream'})
}
function previewAttachment(item) {
  if (!canPreviewAttachment(item)) return
  try {
    releasePreview()
    previewName.value = item.filename
    previewUrl.value = URL.createObjectURL(attachmentBlob(item))
    previewOpen.value = true
  } catch { ElMessage.error(t('attachmentReadFailed')) }
}
function releasePreview() {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = ''
}
function downloadAttachment(item) {
  try {
    const url = URL.createObjectURL(attachmentBlob(item))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = item.filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch { ElMessage.error(t('attachmentReadFailed')) }
}

function syncEditor() {
  if (!editorReady.value) return
  form.content = editor.value.getContent()
  form.text = editor.value.getText()
}

async function saveCurrentDraft() {
  if (busy.value || !show.value) return false
  syncEditor()
  if (!hasDraftContents(form)) {
    ElMessage({message:t('emptyDraft'),type:'warning',plain:true})
    return false
  }
  saving.value = true
  try {
    form.draftId = await draftStore.saveDraft(form)
    savedFingerprint.value = composeFingerprint(form)
    baseline.value = savedFingerprint.value
    ElMessage({message:t('draftSaved'),type:'success',plain:true})
    return true
  } catch (error) {
    console.error('Cloud Mail: draft save failed',error)
    ElMessage({message:t('draftSaveFailed'),type:'error',plain:true})
    return false
  } finally { saving.value = false }
}

async function sendEmail() {
  if (busy.value || !editorReady.value || !show.value) return
  hideEmptyCcBcc()
  syncEditor()
  if (!form.receiveEmail.length || [...form.receiveEmail, ...form.ccEmail, ...form.bccEmail].some(email => !isEmail(email))) {
    ElMessage({message:t('emptyRecipientMsg'),type:'error',plain:true})
    return
  }
  if (!form.subject.trim()) {
    ElMessage({message:t('emptySubjectMsg'),type:'error',plain:true})
    return
  }
  if (!hasMessageBody(form.content)) {
    ElMessage({message:t('emptyContentMsg'),type:'error',plain:true})
    return
  }
  const payload = copyComposeForm(form)
  sending.value = true
  percent.value = 0
  let result
  try {
    result = await emailSend(payload, event => {
      if (event.total) percent.value = Math.min(98, Math.round(event.loaded * 98 / event.total))
    })
  } catch (error) {
    ElNotification({title:t('sendFailMsg'),type:error?.code === 403 ? 'warning' : 'error',message:String(error?.message || ''),position:'bottom-right'})
    if (error?.code === 401) {
      localStorage.removeItem('token')
      router.replace('/login')
    }
    addRecipientRecord()
    return
  } finally {
    sending.value = false
    percent.value = 0
  }
  // Never retry a successful server response just because a local draft/cache update failed.
  const emails = Array.isArray(result) ? result : (result?.emails || [])
  for (const item of emails) emailStore.sendScroll?.addItem(item)
  userStore.refreshUserInfo()
  addRecipientRecord()
  if (result?.failedRecipients?.length) {
    form.receiveEmail = [...result.failedRecipients]
    if (form.draftId != null) {
      saving.value = true
      try {
        form.draftId = await draftStore.saveDraft(form)
        savedFingerprint.value = composeFingerprint(form)
        baseline.value = savedFingerprint.value
      } catch { ElMessage.warning(t('draftSaveFailed')) }
      finally { saving.value = false }
    }
    ElNotification({title:t('partialSendMsg',{count:emails.length,failed:result.failedRecipients.length}),type:'warning',message:result.error,position:'bottom-right'})
    return
  }
  const sentDraftId = payload.draftId
  show.value = false
  resetForm()
  ElNotification({title:t('sendSuccessMsg'),type:'success',message:payload.subject,position:'bottom-right'})
  if (sentDraftId != null) {
    try { await draftStore.deleteDrafts([sentDraftId]) }
    catch { ElMessage.warning(t('sentDraftCleanupFailed')) }
  }
}

function addRecipientRecord() {
  const seen = new Set()
  const addresses = []
  for (const email of [...form.receiveEmail, ...form.ccEmail, ...form.bccEmail]) {
    const key = String(email).trim().toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    addresses.push(email)
  }

  writerStore.sendRecipientRecord = writerStore.sendRecipientRecord.filter(
      email => !seen.has(String(email).trim().toLowerCase())
  );

  writerStore.sendRecipientRecord.unshift(...addresses);
  writerStore.sendRecipientRecord = writerStore.sendRecipientRecord.slice(0, 500);
}

function resetForm() {
  Object.assign(form, copyComposeForm({}))
  showCc.value = false
  showBcc.value = false
  baseline.value = ''
  savedFingerprint.value = ''
  editor.value?.clearEditor()
}

function change(content, text) {
  form.content = content
  form.text = text
}
function adoptNormalizedContent({previous, content, text}) {
  if (form.content !== previous) return
  baseline.value = normalizeFingerprintContent(baseline.value, previous, content)
  savedFingerprint.value = normalizeFingerprintContent(savedFingerprint.value, previous, content)
  form.content = content
  form.text = text
}
function focusChange() {
  closeOpenSuggest()
  hideEmptyCcBcc()
}
function setSender() {
  const account = accountStore.currentAccount
  form.sendEmail = account.email || userStore.user.email
  form.accountId = account.accountId || userStore.user.account.accountId
  form.name = account.email ? account.name : userStore.user.name
}

function formatImage(content) {
  const domain = settingStore.settings.r2Domain
  return String(content || '').replace(/{{domain}}/g, toOssDomain(domain) + '/')
}
function originalBody(email) {
  return formatImage(email.content) || quotePlainText(email.text)
}
function beginCompose() {
  previousFocus = document.activeElement
  baseline.value = composeFingerprint(form)
  show.value = true
  nextTick(() => editor.value?.focus())
}
function canOpen() {
  if (busy.value || show.value) return false
  return true
}
function openForward(email) {
  if (!canOpen()) return
  resetForm()
  setSender()
  form.subject = email.subject || ''
  form.sendType = 'forward'
  form.content = originalBody(email)
  form.text = email.text || ''
  beginCompose()
}
function openReply(email) {
  if (!canOpen()) return
  resetForm()
  setSender()
  if (email.sendEmail) form.receiveEmail = [email.sendEmail]
  const subject = email.subject || ''
  form.subject = /^(Re[:：]|回复[:：])/i.test(subject) ? subject : 'Re: ' + subject
  form.sendType = 'reply'
  form.emailId = email.emailId
  const meta = escapeMailText(formatDetailDate(email.createTime)) + ' ' + escapeMailText(email.name) + ' &lt;' + escapeMailText(email.sendEmail) + '&gt; ' + escapeMailText(t('wrote')) + ':'
  form.content = '<div><br></div><div>' + meta + '</div><blockquote class="mceNonEditable" style="border-left:1px solid #ccc;padding-left:1ex;margin-left:.8ex">' + originalBody(email) + '</blockquote>'
  form.text = email.text || ''
  beginCompose()
}
function open() {
  if (!canOpen()) return
  resetForm()
  setSender()
  beginCompose()
}
function openDraft(draft) {
  if (!canOpen()) return
  resetForm()
  Object.assign(form, copyComposeForm(draft))
  if (form.manyType === 'divide') clearCcBcc()
  showCc.value = form.ccEmail.length > 0
  showBcc.value = form.bccEmail.length > 0
  savedFingerprint.value = composeFingerprint(form)
  beginCompose()
}

function handleKeyDown(event) {
  if (event.key !== 'Escape' || !show.value || previewOpen.value || showContacts.value ||
      document.querySelector('.el-message-box') || document.querySelector('.tox-dialog')) return
  event.preventDefault()
  close()
}
onMounted(() => window.addEventListener('keydown', handleKeyDown))
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
  uiStore.composerOpen = false
  releasePreview()
})
function finishClose() {
  show.value = false
  resetForm()
}
async function close() {
  if (!show.value || busy.value || closing) return
  closeOpenSuggest()
  if (composeFingerprint(form) === baseline.value || !hasDraftContents(form)) {
    finishClose()
    return
  }
  closing = true
  try {
    if (form.draftId != null) {
      if (await saveCurrentDraft()) finishClose()
      return
    }
    await ElMessageBox.confirm(t('saveDraftConfirm'), {
      confirmButtonText:t('saveDraft'),cancelButtonText:t('discardDraft'),type:'warning',distinguishCancelAndClose:true
    })
    if (await saveCurrentDraft()) finishClose()
  } catch (action) {
    if (action === 'cancel') finishClose()
  } finally { closing = false }
}
</script>
<style>
.write-select .el-select-dropdown__list {
  padding: 4px 4px !important;
}
.write-select .el-select-dropdown__item {
  padding: 0 10px 0 10px;
}

.write-select .el-select-dropdown {
  min-width: 0 !important;
}
</style>
<style scoped>
.send { position:fixed; inset:0; z-index:150; display:flex; align-items:center; justify-content:center; background:var(--cm-overlay); padding:20px; }
.write-box { position:relative; width:min(940px,100%); height:min(770px,calc(100dvh - 40px)); display:flex; flex-direction:column; overflow:hidden; border:1px solid var(--cm-divider); border-radius:var(--cm-radius-lg); background:var(--cm-surface); box-shadow:var(--cm-shadow-md); color:var(--cm-text); }
.compose-header { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; gap:10px; padding:18px 22px; border-bottom:1px solid var(--cm-divider); background:var(--cm-surface-raised); }
.compose-heading { display:flex; align-items:center; min-width:0; gap:12px; }
.compose-symbol { display:grid; place-items:center; height:42px; width:42px; border-radius:12px; flex-shrink:0; background:var(--cm-selected); color:var(--cm-brand); }
.compose-heading h2 { margin:0 0 6px; font-size:19px; font-weight:650; }
.compose-sender { display:flex; gap:5px; align-items:center; flex-wrap:wrap; min-width:0; font-size:12px; color:var(--cm-text-muted); overflow-wrap:anywhere; }
.compose-sender strong { font-weight:600; color:var(--cm-text); }
.compose-icon { display:grid; place-items:center; border:0; border-radius:7px; color:var(--cm-text-muted); background:transparent; cursor:pointer; width:34px;height:34px; flex-shrink:0; }
.compose-icon.small { width:27px;height:27px; }
.compose-icon:hover:not(:disabled) { color:var(--cm-text);background:var(--cm-hover); }
.compose-icon:disabled { opacity:.4;cursor:default; }
.container { flex:1; min-height:0; min-width:0; display:flex; flex-direction:column; overflow:auto; }
.address-fields { flex-shrink:0; display:grid; min-width:0; padding:0 20px; }
.address-fields :deep(.el-input-tag) { padding:9px 0; border:0; min-height:46px; box-shadow:none!important; border-radius:0; border-bottom:1px solid var(--cm-divider); }
.address-fields :deep(.el-input-tag__prefix) { margin-right:8px; }
.address-fields :deep(.el-tag) { border-radius:6px; }
.item-title { min-width:60px; color:var(--cm-text-muted); font-size:13px; }
.address-actions { display:flex; gap:8px; align-items:center; }
.address-toggle { background:none; border:0; border-radius:5px; padding:5px; cursor:pointer; color:var(--cm-text-muted); font-weight:600; font-size:12px; }
.address-toggle:hover { background:var(--cm-hover); color:var(--cm-text); }
.subject-row { margin:0 20px; display:flex; align-items:center; border-bottom:1px solid var(--cm-divider); min-height:46px; gap:12px; flex-shrink:0; }
.subject-row label { font-size:13px; color:var(--cm-text-muted); min-width:68px; }
.subject-row :deep(.el-input__wrapper) { box-shadow:none!important; background:transparent; padding-left:0; }
.compose-editor { flex:1; min-height:180px; margin:0 20px; overflow:hidden; }
.attachment-zone { padding:8px 20px; flex-shrink:0; border-top:1px solid var(--cm-divider); }
.attachment-zone.is-dragging { background:var(--cm-selected); outline:2px dashed var(--cm-sage); outline-offset:-3px; }
.attachment-heading { display:flex; justify-content:space-between; font-size:12px; margin:2px 0 8px; color:var(--cm-text-muted); }
.att-list { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr)); gap:8px; max-height:116px; overflow:auto; }
.att-item { display:flex; gap:7px; align-items:center; border:1px solid var(--cm-divider); background:var(--cm-surface-raised); padding:7px; border-radius:var(--cm-radius-sm); min-width:0; }
.attachment-file-icon { flex-shrink:0; }
.attachment-details { min-width:0; flex:1; display:flex; gap:3px; flex-direction:column; }
.attachment-details span { white-space:nowrap; overflow:hidden;text-overflow:ellipsis; font-size:12px; font-weight:600; }
.attachment-details small { color:var(--cm-text-muted); font-size:11px; }
.attachment-add-row { display:flex; align-items:center; gap:10px; font-size:12px; color:var(--cm-text-muted); }
.attachment-button { display:flex; gap:7px; align-items:center; border:0;background:none; padding:8px 5px; color:var(--cm-text); font-size:13px; cursor:pointer; border-radius:6px; }
.attachment-button:hover { background:var(--cm-hover); }
.compose-footer { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding:14px 20px; border-top:1px solid var(--cm-divider); background:var(--cm-surface-raised); flex-shrink:0; }
.compose-send-actions { display:flex; gap:8px; align-items:center; }
.compose-status { color:var(--cm-text-muted); font-size:12px; }
.compose-progress { position:absolute; inset:0; background:var(--cm-surface); opacity:.95; display:flex; align-items:center; justify-content:center; flex-direction:column; gap:14px; color:var(--cm-text); }
.compose-progress .el-progress { width:min(280px,70%); }
.attachment-preview-image { display:block; max-width:100%; max-height:65vh; margin:auto; object-fit:contain; }
.email-row { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
:deep(.el-dialog) { width:min(420px, calc(100% - 40px)) !important; }
.contacts-bottom { display:flex; justify-content:end; margin-top:10px; }
.contacts-table :deep(.el-table__row) { cursor:pointer; }
.write-select { position:absolute; width:240px; left:60px; z-index:0; opacity:0; pointer-events:none; }
@media(max-width:767px) {
  .send { padding:0; }
  .write-box { width:100%; height:100dvh; border:0; border-radius:0; }
  .compose-header { padding:12px 14px; }
  .compose-symbol { width:36px; height:36px; }
  .compose-heading h2 { font-size:17px; }
  .address-fields { padding:0 12px; }
  .subject-row,.compose-editor { margin:0 12px; }
  .attachment-zone,.compose-footer { padding:9px 12px; }
  .drop-hint { display:none; }
  .att-list { max-height:90px; }
  .compose-editor { min-height:160px; }
  .item-title { min-width:44px; }
  .subject-row label { min-width:52px; }
}
</style>
