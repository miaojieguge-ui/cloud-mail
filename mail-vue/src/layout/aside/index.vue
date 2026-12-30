<template>
  <el-scrollbar class="scroll">
    <div>
      <div class="title" :class="{ 'title-display': titleUsesDisplayFont }">
        <img class="logo" :src="logoUrl" alt="" />
        <div>{{settingStore.settings.title}}</div>
      </div>
      <button v-perm="'email:send'" class="compose-bar" type="button" @click="openCompose">
        <Icon icon="lucide:plus" width="22" height="22" />
        <span>{{ $t('compose') }}</span>
      </button>
      <el-menu :collapse="false" text-color="var(--cm-text)" active-text-color="var(--cm-text)" style="margin-top: 6px">
        <el-menu-item @click="router.push({name: 'email'})" index="email"
                      :class="activeRoute === 'email' ? 'choose-item' : ''">
          <Icon icon="lucide:inbox" width="20" height="20" />
          <span class="menu-name" style="margin-left: 16px">{{$t('inbox')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'send'})" index="send" v-perm="'email:send'"
                      :class="activeRoute === 'send' ? 'choose-item' : ''">
          <Icon icon="lucide:send" width="20" height="20" />
          <span class="menu-name" style="margin-left: 16px">{{$t('sent')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'draft'})" index="draft" v-perm="'email:send'"
                      :class="route.meta.name === 'draft' ? 'choose-item' : ''">
          <Icon icon="lucide:file-text" width="19" height="19" />
          <span class="menu-name" style="margin-left: 17px">{{$t('drafts')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'star'})" index="star"
                      :class="activeRoute === 'star' ? 'choose-item' : ''">
          <Icon icon="lucide:star" width="20" height="20" />
          <span class="menu-name" style="margin-left: 16px">{{$t('starred')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'setting'})" index="setting"
                      :class="route.meta.name === 'setting' ? 'choose-item' : ''">
          <Icon icon="lucide:settings" width="20" height="20" />
          <span class="menu-name" style="margin-left: 16px">{{$t('settings')}}</span>
        </el-menu-item>
        <div class="manage-title" v-perm="['all-email:query','user:query','role:query','setting:query','analysis:query','reg-key:query']">
          <div>{{$t('manage')}}</div>
        </div>
        <el-menu-item @click="router.push({name: 'analysis'})" index="analysis" v-perm="'analysis:query'"
                      :class="route.meta.name === 'analysis' ? 'choose-item' : ''">
          <Icon icon="lucide:chart-no-axes-combined" width="24" height="24" />
          <span class="menu-name" style="margin-left: 13px">{{$t('analytics')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'user'})" index="setting" v-perm="'user:query'"
                      :class="route.meta.name === 'user' ? 'choose-item' : ''">
          <Icon icon="lucide:users" width="20" height="20" />
          <span class="menu-name" style="margin-left: 16px">{{$t('allUsers')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'all-email'})" index="all-email" v-perm="'all-email:query'"
                      :class="activeRoute === 'all-email' ? 'choose-item' : ''">
          <Icon icon="lucide:mail" width="22" height="22" />
          <span class="menu-name" style="margin-left: 15px">{{$t('allMail')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'role'})" index="setting" v-perm="'role:query'"
                      :class="route.meta.name === 'role' ? 'choose-item' : ''">
          <Icon icon="lucide:shield" width="22" height="22" />
          <span class="menu-name" style="margin-left: 15px">{{$t('permissions')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'reg-key'})" index="reg-key" v-perm="'reg-key:query'"
                      :class="route.meta.name === 'reg-key' ? 'choose-item' : ''">
          <Icon icon="lucide:key-round" width="22" height="22" />
          <span class="menu-name" style="margin-left: 15px">{{$t('inviteCode')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'sys-setting'})" index="sys-setting" v-perm="'setting:query'"
                      :class="route.meta.name === 'sys-setting' ? 'choose-item' : ''">
          <Icon icon="lucide:sliders-horizontal" width="18" height="18" style="margin-left: 2px" />
          <span class="menu-name" style="margin-left: 17px">{{$t('SystemSettings')}}</span>
        </el-menu-item>
      </el-menu>
    </div>
  </el-scrollbar>
</template>

<script setup>
import router from "@/router/index.js";
import {computed} from "vue";
import {mailboxFromRoute, MAILBOX_LIST_ROUTES} from '@/utils/mailbox-layout.js'
import { useRoute } from "vue-router";
import {Icon} from "@iconify/vue";
import {useSettingStore} from "@/store/setting.js";
import {useUiStore} from "@/store/ui.js";

const settingStore = useSettingStore();
const uiStore = useUiStore();
const route = useRoute();
const activeRoute = computed(() => MAILBOX_LIST_ROUTES[mailboxFromRoute(route)] || route.meta.name)
const logoUrl = `${import.meta.env.BASE_URL}mail.png`
const titleUsesDisplayFont = computed(() => !/\p{Script=Han}/u.test(settingStore.settings.title || ''))

function openCompose() {
  uiStore.writerRef.open()
}

</script>

<style lang="scss" scoped>

.title {
  margin: 10px 6px;
  height: 45px;
  border-radius: var(--cm-radius-sm);
  display: flex;
  position: relative;
  font-size: 18px;
  font-weight: 600;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  color: var(--cm-text);
  transition: color var(--cm-duration) var(--cm-ease);
  max-width: 240px;
  padding: 0 10px;
  > div {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    max-width: calc(240px - 20px - 32px - 5px);
  }

  .logo {
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    object-fit: contain;
  }

  .user-right-icon {
    align-self: center;
    position: absolute;
    font-size: 12px;
    right: 8px;
    color: var(--cm-text);
  }

}

.title.title-display {
  font-family: var(--cm-font-family);
  font-size: 20px;
  font-weight: 650;
}

.compose-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: calc(100% - 24px);
  height: 42px;
  margin-right: 12px;
  margin-left: 12px;
  margin-bottom: 15px;
  border: 0;
  border-radius: var(--cm-radius-sm);
  background: var(--cm-brand);
  color: var(--cm-on-brand);
  font-family: inherit;
  font-size: 15px;
  line-height: 1;
  cursor: pointer;

  &:hover {
    background: var(--cm-brand-hover);
  }

  @media (max-width: 767px) {
    display: none;
  }
}

.manage-title {
  margin-top: 12px;
  padding-left: 20px;
  color: var(--cm-text-muted);
}

.el-menu-item {
  margin: 3px 12px !important;
  border-radius: var(--cm-radius-sm);
  height: 36px;
  padding: 10px !important;
}

.choose-item {
  font-weight: 600;
  background: var(--aside-menu-active-background) !important;
}

@media (hover: hover) {
  .el-menu-item:hover {
    background: var(--cm-hover) !important;
  }
}

.menu-name {
  user-select: none;
}


:deep(.el-scrollbar__wrap--hidden-default ) {
  background: var(--aside-backgound) !important;
}

:deep(.el-menu-item) {
  background: var(--aside-backgound);
}

:deep(.el-menu) {
  background: var(--aside-backgound);
}

.el-menu {
  border-right: 0;
  width: var(--cm-sidebar-width);
}

:deep(.el-divider__text) {
  background: var(--aside-backgound);
  color: var(--cm-text-muted);
}

.scroll {

}
</style>


<style scoped>
.scroll { width: var(--cm-sidebar-width); background: var(--cm-sidebar); }
.title { margin: 11px 9px 14px; padding: 0 8px; max-width: calc(var(--cm-sidebar-width) - 18px); }
.title > div { max-width: calc(var(--cm-sidebar-width) - 62px); }
.title .logo { width: 31px; height: 31px; }
.compose-bar { height: 42px; margin: 0 12px 16px; width: calc(100% - 24px); font-weight: 600; }
.el-menu-item { height: 39px; margin: 3px 10px !important; padding: 10px 12px !important; }
.el-menu-item :deep(svg) { width: 19px; height: 19px; flex-shrink: 0; }
.menu-name { margin-left: 12px !important; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.manage-title { margin: 18px 12px 6px; padding: 12px 10px 0; border-top: 1px solid var(--cm-divider); font-size: 12px; font-weight: 500; }
</style>
