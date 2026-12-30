<template>
  <section ref="workspaceRef" class="mailbox-workspace" :class="{ 'has-message': reading, 'is-dragging': dragging }" :style="{ '--mail-list-width': `${listWidth}px` }">
    <div class="mailbox-list-pane" :aria-hidden="isPhone && reading ? 'true' : undefined">
      <keep-alive>
        <component :is="mailboxViews[mailbox]" :key="mailbox" />
      </keep-alive>
    </div>
    <div class="mailbox-resizer" role="separator" tabindex="0" aria-orientation="vertical"
         :aria-label="t('resizeMailbox')" :aria-valuenow="listWidth" :aria-valuemin="270" :aria-valuemax="maxWidth"
         @pointerdown="beginResize" @pointermove="moveResize" @pointerup="endResize" @pointercancel="endResize"
         @lostpointercapture="endResize" @keydown.left.prevent="resizeBy(-20)" @keydown.right.prevent="resizeBy(20)"
         @keydown.home.prevent="setWidth(270)" @keydown.end.prevent="setWidth(maxWidth)" @dblclick="setWidth(360)" />
    <div class="mailbox-reading-pane">
      <Content v-if="reading" embedded />
      <div v-else class="reading-empty">
        <div class="empty-symbol"><Icon icon="lucide:mail-open" width="34" height="34" /></div>
        <h2>{{ t('selectMessage') }}</h2>
        <p>{{ t('selectMessageHint') }}</p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, defineAsyncComponent, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useEmailStore } from '@/store/email.js'
import { useUserStore } from '@/store/user.js'
import { clampMailboxWidth, hasSelectedMessage } from '@/utils/mailbox-layout.js'

const props = defineProps({ mailbox: { type: String, required: true } })
const route = useRoute()
const { t } = useI18n()
const emailStore = useEmailStore()
const userStore = useUserStore()
const Content = defineAsyncComponent(() => import('@/views/content/index.vue'))
const mailboxViews = {
  inbox: defineAsyncComponent(() => import('@/views/email/index.vue')),
  sent: defineAsyncComponent(() => import('@/views/send/index.vue')),
  starred: defineAsyncComponent(() => import('@/views/star/index.vue')),
}
const workspaceRef = ref(null)
const availableWidth = ref(window.innerWidth)
const isPhone = ref(window.innerWidth <= 767)
const listWidth = ref(360)
const dragging = ref(false)
const maxWidth = computed(() => clampMailboxWidth(10000, availableWidth.value))
const reading = computed(() => route.name === 'content' && hasSelectedMessage(emailStore.contentData, props.mailbox, userStore.user.email))
let observer
try { listWidth.value = clampMailboxWidth(localStorage.getItem('cloud-mail:list-width') || 360, availableWidth.value) } catch { /* storage optional */ }

function setWidth(width) { listWidth.value = clampMailboxWidth(width, availableWidth.value) }
function resizeBy(delta) { setWidth(listWidth.value + delta) }
function beginResize(event) {
  if (event.button !== 0) return
  dragging.value = true
  event.currentTarget.setPointerCapture(event.pointerId)
  event.preventDefault()
}
function moveResize(event) {
  if (dragging.value && workspaceRef.value) setWidth(event.clientX - workspaceRef.value.getBoundingClientRect().left)
}
function endResize() { dragging.value = false }
function measure() {
  isPhone.value = window.innerWidth <= 767
  availableWidth.value = workspaceRef.value?.clientWidth || window.innerWidth
  if (!isPhone.value) setWidth(listWidth.value)
}
watch(listWidth, width => { try { localStorage.setItem('cloud-mail:list-width', String(width)) } catch { /* storage optional */ } })
onMounted(() => {
  measure()
  observer = new ResizeObserver(measure)
  if (workspaceRef.value) observer.observe(workspaceRef.value)
  window.addEventListener('resize', measure)
})
onBeforeUnmount(() => { observer?.disconnect(); window.removeEventListener('resize', measure) })
</script>

<style scoped>
.mailbox-workspace {
  display: grid;
  grid-template-columns: clamp(270px, var(--mail-list-width), 48%) 6px minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  height: 100%;
  gap: 0;
  background: var(--cm-canvas);
  padding: 12px 12px 12px 0;
}
.mailbox-list-pane,.mailbox-reading-pane {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--cm-surface);
  border: 1px solid var(--cm-divider);
  border-radius: var(--cm-radius-lg);
}
.mailbox-resizer { cursor: col-resize; position: relative; touch-action: none; }
.mailbox-resizer:hover::after,.mailbox-resizer:focus-visible::after,.is-dragging .mailbox-resizer::after {
  content: ''; position: absolute; inset: 8px 2px; border-radius: 8px; background: var(--cm-sage);
}
.is-dragging { user-select: none; cursor: col-resize; }
.reading-empty { height: 100%; display: flex; flex-direction: column; gap: 10px; align-items: center; justify-content: center; padding: 24px; color: var(--cm-text-muted); text-align: center; }
.reading-empty h2 { font-size: 18px; font-weight: 600; color: var(--cm-text); }
.reading-empty p { max-width: 230px; font-size: 13px; }
.empty-symbol { display: grid; place-items: center; width: 68px; height: 68px; border-radius: 50%; color: var(--cm-text-muted); background: var(--cm-selected); margin-bottom: 3px; }
@media (max-width: 767px) {
  .mailbox-workspace { display: block; padding: 0; }
  .mailbox-list-pane,.mailbox-reading-pane { height: 100%; border: 0; border-radius: 0; }
  .mailbox-resizer,.mailbox-reading-pane { display: none; }
  .mailbox-workspace.has-message .mailbox-list-pane { display: none; }
  .mailbox-workspace.has-message .mailbox-reading-pane { display: block; }
}
</style>
