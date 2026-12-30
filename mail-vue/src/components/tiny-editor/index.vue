<template>
  <div class="editor-box" :aria-busy="status === 'loading'">
    <textarea ref="editorRef" class="editor-source" :aria-label="t('messageBody')"></textarea>
    <div v-if="status !== 'ready'" class="editor-status" role="status">
      <template v-if="status === 'error'">
        <Icon icon="lucide:alert-circle" width="28" height="28"/>
        <strong>{{ t('editorUnavailable') }}</strong>
        <span>{{ t('editorRetryHint') }}</span>
        <el-button @click="initialize" size="small">{{ t('retryEditor') }}</el-button>
      </template>
      <template v-else>
        <loading class="loading" />
        <span>{{ t('editorLoading') }}</span>
      </template>
    </div>
  </div>
</template>

<script setup>
import {ref, onMounted, onBeforeUnmount, watch, nextTick, shallowRef, computed} from 'vue'
import {Icon} from '@iconify/vue'
import loading from '@/components/loading/index.vue'
import {useI18n} from 'vue-i18n'
import {useUiStore} from '@/store/ui.js'
import {loadTinyMCE} from '@/utils/tinymce-loader.js'

const props = defineProps({
  defValue: {type: String, default: ''},
  active: {type: Boolean, default: false}
})
const emit = defineEmits(['change', 'focus', 'ready', 'normalized'])
const {locale, t} = useI18n()
const uiStore = useUiStore()
const editor = shallowRef(null)
const editorRef = ref(null)
const status = ref('idle')
const buffer = ref(props.defValue)
const editorText = ref('')
const themeKey = computed(() => (uiStore.dark ? 'dark' : 'light') + ':' + locale.value)
const baseUrl = new URL(import.meta.env.BASE_URL + 'tinymce/', window.location.origin).pathname
let configuredKey = ''
let pending = false
let disposed = false
let wantsFocus = false
let initializingEditor = null
let applyingContent = false

defineExpose({clearEditor, focus, getContent, getText})

watch(() => props.defValue, value => {
  if (value === buffer.value) return
  buffer.value = value || ''
  if (status.value === 'ready' && editor.value) applyContent(editor.value, buffer.value)
})
watch(() => props.active, active => {
  if (active) initialize()
})
watch(themeKey, () => {
  if (props.active) initialize()
})
onMounted(() => { if (props.active) initialize() })
onBeforeUnmount(() => {
  disposed = true
  editor.value?.remove()
  if (initializingEditor && initializingEditor !== editor.value) initializingEditor.remove()
})

function clearEditor() {
  buffer.value = ''
  editorText.value = ''
  if (editor.value && status.value === 'ready') {
    applyingContent = true
    try { editor.value.setContent('') }
    finally { applyingContent = false }
  }
}
function applyContent(instance, source) {
  applyingContent = true
  try {
    instance.setContent(source)
    buffer.value = instance.getContent()
    editorText.value = instance.getContent({format:'text'})
    emit('normalized', {previous:source, content:buffer.value, text:editorText.value})
  } finally { applyingContent = false }
}

function focus() {
  wantsFocus = true
  if (props.active && status.value === 'ready' && configuredKey === themeKey.value) {
    wantsFocus = false
    nextTick(() => editor.value?.focus())
  }
}

function getContent() {
  return status.value === 'ready' && editor.value ? editor.value.getContent() : buffer.value
}
function getText() {
  return status.value === 'ready' && editor.value ? editor.value.getContent({format: 'text'}) : editorText.value
}

async function initialize() {
  if (disposed || pending || !props.active) return
  if (status.value === 'ready' && configuredKey === themeKey.value) {
    if (wantsFocus) focus()
    return
  }
  pending = true
  const key = themeKey.value
  if (editor.value) {
    // The buffer is updated on every input. Preserve the latest text across theme/language changes.
    buffer.value = editor.value.getContent()
    editorText.value = editor.value.getContent({format: 'text'})
    editor.value.remove()
    editor.value = null
  }
  status.value = 'loading'
  emit('ready', false)
  try {
    await nextTick()
    const tiny = await loadTinyMCE(baseUrl)
    if (disposed || !editorRef.value) return
    const dark = uiStore.dark
    const language = locale.value === 'zh' ? 'zh_CN' : 'en'
    const instances = await tiny.init({
      target: editorRef.value,
      base_url: baseUrl.replace(/\/$/, ''),
      suffix: '.min',
      statusbar: false,
      height: '100%',
      forced_root_block: 'div',
      skin: dark ? 'oxide-dark' : 'oxide',
      content_css: [dark ? 'dark' : 'default', baseUrl + 'css/index.css'],
      content_style: `:root { --scrollbar-track-color: ${dark ? '#262B26' : '#FFFFFF'}; --scrollbar-thumb-color: ${dark ? '#8D9095' : '#A8ABB2'}; } body { font-family: Arial, sans-serif; font-size: 14px; line-height: 1.65; }`,
      plugins: 'link image advlist lists emoticons fullscreen table preview code',
      toolbar: 'undo redo | bold italic underline forecolor backcolor fontsize | alignleft aligncenter alignright alignjustify | outdent indent | bullist numlist | link image emoticons table | code preview fullscreen',
      toolbar_mode: 'wrap',
      font_size_formats: '8px 10px 12px 14px 16px 18px 24px 36px',
      language,
      menubar: false,
      license_key: 'gpl',
      noneditable_class: 'mceNonEditable',
      branding: false,
      file_picker_types: 'image',
      image_dimensions: false,
      image_description: false,
      link_title: false,
      setup: ed => {
        initializingEditor = ed
        ed.on('input change undo redo', () => {
          if (applyingContent || status.value !== 'ready' || editor.value !== ed) return
          buffer.value = ed.getContent()
          editorText.value = ed.getContent({format: 'text'})
          emit('change', buffer.value, editorText.value)
        })
        ed.on('focus', () => emit('focus'))
      },
      file_picker_callback: (callback, value, meta) => {
        if (meta.filetype !== 'image') return
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = 'image/*'
        input.addEventListener('change', () => {
          const file = input.files?.[0]
          if (!file) return
          const reader = new FileReader()
          reader.onload = () => {
            const ed = editor.value
            if (!ed) return
            const id = 'blobid' + Date.now()
            const blobCache = ed.editorUpload.blobCache
            const blobInfo = blobCache.create(id, file, String(reader.result).split(',')[1])
            blobCache.add(blobInfo)
            callback(blobInfo.blobUri(), {title: file.name})
          }
          reader.readAsDataURL(file)
        }, {once: true})
        input.click()
      }
    })
    const instance = instances?.[0]
    initializingEditor = null
    if (disposed) { instance?.remove(); return }
    if (!instance) throw new Error('TinyMCE editor unavailable')
    editor.value = instance
    applyContent(instance, buffer.value || '')
    configuredKey = key
    status.value = 'ready'
    emit('ready', true)
    if (wantsFocus && props.active) focus()
  } catch (error) {
    console.warn('Cloud Mail: editor initialization failed', error)
    initializingEditor?.remove()
    initializingEditor = null
    editor.value = null
    status.value = 'error'
    emit('ready', false)
  } finally {
    pending = false
    if (!disposed && props.active && configuredKey !== themeKey.value && status.value === 'ready') initialize()
  }
}
</script>

<style scoped>
.editor-box { position:relative; height:100%; width:100%; min-height:0; min-width:0; overflow:hidden; background:var(--cm-surface); }
.editor-source { width:100%; height:100%; resize:none; border:0; }
.editor-status { position:absolute; inset:0; display:flex; flex-direction:column; gap:10px; align-items:center; justify-content:center; text-align:center; padding:20px; background:var(--cm-surface); z-index:2; color:var(--cm-text-muted); }
.editor-status strong { color:var(--cm-text); font-size:14px; }
.editor-status span { font-size:12px; }
:deep(.tox-tinymce) { border:0; border-radius:0; }
:deep(.tox .tox-editor-header) { box-shadow:none; border-bottom:1px solid var(--cm-divider); }
:deep(.tox-toolbar__group) { padding-left:5px; padding-right:5px; }
:deep(.tox .tox-edit-area::before) { border:0; }
:deep(.tox.tox-tinymce.tox-fullscreen) { background:var(--cm-surface); }
</style>
