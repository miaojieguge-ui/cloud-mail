import {createApp} from 'vue';
import App from './App.vue';
import router from './router';
import './style.css';
import './icons/mailbox-icons.js';
import { init } from '@/init/init.js';
import { createPinia } from 'pinia';
import piniaPersistedState from 'pinia-plugin-persistedstate';
import 'element-plus/theme-chalk/dark/css-vars.css';
import 'nprogress/nprogress.css';
import perm from "@/perm/perm.js";
const pinia = createPinia().use(piniaPersistedState)
import i18n from "@/i18n/index.js";
const app = createApp(App).use(pinia)
try {
    await init()
    app.use(router).use(i18n).directive('perm', perm)
    app.config.devtools = import.meta.env.DEV
    app.mount('#app')
} catch (error) {
    console.error('Cloud Mail initialization failed', error)
    const lang = i18n.global.locale.value === 'zh' ? 'zh' : 'en'
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    document.title = 'Cloud Mail'
    document.getElementById('loading-first')?.remove()
    document.getElementById('startup-error-title').textContent = i18n.global.t('startupFailed')
    document.getElementById('startup-error-message').textContent = i18n.global.t('startupFailedHint')
    const retry = document.getElementById('startup-retry')
    retry.textContent = i18n.global.t('retry')
    retry.addEventListener('click', () => location.reload(), {once: true})
    document.getElementById('startup-error').hidden = false
    retry.focus()
}

