<template>
  <section class="draft-workspace">
    <div class="draft-card">
      <header class="draft-header">
        <div>
          <h1>{{ t('drafts') }}</h1>
          <p>{{ t('localDraftsHint') }}</p>
        </div>
        <el-button type="primary" @click="uiStore.writerRef?.open()"><Icon icon="lucide:plus" width="17" class="button-icon"/>{{ t('compose') }}</el-button>
      </header>
      <div class="draft-controls">
        <div class="draft-search">
          <Icon icon="lucide:search" width="18"/>
          <input v-model="search" type="search" :aria-label="t('searchDrafts')" :placeholder="t('searchDrafts')" />
        </div>
        <div class="draft-count">{{ t('emailCount', {total:filteredDrafts.length}) }}</div>
        <button type="button" class="draft-icon" :aria-label="t('refreshMailbox')" :title="t('refreshMailbox')" :disabled="loading" @click="refresh"><Icon icon="lucide:refresh-cw" width="18"/></button>
      </div>
      <div v-if="filteredDrafts.length" class="selection-bar">
        <el-checkbox :model-value="allSelected" :indeterminate="someSelected" :aria-label="t('selectAllDrafts')" @change="selectAll"/>
        <span>{{ selected.length ? t('selectedDrafts',{count:selected.length}) : t('selectAllDrafts') }}</span>
        <button v-if="selected.length" type="button" class="draft-bulk-delete" :disabled="deleting" @click="confirmDelete(selected)"><Icon icon="lucide:trash-2" width="16"/>{{ t('delete') }}</button>
      </div>
      <div v-if="loading" class="draft-empty" role="status">{{ t('loadingDrafts') }}</div>
      <div v-else-if="loadFailed" class="draft-empty" role="status"><Icon icon="lucide:alert-circle" width="32"/><p>{{ t('draftLoadFailed') }}</p><el-button @click="refresh">{{ t('refreshMailbox') }}</el-button></div>
      <div v-else-if="!filteredDrafts.length" class="draft-empty">
        <div class="draft-empty-icon"><Icon icon="lucide:file-text" width="30"/></div>
        <h2>{{ search ? t('noMessagesFound') : t('noDrafts') }}</h2>
        <p v-if="!search">{{ t('noDraftsHint') }}</p>
        <el-button v-if="!search" @click="uiStore.writerRef?.open()">{{ t('compose') }}</el-button>
      </div>
      <div v-else class="draft-list">
        <div v-for="draft in filteredDrafts" :key="draft.draftId" class="draft-row" :class="{'is-selected':selected.includes(draft.draftId)}">
          <el-checkbox :model-value="selected.includes(draft.draftId)" :aria-label="draft.subject || t('noSubject')" @change="value => toggle(draft.draftId,value)" />
          <div class="draft-avatar"><Icon icon="lucide:file-text" width="19"/></div>
          <button type="button" class="draft-main" @click="openDraft(draft.draftId)">
            <span class="draft-subject">{{ draft.subject || t('noSubject') }}</span>
            <span class="draft-recipient">{{ t('recipient') }}: {{ (draft.receiveEmail || []).join(', ') || t('noRecipient') }}</span>
            <span class="draft-snippet">{{ draft.text || '' }}</span>
          </button>
          <div class="draft-meta">
            <span>{{ draft.createTime ? fromNow(draft.createTime) : '' }}</span>
            <span v-if="draft.attachmentCount" class="draft-attachment"><Icon icon="lucide:paperclip" width="14"/>{{ draft.attachmentCount }}</span>
          </div>
          <div class="draft-actions">
            <button type="button" class="draft-icon" :title="t('editDraft')" :aria-label="t('editDraft')" @click="openDraft(draft.draftId)"><Icon icon="lucide:pencil" width="18"/></button>
            <button type="button" class="draft-icon" :disabled="deleting" :title="t('delete')" :aria-label="t('delete') + ' ' + (draft.subject || t('noSubject'))" @click="confirmDelete([draft.draftId])"><Icon icon="lucide:trash-2" width="17"/></button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import {computed, ref, watch, onMounted, onActivated} from 'vue'
import {Icon} from '@iconify/vue'
import {useI18n} from 'vue-i18n'
import {ElMessage, ElMessageBox} from 'element-plus'
import {useUiStore} from '@/store/ui.js'
import {userDraftStore} from '@/store/draft.js'
import {draftMatches} from '@/utils/compose-draft.js'
import {fromNow} from '@/utils/day.js'

defineOptions({name:'draft'})
const {t} = useI18n()
const draftStore = userDraftStore()
const uiStore = useUiStore()
const search = ref('')
const list = ref([])
const selected = ref([])
const loading = ref(false)
const loadFailed = ref(false)
const deleting = ref(false)
let refreshId = 0
const filteredDrafts = computed(() => list.value.filter(draft => draftMatches(draft, search.value)))
const allSelected = computed(() => !!filteredDrafts.value.length && filteredDrafts.value.every(draft => selected.value.includes(draft.draftId)))
const someSelected = computed(() => selected.value.length > 0 && !allSelected.value)
watch(search, () => { selected.value = [] })
watch(() => draftStore.refreshList, refresh)
onMounted(refresh)
onActivated(refresh)

async function refresh() {
  const requestId = ++refreshId
  loading.value = true
  loadFailed.value = false
  try {
    const items = await draftStore.listDrafts()
    if (requestId !== refreshId) return
    list.value = items
    const ids = new Set(items.map(item => item.draftId))
    selected.value = selected.value.filter(id => ids.has(id))
  } catch (error) {
    if (requestId !== refreshId) return
    console.error('Cloud Mail: draft load failed', error)
    loadFailed.value = true
  } finally { if (requestId === refreshId) loading.value = false }
}
function selectAll(checked) {
  selected.value = checked ? filteredDrafts.value.map(draft => draft.draftId) : []
}
function toggle(draftId, checked) {
  if (checked && !selected.value.includes(draftId)) selected.value.push(draftId)
  if (!checked) selected.value = selected.value.filter(id => id !== draftId)
}
async function openDraft(draftId) {
  try {
    const draft = await draftStore.loadDraft(draftId)
    if (!draft) { await refresh(); return }
    uiStore.writerRef?.openDraft(draft)
  } catch { ElMessage.error(t('draftLoadFailed')) }
}
async function confirmDelete(ids) {
  if (deleting.value || !ids.length) return
  const target = [...ids]
  try {
    await ElMessageBox.confirm(t('deleteDraftsConfirm',{count:target.length}), {confirmButtonText:t('delete'),cancelButtonText:t('cancel'),type:'warning'})
  } catch { return }
  deleting.value = true
  try {
    await draftStore.deleteDrafts(target)
    selected.value = selected.value.filter(id => !target.includes(id))
    ElMessage.success(t('delSuccessMsg'))
  } catch { ElMessage.error(t('draftDeleteFailed')) }
  finally { deleting.value = false }
}
</script>

<style scoped>
.draft-workspace { height:100%; min-height:0; padding:12px 12px 12px 0; box-sizing:border-box; background:var(--cm-canvas); }
.draft-card { height:100%; min-height:0; display:flex; flex-direction:column; overflow:hidden; background:var(--cm-surface); border:1px solid var(--cm-divider); border-radius:var(--cm-radius-lg); }
.draft-header { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:24px; }
.draft-header h1 { margin:0; color:var(--cm-text);font-size:24px; font-weight:650;letter-spacing:-.4px; }
.draft-header p { margin:7px 0 0; color:var(--cm-text-muted);font-size:12px; }
.button-icon { margin-right:6px; }
.draft-controls { display:flex; align-items:center; flex-wrap:wrap; gap:12px; padding:0 24px 14px; }
.draft-search { flex:1; max-width:440px; min-width:120px; display:flex; align-items:center; gap:8px; padding:8px 12px; border:1px solid var(--cm-border); border-radius:var(--cm-radius-sm); color:var(--cm-text-muted); background:var(--cm-surface-raised); }
.draft-search:focus-within { border-color:var(--cm-focus); box-shadow:0 0 0 2px var(--cm-focus-ring); }
.draft-search input { flex:1; min-width:0; border:0; background:transparent; color:var(--cm-text); font:inherit; outline:0; font-size:13px; }
.draft-count { margin-left:auto; color:var(--cm-text-muted); font-size:12px; }
.draft-icon { display:grid; place-items:center; width:34px;height:34px; flex-shrink:0; color:var(--cm-text-muted); border:0; background:none; border-radius:7px;cursor:pointer; }
.draft-icon:hover { background:var(--cm-hover); color:var(--cm-text); }
.selection-bar { display:flex; align-items:center; gap:10px; padding:6px 24px; border-block:1px solid var(--cm-divider); color:var(--cm-text-muted); font-size:12px; }
.draft-bulk-delete { display:flex; align-items:center; gap:6px; padding:6px 8px; border:0;border-radius:6px;background:var(--cm-hover);color:var(--cm-text); cursor:pointer; }
.draft-list { flex:1; min-height:0; overflow:auto; }
.draft-row { display:grid; grid-template-columns:16px 42px minmax(0,1fr) auto auto; gap:14px; align-items:center; border-bottom:1px solid var(--cm-divider); padding:15px 24px; }
.draft-row:hover,.draft-row.is-selected { background:var(--cm-hover); }
.draft-avatar { display:grid;place-items:center;width:42px;height:42px;border-radius:12px;background:var(--cm-selected);color:var(--cm-text-muted); }
.draft-main { display:flex; flex-direction:column; align-items:stretch; text-align:start; gap:5px; border:0;background:none;color:var(--cm-text);min-width:0;cursor:pointer;padding:0;font:inherit; }
.draft-main span { min-width:0; white-space:nowrap; overflow:hidden;text-overflow:ellipsis; }
.draft-subject { font-weight:600;font-size:14px; }
.draft-recipient,.draft-snippet { color:var(--cm-text-muted);font-size:12px; }
.draft-meta { display:flex; text-align:right; flex-direction:column; align-items:flex-end;gap:6px;color:var(--cm-text-muted);font-size:11px; }
.draft-attachment { display:flex;align-items:center;gap:4px; }
.draft-actions { display:flex; }
.draft-empty { flex:1; display:flex; flex-direction:column; gap:10px; align-items:center; justify-content:center; text-align:center; color:var(--cm-text-muted); padding:24px; }
.draft-empty h2 { margin:0;font-size:17px;color:var(--cm-text);font-weight:600; }
.draft-empty p { margin:0 0 7px;font-size:13px; }
.draft-empty-icon { width:64px;height:64px;background:var(--cm-selected);border-radius:18px;display:grid;place-items:center; }
@media(max-width:767px) {
  .draft-workspace {padding:0;}
  .draft-card {border:0;border-radius:0;}
  .draft-header {padding:17px 14px;}
  .draft-header h1 {font-size:20px;}
  .draft-header p {max-width:190px;}
  .draft-controls {padding:0 14px 11px;gap:7px;}
  .selection-bar {padding:6px 14px;}
  .draft-row {grid-template-columns:16px 30px minmax(0,1fr) auto;gap:9px;padding:12px 14px;}
  .draft-avatar {width:30px;height:30px;border-radius:8px;}
  .draft-meta {display:none;}
  .draft-actions {flex-direction:column;}
  .draft-icon {width:30px;height:30px;}
}
</style>
