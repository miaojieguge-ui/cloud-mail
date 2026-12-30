<template>
  <main class="main-workspace">
    <MailboxWorkspace v-if="personalMailbox" :mailbox="mailbox" />
    <router-view v-else class="main-view" v-slot="{ Component,route }">
      <keep-alive :include="['all-email','sys-setting','user','role','analysis','reg-key','draft']">
        <component :is="Component" :key="route.name"/>
      </keep-alive>
    </router-view>
    <Transition name="account-panel">
      <div v-if="accountShow" class="account-overlay" @click.self="uiStore.accountShow = false">
        <section class="account-panel" :aria-label="t('emailAccounts')">
          <div class="account-panel-header"><h2>{{ t('emailAccounts') }}</h2><button type="button" class="panel-close" :aria-label="t('closePanel')" @click="uiStore.accountShow = false"><Icon icon="lucide:x" width="20" height="20" /></button></div>
          <account class="account-panel-body" @selected="uiStore.accountShow = false" />
        </section>
      </div>
    </Transition>
  </main>
</template>
<script setup>
import MailboxWorkspace from '@/layout/mailbox/index.vue'
import { Icon } from '@iconify/vue'
import { useI18n } from 'vue-i18n'
import { mailboxFromRoute } from '@/utils/mailbox-layout.js'
import {useUiStore} from "@/store/ui.js";
import {useSettingStore} from "@/store/setting.js";
import {computed, defineAsyncComponent, watch} from "vue";
const account = defineAsyncComponent(() => import('@/layout/account/index.vue'))
import { useRoute } from 'vue-router'
import { hasPerm } from "@/perm/perm.js"

const settingStore = useSettingStore()
const uiStore = useUiStore();
const route = useRoute()
const {t} = useI18n()
const mailbox = computed(() => mailboxFromRoute(route))
const personalMailbox = computed(() => ['inbox','sent','starred'].includes(mailbox.value))

let elNotification = null

const accountShow = computed(() => {
  return uiStore.accountShow && settingStore.settings.manyEmail === 0 && hasPerm('account:query')
})

watch(() => uiStore.changeNotice, () => {

  const settings = settingStore.settings

  let data = {
    notice: settings.notice,
    noticeWidth: settings.noticeWidth,
    noticeTitle: settings.noticeTitle,
    noticeContent: settings.noticeContent,
    noticeType: settings.noticeType,
    noticeDuration: settings.noticeDuration,
    noticePosition: settings.noticePosition,
    noticeOffset: settings.noticeOffset
  }

  showNotice(data)
})

watch(() => uiStore.changePreview, () => {
  showNotice(uiStore.previewData)
})

function showNotice(data) {

  if (data.notice === 1) {
    return;
  }

  if (elNotification) {
    elNotification.close()
  }

  const style = document.createElement('style');
  style.innerHTML = `
  .custom-notice.el-notification {
    --el-notification-width: min(${data.noticeWidth}px,calc(100% - 30px)) !important;
  }
  `;

  document.head.appendChild(style);

  elNotification = ElNotification({
    title: data.noticeTitle,
    message: `<div style="width: 100%;height: 100%;">${data.noticeContent}</div>`,
    type: data.noticeType === 'none' ? '' : data.noticeType,
    duration: data.noticeDuration,
    position: data.noticePosition,
    offset: data.noticeOffset,
    dangerouslyUseHTMLString: true,
    customClass: 'custom-notice'
  })
}

</script>
<style scoped>
.main-workspace { height: calc(100% - var(--cm-header-height)); min-height: 0; min-width: 0; position: relative; overflow: hidden; background: var(--cm-canvas); }
.main-view { height: 100%; min-width: 0; background: var(--cm-surface); overflow: auto; }
.account-overlay { position: absolute; inset: 0; z-index: 30; display: flex; align-items: flex-start; padding: 12px; background: var(--cm-overlay); }
.account-panel { width: min(360px, 100%); height: min(640px, 100%); display: flex; flex-direction: column; overflow: hidden; min-height: 0; background: var(--cm-surface); border: 1px solid var(--cm-divider); border-radius: var(--cm-radius-lg); box-shadow: var(--cm-shadow-md); }
.account-panel-header { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px; border-bottom: 1px solid var(--cm-divider); }
.account-panel-header h2 { font-size: 16px; font-weight: 600; }
.panel-close { display: grid; place-items: center; width: 32px; height: 32px; border-radius: var(--cm-radius-sm); color: var(--cm-text); cursor: pointer; }
.panel-close:hover { background: var(--cm-hover); }
.account-panel-body { flex: 1; min-height: 0; }
.account-panel-enter-active,.account-panel-leave-active { transition: opacity var(--cm-duration) var(--cm-ease); }
.account-panel-enter-from,.account-panel-leave-to { opacity: 0; }
@media (max-width: 767px) { .account-overlay { padding: 8px; } }
</style>
