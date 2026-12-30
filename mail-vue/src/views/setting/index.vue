<template>
  <div class="settings-page">
    <el-scrollbar height="100%" class="settings-scroll">
      <div class="personal-settings">
        <header class="personal-heading"><h1>{{ $t('settings') }}</h1></header>
        <section class="personal-card profile-card">
          <div class="profile-summary">
            <div class="profile-avatar">{{ profileInitials }}</div>
            <div class="profile-heading"><h2>{{ userStore.user.name || userStore.user.email }}</h2><span>{{ userStore.user.email }}</span></div>
          </div>
          <h3>{{ $t('profile') }}</h3>
          <div class="personal-row">
            <label for="profile-name">{{ $t('username') }}</label>
            <div v-if="setNameShow" class="name-editor">
              <el-input id="profile-name" v-model="accountName" :aria-label="$t('username')" @keyup.enter="setName"/>
              <el-button type="primary" @click="setName">{{ $t('save') }}</el-button>
              <el-button @click="setNameShow = false">{{ $t('cancel') }}</el-button>
            </div>
            <div v-else class="row-value"><span>{{ userStore.user.name }}</span><el-button @click="showSetName">{{ $t('change') }}</el-button></div>
          </div>
          <div class="personal-row"><span>{{ $t('emailAccount') }}</span><div class="row-value"><span>{{ userStore.user.email }}</span></div></div>
          <div class="personal-row"><span>{{ $t('password') }}</span><div class="row-value"><el-button @click="pwdShow = true">{{ $t('changePwdBtn') }}</el-button></div></div>
        </section>
        <div class="preferences-grid">
          <section class="personal-card">
            <h3>{{ $t('language') }}</h3>
            <div class="personal-row compact-row">
              <label>{{ $t('preferredLanguage') }}</label>
              <el-select :model-value="langSelect" :aria-label="$t('preferredLanguage')" class="language-select" @change="changeLang">
                <el-option label="中文" value="zh" @pointerdown.prevent.stop="changeLang('zh')"/>
                <el-option label="English" value="en" @pointerdown.prevent.stop="changeLang('en')"/>
              </el-select>
            </div>
          </section>
          <section class="personal-card theme-panel">
            <h3 id="theme-label">{{ $t('themeStyle') }}</h3>
            <ThemeSelector/>
          </section>
        </div>
        <section class="personal-card">
          <h3>{{ $t('noticeTitle') }}</h3>
          <div class="personal-row"><span>{{ $t('noticeInfo') }}</span><div class="row-value"><el-button @click="uiStore.showNotice()">{{ $t('viewNotice') }}</el-button></div></div>
        </section>
        <section class="personal-card danger-card" v-perm="'my:delete'">
          <h3>{{ $t('deleteUser') }}</h3>
          <div class="danger-content"><p>{{ $t('delAccountMsg') }}</p><el-button type="danger" plain @click="deleteConfirm">{{ $t('deleteUserBtn') }}</el-button></div>
        </section>
      </div>
    </el-scrollbar>
    <el-dialog class="cm-admin-dialog" v-model="pwdShow" :title="$t('changePassword')" width="340">
      <div class="update-pwd">
        <el-input type="password" :aria-label="$t('newPassword')" :placeholder="$t('newPassword')" v-model="form.password" autocomplete="off" @keyup.enter="submitPwd"/>
        <el-input type="password" :aria-label="$t('confirmPassword')" :placeholder="$t('confirmPassword')" v-model="form.newPwd" autocomplete="off" @keyup.enter="submitPwd"/>
        <el-button type="primary" :loading="setPwdLoading" @click="submitPwd">{{ $t('save') }}</el-button>
      </div>
    </el-dialog>
  </div>
</template>
<script setup>
import {reactive, ref, computed, defineOptions} from 'vue'
import {resetPassword, userDelete} from "@/request/my.js";
import {useUserStore} from "@/store/user.js";
import router from "@/router/index.js";
import {accountSetName} from "@/request/account.js";
import {useAccountStore} from "@/store/account.js";
import {useI18n} from "vue-i18n";
import {useSettingStore} from "@/store/setting.js";
import {useUiStore} from "@/store/ui.js";
import ThemeSelector from "@/components/theme-selector/index.vue";

const { t } = useI18n()
const accountStore = useAccountStore()
const settingStore = useSettingStore()
const uiStore = useUiStore()
const userStore = useUserStore();
const profileInitials = computed(() => String(userStore.user.name || userStore.user.email || '?').trim().split(/[\s@._-]+/).filter(Boolean).slice(0,2).map(part => [...part][0]?.toUpperCase()).join('') || '?')
const setPwdLoading = ref(false)
const setNameShow = ref(false)
const accountName = ref(null)
const langSelect = ref(settingStore.lang)

defineOptions({
  name: 'setting'
})

function showSetName() {
  accountName.value = userStore.user.name
  setNameShow.value = true
}

function setName() {

  if (!accountName.value) {
    ElMessage({
      message: t('emptyUserNameMsg'),
      type: 'error',
      plain: true,
    })
    return;
  }

  setNameShow.value = false
  let name = accountName.value

  if (name === userStore.user.name) {
    return
  }

  userStore.user.name = accountName.value

  accountSetName(userStore.user.account.accountId,name).then(() => {
    ElMessage({
      message: t('saveSuccessMsg'),
      type: 'success',
      plain: true,
    })

    accountStore.changeUserAccountName = name

  }).catch(() => {
    userStore.user.name = name
  })
}

function changeLang(lang) {
  let setting = {}
  try {
    setting = JSON.parse(localStorage.getItem('setting') || '{}')
  } catch (e) {
    setting = {}
  }
  localStorage.setItem('setting', JSON.stringify({...setting, lang}))
  window.location.reload()
}

const pwdShow = ref(false)
const form = reactive({
  password: '',
  newPwd: '',
})

const deleteConfirm = () => {
  ElMessageBox.confirm(t('delAccountConfirm'), {
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
    type: 'warning'
  }).then(() => {
    userDelete().then(() => {
      localStorage.removeItem('token');
      router.replace('/login');
      ElMessage({
        message: t('delSuccessMsg'),
        type: 'success',
        plain: true,
      })
    })
  })
}


function submitPwd() {

  if (setPwdLoading.value) return

  if (!form.password) {
    ElMessage({
      message: t('emptyPwdMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  if (form.password.length < 6) {
    ElMessage({
      message: t('pwdLengthMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  if (form.password !== form.newPwd) {
    ElMessage({
      message: t('confirmPwdFailMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  setPwdLoading.value = true
  resetPassword(form.password).then(() => {
    ElMessage({
      message: t('saveSuccessMsg'),
      type: 'success',
      plain: true,
    })
    pwdShow.value = false
    setPwdLoading.value = false
    form.password = ''
    form.newPwd = ''
  }).catch(() => {
    setPwdLoading.value = false
  })

}

</script>
<style scoped>
.settings-page { height:100%; min-height:0; min-width:0; overflow:hidden; background:var(--cm-canvas); }
.personal-settings { max-width:1040px; margin:0 auto; padding:24px; display:flex; flex-direction:column; gap:16px; }
.personal-heading h1 { margin:0; font-size:26px; font-weight:650; letter-spacing:-.4px; color:var(--cm-text); }
.personal-card { min-width:0; background:var(--cm-surface); border:1px solid var(--cm-divider); border-radius:var(--cm-radius-lg); padding:20px 22px; }
.personal-card h3 { color:var(--cm-text); font-size:16px; font-weight:650; margin:0 0 14px; }
.profile-summary { display:flex; align-items:center; gap:15px; padding-bottom:20px; margin-bottom:18px; border-bottom:1px solid var(--cm-divider); }
.profile-avatar { width:58px; height:58px; flex-shrink:0; display:grid; place-items:center; border-radius:18px; background:var(--cm-selected); color:var(--cm-text); font-size:21px; font-weight:650; }
.profile-heading { min-width:0; }
.profile-heading h2 { margin:0 0 3px; font-size:19px; font-weight:650; overflow-wrap:anywhere; }
.profile-heading span { font-size:13px; color:var(--cm-text-muted); overflow-wrap:anywhere; }
.personal-row { display:grid; grid-template-columns:minmax(110px, 1fr) minmax(0,2fr); gap:14px; align-items:center; padding:13px 0; border-bottom:1px solid var(--cm-divider); color:var(--cm-text-muted); }
.personal-row:last-child { border-bottom:0; padding-bottom:0; }
.personal-row:first-of-type { padding-top:0; }
.row-value { display:flex; justify-content:flex-end; align-items:center; flex-wrap:wrap; gap:10px; color:var(--cm-text); min-width:0; text-align:right; }
.row-value span { overflow-wrap:anywhere; min-width:0; }
.name-editor { display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:7px; }
.name-editor .el-input { flex:1 1 125px; min-width:0; }
.name-editor .el-button+.el-button { margin-left:0; }
.preferences-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); align-items:start; gap:16px; }
.compact-row { grid-template-columns:1fr auto; align-items:center; }
.language-select { width:118px; max-width:100%; }
.theme-panel :deep(.theme-options) { max-width:100%; }
.danger-card h3 { color:var(--el-color-danger); }
.danger-content { display:flex; justify-content:space-between; gap:14px; align-items:center; flex-wrap:wrap; }
.danger-content p { flex:1 1 200px; color:var(--cm-text-muted); font-size:13px; margin:0; line-height:1.6; }
.update-pwd { display:flex; flex-direction:column; gap:14px; }
@media(max-width:767px) {
  .personal-settings { padding:14px; gap:12px; }
  .personal-heading h1 { font-size:22px; }
  .personal-card { padding:16px; border-radius:var(--cm-radius-md); }
  .preferences-grid { grid-template-columns:1fr; gap:12px; }
  .personal-row { grid-template-columns:minmax(75px,1fr) minmax(0,2fr); gap:8px; }
  .compact-row { grid-template-columns:1fr auto; }
  .profile-avatar { width:46px;height:46px;font-size:17px;border-radius:13px; }
  .profile-heading h2 { font-size:16px; }
}
</style>
