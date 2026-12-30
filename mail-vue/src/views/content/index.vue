<template>
  <div class="message-reader" :class="{ embedded }">
    <div class="reader-toolbar">
      <button type="button" class="reader-icon" :title="t('backToMailbox')" :aria-label="t('backToMailbox')" @click="handleBack"><Icon icon="lucide:arrow-left" width="20"/></button>
      <div class="reader-toolbar-spacer"></div>
      <button v-if="emailStore.contentData.showReply" v-perm="'email:send'" type="button" class="reader-icon" :disabled="!detailReady" :title="t('reply')" :aria-label="t('reply')" @click="openReply"><Icon icon="lucide:reply" width="19"/></button>
      <button v-if="emailStore.contentData.showReply" v-perm="'email:send'" type="button" class="reader-icon" :disabled="!detailReady" :title="t('forward')" :aria-label="t('forward')" @click="openForward"><Icon icon="lucide:forward" width="19"/></button>
      <button v-if="emailStore.contentData.showStar" type="button" class="reader-icon" :class="{ starred: email.isStar }" :disabled="starPending" :aria-pressed="!!email.isStar" :title="t('toggleStar')" :aria-label="t('toggleStar')" @click="changeStar"><Icon icon="lucide:star" width="19"/></button>
      <button v-perm="'email:delete'" type="button" class="reader-icon" :title="t('delete')" :aria-label="t('delete')" @click="handleDelete"><Icon icon="lucide:trash-2" width="19"/></button>
    </div>
    <el-scrollbar ref="readerScroll" class="reader-scroll">
      <article class="message-sheet">
        <h1 class="message-subject">{{ email.subject }}</h1>
        <div class="message-meta">
          <div class="sender-avatar">{{ senderInitials }}</div>
          <div class="sender-details">
            <div class="sender-top">
              <span class="sender-name">{{ email.name || email.sendEmail }}</span>
              <time>{{ email.createTime ? formatDetailDate(email.createTime) : '' }}</time>
            </div>
            <span class="sender-address">{{ email.sendEmail }}</span>
            <div class="recipient-line" v-if="recipientText"><span>{{ t('recipient') }}</span> <span>{{ recipientText }}</span></div>
            <div class="recipient-line" v-if="ccText"><span>{{ t('cc') }}</span> <span>{{ ccText }}</span></div>
            <el-tooltip v-if="sentViaEmail" :content="t('sentVia', { email: sentViaEmail })"><el-tag size="small" disable-transitions>{{ t('sentViaTag') }}</el-tag></el-tooltip>
          </div>
        </div>
        <el-alert v-if="email.status === 3" :closable="false" :title="toMessage(email.message)" class="email-msg" type="error" show-icon />
        <el-alert v-if="email.status === 4" :closable="false" :title="t('complained')" class="email-msg" type="warning" show-icon />
        <el-alert v-if="email.status === 5" :closable="false" :title="t('delayed')" class="email-msg" type="warning" show-icon />
        <div class="message-body">
          <ShadowHtml :key="email.emailId" class="shadow-html" :html="formatImage(email.content)" v-if="email.content"/>
          <pre v-else-if="detailReady" class="email-text">{{ email.text }}</pre>
          <p v-else class="mail-loading" role="status">{{ detailTimeout ? t('messageUnavailable') : t('messageLoading') }}</p>
        </div>
        <div class="attachments" v-if="email.attList?.length">
          <div class="attachments-heading"><strong>{{ t('attachments') }}</strong><span>{{ t('attCount', {total:email.attList.length}) }}</span></div>
          <div class="attachment-card" v-for="att in email.attList" :key="att.attId">
            <button type="button" class="reader-icon" :disabled="!isImage(att.filename)" :title="att.filename" @click="showImage(att.key, att.filename)"><Icon v-bind="getIconByName(att.filename)"/></button>
            <div class="attachment-info"><span :title="att.filename">{{ att.filename }}</span><small>{{ formatBytes(att.size) }}</small></div>
            <button v-if="isImage(att.filename)" type="button" class="reader-icon" :title="att.filename" @click="showImage(att.key, att.filename)"><Icon icon="lucide:eye" width="18"/></button>
            <a class="reader-icon" :href="cvtR2Url(att.key)" :aria-label="att.filename" :title="att.filename" download><Icon icon="lucide:download" width="18"/></a>
          </div>
        </div>
        <div class="reader-footer" v-if="emailStore.contentData.showReply && detailReady">
          <button v-perm="'email:send'" type="button" @click="openReply"><Icon icon="lucide:reply" width="17"/> {{ t('reply') }}</button>
          <button v-perm="'email:send'" type="button" @click="openForward"><Icon icon="lucide:forward" width="17"/> {{ t('forward') }}</button>
        </div>
      </article>
    </el-scrollbar>
    <el-image-viewer v-if="showPreview" :url-list="srcList" show-progress @close="showPreview=false"/>
  </div>
</template>
<script setup>
import ShadowHtml from '@/components/shadow-html/index.vue'
import {computed, reactive, ref, watch, onMounted, onUnmounted} from "vue";
import {useRouter, useRoute} from 'vue-router'
import {MAILBOX_LIST_ROUTES, mailboxFromRoute} from '@/utils/mailbox-layout.js'
import {ElMessage, ElMessageBox} from 'element-plus'
import {emailDelete, emailRead} from "@/request/email.js";
import {Icon} from "@iconify/vue";
import {useEmailStore} from "@/store/email.js";
import {useAccountStore} from "@/store/account.js";
import {formatDetailDate} from "@/utils/day.js";
import {starAdd, starCancel} from "@/request/star.js";
import {getExtName, formatBytes} from "@/utils/file-utils.js";
import {cvtR2Url,toOssDomain} from "@/utils/convert.js";
import {getIconByName} from "@/utils/icon-utils.js";
import {useSettingStore} from "@/store/setting.js";
import {allEmailDelete} from "@/request/all-email.js";
import {useUiStore} from "@/store/ui.js";
import {useI18n} from "vue-i18n";
import {EmailUnreadEnum} from "@/enums/email-enum.js";
const { t } = useI18n()
defineProps({embedded:Boolean})

const uiStore = useUiStore();
const settingStore = useSettingStore();
const accountStore = useAccountStore();
const emailStore = useEmailStore();
const router = useRouter()
const route = useRoute()
const readerScroll = ref(null)
const detailTimeout = ref(false)
let detailTimer = null
const pendingStars = reactive(new Set())
const starPending = computed(() => pendingStars.has(email.value.emailId))

const showPreview = ref(false)
const srcList = reactive([])


const email = computed(() => emailStore.contentData.email || {
  emailId: 0,
  attList: [],
  content: '',
  text: '',
  recipient: '[]',
})

const ccText = computed(() => formateReceive(email.value.cc))
const recipientText = computed(() => formateReceive(email.value.recipient) || email.value.toEmail)
const senderInitials = computed(() => String(email.value.name || email.value.sendEmail || '?').trim().split(/[\s@._-]+/).filter(Boolean).slice(0,2).map(part => [...part][0]?.toUpperCase()).join('') || '?')
const detailReady = computed(() => !!emailStore.detailMap[email.value.emailId] || !!(email.value.content || email.value.text))

const sentViaEmail = computed(() => {
  const raw = String(email.value.senderEmail || '').trim()
  if (!raw) return ''
  const matched = raw.match(/<([^>]+)>/)
  const address = (matched ? matched[1] : raw).trim()
  if (!address || address.toLowerCase() === String(email.value.sendEmail || '').trim().toLowerCase()) return ''
  return address
})

watch(() => accountStore.currentAccountId, () => {
  handleBack()
})

const readRequests = new Set()
function tryMarkRead() {
  const current = email.value
  if (!emailStore.contentData.showUnread || !current?.emailId || current.unread !== EmailUnreadEnum.UNREAD || !detailReady.value || readRequests.has(current.emailId)) return
  const id = current.emailId
  readRequests.add(id)
  // Preserve unread state unless the existing API confirms success.
  emailRead([id]).then(() => {
    current.unread = EmailUnreadEnum.READ
    if (emailStore.detailMap[id]) emailStore.detailMap[id].unread = EmailUnreadEnum.READ
    if (email.value.emailId === id) email.value.unread = EmailUnreadEnum.READ
    emailStore.markListRead(id)
  }).catch(console.error).finally(() => readRequests.delete(id))
}

watch(() => [email.value.emailId, detailReady.value], () => tryMarkRead(), {flush:'post'})
watch(() => email.value.emailId, () => {
  showPreview.value = false
  readerScroll.value?.setScrollTop(0)
  detailTimeout.value = false
  clearTimeout(detailTimer)
  detailTimer = setTimeout(() => { detailTimeout.value = !detailReady.value }, 12000)
}, {immediate:true})

onMounted(() => {
  tryMarkRead()
  window.addEventListener('keydown', handleKeyDown)
})
onUnmounted(() => {
  clearTimeout(detailTimer)
  window.removeEventListener('keydown', handleKeyDown)
})

function handleKeyDown(event) {
  if (event.key !== 'Escape') return;
  if (showPreview.value) return;
  if (document.querySelector('.el-message-box')) return;
  const writeBox = document.querySelector('.write-box');
  if (writeBox && writeBox.offsetParent !== null) return;
  handleBack();
}

function openReply() {
  uiStore.writerRef.openReply(email.value)
}

function openForward() {
  uiStore.writerRef.openForward(email.value)
}

function toMessage(message) {
  try { return message ? JSON.parse(message).message : '' } catch { return String(message || '') }
}

function formatImage(content) {
  content = content || '';
  const domain = settingStore.settings.r2Domain;
  return content.replace(/{{domain}}/g, toOssDomain(domain) + '/');
}

function showImage(key, filename) {
  if (!isImage(filename)) return;
  const url = cvtR2Url(key)
  srcList.length = 0
  srcList.push(url)
  showPreview.value = true
}

function isImage(filename) {
  return ['png', 'jpg', 'jpeg', 'bmp', 'gif','jfif'].includes(getExtName(filename))
}

function formateReceive(recipient) {
  if (!recipient) return ''
  try {
    const list = typeof recipient === 'string' ? JSON.parse(recipient) : recipient
    return Array.isArray(list) ? list.map(item => item.address).filter(Boolean).join(', ') : ''
  } catch { return '' }
}

async function changeStar() {
  const current = email.value
  const id = current.emailId
  if (!id || pendingStars.has(id)) return
  pendingStars.add(id)
  const nextStar = current.isStar ? 0 : 1
  try {
    await (nextStar ? starAdd(id) : starCancel(id))
    current.isStar = nextStar
    if (emailStore.detailMap[id]) emailStore.detailMap[id].isStar = nextStar
    if (email.value.emailId === id) email.value.isStar = nextStar
    const key = nextStar ? 'addStarEmailId' : 'cancelStarEmailId'
    emailStore[key] = id
    setTimeout(() => { if (emailStore[key] === id) emailStore[key] = 0 }, 0)
    if (nextStar) emailStore.starScroll?.addItem(current)
    else emailStore.starScroll?.deleteEmail([id])
  } catch(error) { console.error(error) }
  finally { pendingStars.delete(id) }
}

function handleBack() {
  const listName = MAILBOX_LIST_ROUTES[mailboxFromRoute(route)]
  if (listName) router.replace({name:listName})
  else router.back()
}

async function handleDelete() {
  const id = email.value.emailId
  const delType = emailStore.contentData.delType
  try {
    await ElMessageBox.confirm(t('delEmailConfirm'), {
      confirmButtonText: t('confirm'), cancelButtonText: t('cancel'), type: 'warning'
    })
    await (delType === 'logic' ? emailDelete(id) : allEmailDelete(id))
    ElMessage({message:t('delSuccessMsg'),type:'success',plain:true})
    emailStore.deleteIds = [id]
    if (email.value.emailId === id && route.name === 'content') {
      emailStore.clearSelection()
      handleBack()
    }
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') console.error(error)
  }
}
</script>
<style scoped>
.message-reader { height:100%; min-width:0; display:flex; flex-direction:column; overflow:hidden; background:var(--cm-surface); color:var(--cm-text); }
.reader-toolbar { height:53px; flex-shrink:0; display:flex; align-items:center; gap:6px; padding:0 20px; border-bottom:1px solid var(--cm-divider); }
.reader-toolbar-spacer { flex:1; }
.reader-icon { display:grid; place-items:center; width:34px; height:34px; flex-shrink:0; border:0; border-radius:var(--cm-radius-sm); background:none; color:var(--cm-text-muted); cursor:pointer; text-decoration:none; }
.reader-icon:hover { background:var(--cm-hover); color:var(--cm-text); }
.reader-icon:disabled { opacity:.45; cursor:default; }
.reader-icon.starred { color:#a68536; }
.reader-icon.starred :deep(svg) {fill:currentColor;}
.reader-scroll { flex:1; min-height:0; }
.message-sheet { padding:28px clamp(18px,4vw,48px) 36px; width:100%; box-sizing:border-box; max-width:1050px; margin:auto; }
.message-subject { margin:0 0 23px; font-size:clamp(20px,2vw,27px); font-weight:650; line-height:1.35; letter-spacing:-.4px; overflow-wrap:anywhere; }
.message-meta { display:flex; align-items:flex-start; gap:12px; padding-bottom:22px; margin-bottom:24px; border-bottom:1px solid var(--cm-divider); }
.sender-avatar { flex-shrink:0; width:42px;height:42px; border-radius:50%; display:grid; place-items:center; background:var(--cm-selected); color:var(--cm-text-muted); font-size:14px; font-weight:650; }
.sender-details { flex:1; min-width:0; display:flex; flex-direction:column; gap:6px; }
.sender-top { display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:4px 12px; }
.sender-name { font-weight:650; font-size:14px; overflow-wrap:anywhere; }
.sender-top time,.sender-address,.recipient-line { font-size:12px; color:var(--cm-text-muted); overflow-wrap:anywhere; }
.recipient-line { display:flex; gap:6px; }
.recipient-line span:first-child { flex-shrink:0; }
.sender-details .el-tag { align-self:flex-start; }
.message-body { line-height:1.7; font-size:14px; overflow-wrap:anywhere; min-height:80px; overflow-x:auto; }
.email-msg { margin-bottom:14px; }
.email-text { font:inherit; white-space:pre-wrap; word-break:break-word; margin:0; }
.mail-loading { color:var(--cm-text-muted); }
.shadow-html { position:relative; }
.shadow-html::after { content:""; position:absolute; inset:0; background:var(--message-block-color); pointer-events:none; }
.attachments { margin-top:28px; max-width:540px; }
.attachments-heading { display:flex; justify-content:space-between; align-items:center; gap:10px; font-size:12px; color:var(--cm-text-muted); margin-bottom:12px; }
.attachment-card { display:flex; align-items:center; gap:8px; padding:9px 10px; border:1px solid var(--cm-divider); border-radius:var(--cm-radius-sm); margin-bottom:8px; background:var(--cm-surface-raised); }
.attachment-info { min-width:0; flex:1; display:flex; flex-direction:column; font-size:12px; }
.attachment-info span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.attachment-info small { color:var(--cm-text-muted); }
.reader-footer { display:flex; flex-wrap:wrap; gap:10px; margin-top:32px; }
.reader-footer button { display:flex; align-items:center; gap:7px; padding:9px 14px; border:1px solid var(--cm-border); background:var(--cm-surface); color:var(--cm-text); border-radius:var(--cm-radius-sm); cursor:pointer; font:inherit; font-size:13px; }
.reader-footer button:hover { background:var(--cm-hover); }
@media(max-width:767px) { .message-sheet {padding:24px 18px 30px;} .reader-toolbar {padding:0 12px;} }
</style>
