<template>
  <div
    ref="editorRef"
    class="keylime-editor flex-1 w-full min-h-0"
    :style="heightStyle"
  />
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { createMarkalone, type MarkaloneInstance } from 'markalone'
import 'markalone/style.css'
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

const { isDark } = useTheme()

const editorRef = ref<HTMLDivElement>()
let editor: MarkaloneInstance | null = null

const heightStyle = computed(() => {
  return props.height ? { height: props.height } : undefined
})

const initEditor = () => {
  if (!editorRef.value) return
  editor = createMarkalone({
    container: editorRef.value,
    value: props.modelValue,
    placeholder: props.placeholder,
    theme: isDark.value ? 'dark' : 'light',
    tabSize: 2,
    onChange: (value: string) => {
      emit('update:modelValue', value)
    },
  })
}

watch(
  () => props.modelValue,
  (newContent) => {
    if (editor && editor.getValue() !== newContent) {
      editor.setValue(newContent)
    }
  },
)

watch(
  () => props.placeholder,
  (nextPlaceholder) => {
    editor?.setPlaceholder(nextPlaceholder)
  },
)

watch(isDark, (dark) => {
  editor?.setTheme(dark ? 'dark' : 'light')
})

onMounted(async () => {
  await nextTick()
  initEditor()
})

onUnmounted(() => {
  if (editor) {
    editor.destroy()
    editor = null
  }
})
</script>

<style scoped>
.keylime-editor {
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background-color: var(--background);
}

.keylime-editor :deep(.ma-root) {
  --ma-bg: var(--background);
  --ma-fg: var(--foreground);
  --ma-fg-muted: var(--muted-foreground);
  --ma-accent: var(--brand);
  --ma-accent-soft: var(--brand-soft);
  --ma-surface: var(--surface-subtle);
  --ma-code-inline-bg: var(--surface-subtle);
  --ma-border: var(--border);
  --ma-border-subtle: var(--border-subtle);
  --ma-selection: var(--brand-soft);
}
</style>
