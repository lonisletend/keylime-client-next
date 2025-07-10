<template>
  <div 
    ref="vditorRef" 
    class="flex-1 w-full border border-gray-300 rounded-md min-h-0"
  ></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import Vditor from 'vditor'
import 'vditor/dist/index.css'

// 定义 props 和 emits
interface Props {
  modelValue: string
  placeholder?: string
  height?: string
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请输入内容...',
  height: '100%'
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

// vditor 实例引用
const vditorRef = ref<HTMLDivElement>()
let vditor: Vditor | null = null

// 初始化 vditor
const initVditor = async () => {
  if (!vditorRef.value) return
  
  vditor = new Vditor(vditorRef.value, {
    mode: 'ir', // 实时渲染模式
    height: props.height,
    width: '100%',
    placeholder: props.placeholder,
    value: props.modelValue,
    input: (value: string) => {
      // 实时同步内容到父组件
      emit('update:modelValue', value)
    },
    cache: {
      enable: false, // 禁用缓存，避免内容冲突
    },
    preview: {
      delay: 100,
      mode: 'both',
      hljs: {
        style: 'github',
      },
    },
    toolbar: [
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
      }
    ],
    counter: {
      enable: true,
      type: 'text',
    },
    theme: 'classic',
    tab: '  ', // 设置 tab 为两个空格
    resize: {
      enable: false, // 禁用手动调整大小
    },
    after: () => {
      // 编辑器初始化完成后，确保滚动功能正常
      const irElement = vditorRef.value?.querySelector('.vditor-ir') as HTMLElement
      if (irElement) {
        irElement.style.overflowY = 'auto'
        irElement.style.height = '100%'
      }
    }
  })
}

// 监听 modelValue 变化，同步到 vditor
watch(() => props.modelValue, (newContent) => {
  if (vditor && vditor.getValue() !== newContent) {
    try {
      vditor.setValue(newContent)
    } catch (error) {
      console.warn('Vditor setValue error:', error)
    }
  }
}, { deep: true })

// 组件挂载时初始化 vditor
onMounted(async () => {
  await nextTick()
  initVditor()
})

// 组件卸载时销毁 vditor 实例
onUnmounted(() => {
  if (vditor) {
    try {
      // 检查 vditor 实例是否有 destroy 方法且实例有效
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
/* vditor 编辑器样式自定义 */
:deep(.vditor) {
  border: 1px solid #e5e7eb;
  border-radius: 0.375rem;
  height: 100%;
  display: flex;
  flex-direction: column;
}

:deep(.vditor-toolbar) {
  border-bottom: 1px solid #e5e7eb;
  border-top-left-radius: 0.375rem;
  border-top-right-radius: 0.375rem;
  background-color: #f9fafb;
  height: 40px;
  flex-shrink: 0;
}

:deep(.vditor-content) {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

:deep(.vditor-ir) {
  flex: 1;
  background-color: white;
  overflow-y: auto;
  min-height: 0;
}

:deep(.vditor-ir .vditor-reset) {
  padding: 1rem;
  font-size: 14px;
  line-height: 1.6;
  min-height: calc(100% - 2rem);
}

:deep(.vditor-counter) {
  border-top: 1px solid #e5e7eb;
  border-bottom-left-radius: 0.375rem;
  border-bottom-right-radius: 0.375rem;
  background-color: #f9fafb;
  color: #6b7280;
  height: 24px;
  flex-shrink: 0;
  padding: 0 8px;
  display: flex;
  align-items: center;
  font-size: 12px;
}

/* 移除聚焦边框效果，保持扁平样式 */
:deep(.vditor:focus-within) {
  outline: none;
  border-color: #d1d5db;
}

/* 确保编辑器内容可以正确滚动 */
:deep(.vditor-ir pre.vditor-reset) {
  overflow-y: auto;
  max-height: none;
}

/* 修复底部边框显示问题 */
:deep(.vditor-content) {
  border-bottom-left-radius: 0.375rem;
  border-bottom-right-radius: 0.375rem;
}

/* 确保编辑器高度计算正确 */
.flex-1.min-h-0 {
  height: 0;
  flex-grow: 1;
}
</style>
