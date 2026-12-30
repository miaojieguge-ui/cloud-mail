import {useUserStore} from "@/store/user.js";
import {useSettingStore} from "@/store/setting.js";
import {useAccountStore} from "@/store/account.js";
import {loginUserInfo} from "@/request/my.js";
import {permsToRouter} from "@/perm/perm.js";
import router from "@/router";
import {websiteConfig} from "@/request/setting.js";
import i18n from "@/i18n/index.js";

export async function init() {
    // Keep the app title readable during startup and errors.

    const settingStore = useSettingStore();
    const userStore = useUserStore();
    const accountStore = useAccountStore();

    const token = localStorage.getItem('token');
    if (!settingStore.lang) {
        let lang = navigator.language.split('-')[0]
        lang = lang === 'zh' ? lang : 'en'
        settingStore.lang = lang
    }

    i18n.global.locale.value = settingStore.lang
    document.documentElement.lang = settingStore.lang === 'zh' ? 'zh-CN' : 'en'
    const startupRequest = {timeout: 15000}

    let setting = null;

    if (token) {
        const userPromise = loginUserInfo(startupRequest).catch(error => {
            // Only an expired login (handled by the existing API interceptor)
            // may continue to the sign-in page. A network failure is not a login.
            if (!localStorage.getItem('token')) return null
            throw error
        });

        const [s, user] = await Promise.all([websiteConfig(startupRequest), userPromise]);
        setting = s;
        settingStore.settings = setting;
        settingStore.domainList = setting.domainList;
        document.title = setting.title;

        if (localStorage.getItem('token') && (!user?.account || !Array.isArray(user.permKeys))) {
            throw new Error('Authenticated user information is unavailable')
        }
        if (user && localStorage.getItem('token')) {
            accountStore.currentAccountId = user.account.accountId;
            accountStore.currentAccount = user.account;
            userStore.user = user;

            const routers = permsToRouter(user.permKeys);
            routers.forEach(routerData => {
                router.addRoute('layout', routerData);
            });
        }

    } else {
        setting = await websiteConfig(startupRequest);
        settingStore.settings = setting;
        settingStore.domainList = setting.domainList;
        document.title = setting.title;
    }
}

