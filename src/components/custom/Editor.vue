<template>
  <div ref="vditorRef" class="flex-1 w-full min-h-0" />
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import Vditor from 'vditor'
import 'vditor/dist/index.css'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { useTheme } from '@/composables/useTheme'

interface Props {
  modelValue: string
  placeholder?: string
  height?: string
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请输入内容...',
  height: '100%',
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const { isMobile } = useLayoutMode()
const { isDark } = useTheme()

const vditorRef = ref<HTMLDivElement>()
let vditor: Vditor | null = null

const mobileToolbar = [
  'headings',
  'bold',
  'italic',
  'strike',
  '|',
  'check',
  'list',
  'ordered-list',
  'quote',
  'code',
  '|',
  'undo',
  'redo',
  'fullscreen',
]

const desktopToolbar = [
  'emoji',
  'headings',
  'bold',
  'italic',
  'strike',
  'link',
  '|',
  'list',
  'ordered-list',
  'check',
  'outdent',
  'indent',
  '|',
  'quote',
  'line',
  'code',
  'inline-code',
  'insert-before',
  'insert-after',
  '|',
  'table',
  'undo',
  'redo',
  '|',
  'fullscreen',
  'edit-mode',
  {
    name: 'more',
    toolbar: [
      'both',
      'code-theme',
      'content-theme',
      'export',
      'outline',
      'preview',
    ],
  },
]

const applyVditorTheme = (dark: boolean) => {
  if (!vditor) return
  try {
    vditor.setTheme(
      dark ? 'dark' : 'classic',
      dark ? 'dark' : 'light',
      dark ? 'github-dark' : 'github',
      '/vditor/dist/css/content-theme',
    )
  } catch (error) {
    console.warn('Vditor setTheme error:', error)
  }
}

const initVditor = async () => {
  if (!vditorRef.value) return

  const dark = isDark.value
  vditor = new Vditor(vditorRef.value, {
    cdn: '/vditor',
    mode: 'ir',
    height: props.height,
    width: '100%',
    placeholder: props.placeholder,
    value: props.modelValue,
    input: (value: string) => {
      emit('update:modelValue', value)
    },
    cache: {
      enable: false,
    },
    preview: {
      delay: 100,
      mode: 'both',
      theme: {
        current: dark ? 'dark' : 'light',
        path: '/vditor/dist/css/content-theme',
      },
      hljs: {
        style: dark ? 'github-dark' : 'github',
      },
    },
    toolbar: isMobile.value ? mobileToolbar : desktopToolbar,
    counter: {
      enable: true,
      type: 'text',
    },
    theme: dark ? 'dark' : 'classic',
    tab: '  ',
    resize: {
      enable: false,
    },
    after: () => {
      const irElement = vditorRef.value?.querySelector('.vditor-ir') as HTMLElement | null
      if (irElement) {
        irElement.style.overflowY = 'auto'
        irElement.style.height = '100%'
      }
    },
  })
}

watch(
  () => props.modelValue,
  (newContent) => {
    if (vditor && vditor.getValue() !== newContent) {
      try {
        vditor.setValue(newContent)
      } catch (error) {
        console.warn('Vditor setValue error:', error)
      }
    }
  },
)

watch(isDark, (dark) => {
  applyVditorTheme(dark)
})

onMounted(async () => {
  await nextTick()
  initVditor()
})

onUnmounted(() => {
  if (vditor) {
    try {
      if (typeof vditor.destroy === 'function') {
        vditor.destroy()
      }
    } catch (error) {
      console.warn('Vditor destroy error:', error)
    }
    vditor = null
  }
})
</script>

<style scoped>
:deep(.vditor) {
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: var(--background);
  color: var(--foreground);
  --border-color: var(--border);
  --second-color: var(--muted-foreground);
  --panel-background-color: var(--surface-subtle);
  --panel-shadow: 0 4px 16px rgba(15, 23, 42, 0.12);
  --toolbar-background-color: var(--surface-subtle);
  --toolbar-icon-color: var(--muted-foreground);
  --toolbar-icon-hover-color: var(--foreground);
  --textarea-background-color: var(--background);
  --textarea-text-color: var(--foreground);
  --hover-background-color: var(--accent);
}

:deep(.vditor-toolbar) {
  border-bottom: 1px solid var(--border);
  border-top-left-radius: 0.5rem;
  border-top-right-radius: 0.5rem;
  background-color: var(--surface-subtle);
  min-height: 40px;
  height: auto;
  flex-shrink: 0;
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  overflow-x: auto;
  overflow-y: hidden;
  white-space: nowrap;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}

:deep(.vditor-toolbar::-webkit-scrollbar) {
  display: none;
}

:deep(.vditor-toolbar__item) {
  flex-shrink: 0;
}

:deep(.vditor-content) {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background-color: var(--background);
}

:deep(.vditor-ir) {
  flex: 1;
  background-color: var(--background);
  color: var(--foreground);
  overflow-y: auto;
  min-height: 0;
}
</style>
