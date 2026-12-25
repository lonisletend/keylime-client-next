<template>
  <div class="min-h-dvh w-full bg-canvas flex items-center justify-center px-4 pt-safe pb-safe">
    <div class="text-center w-full max-w-md">
      <!-- Logo区域 -->
      <div class="flex items-center justify-center mb-8">
        <img src="@/assets/logo.png" alt="Logo" class="h-12 w-12" />
        <span class="ml-3 text-4xl font-bold tracking-tight text-foreground">Keylime</span>
      </div>

      <!-- 加载动画 -->
      <div v-if="!errorMessage" class="flex justify-center">
        <Loader2 class="h-8 w-8 animate-spin text-brand" />
      </div>

      <!-- 错误信息 -->
      <div v-else class="space-y-4">
        <div class="flex items-start gap-2.5 text-left bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 rounded-lg p-4">
          <AlertCircle class="h-5 w-5 text-rose-500 flex-shrink-0 mt-0.5" />
          <p class="text-sm text-rose-700 dark:text-rose-300 leading-relaxed">{{ errorMessage }}</p>
        </div>

        <Button class="h-10 px-6 cursor-pointer" @click="initializeAuth">
          重试
        </Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { AlertCircle, Loader2 } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { initAuth, setUserInfo } from '@/api'

const router = useRouter()
const errorMessage = ref('')

const initializeAuth = async () => {
  errorMessage.value = ''

  try {
    console.log('开始初始化认证...')
    const response = await initAuth()

    if (response && response.code === 0) {
      console.log('认证成功:', response)

      if (response.data) {
        setUserInfo(response.data)
        router.push({ name: 'Panel' })
      } else {
        console.log('认证失败，跳转到登录页')
        router.push({ name: 'Auth' })
      }
    } else {
      console.log('认证失败，跳转到登录页')
      router.push({ name: 'Auth' })
    }
  } catch (error: any) {
    console.error('初始化认证失败:', error)

    if (error.response) {
      const status = error.response.status

      if (status === 401 || status === 403) {
        router.push({ name: 'Auth' })
      } else if (status >= 500) {
        errorMessage.value = '服务器暂时不可用，请稍后重试'
      } else {
        errorMessage.value = error.response.data?.message || '初始化失败，请重试'
      }
    } else if (error.request) {
      errorMessage.value = '网络连接失败，请检查网络连接后重试'
    } else {
      errorMessage.value = '系统初始化失败，请重试'
    }
  }
}

onMounted(() => {
  setTimeout(() => {
    initializeAuth()
  }, 800)
})
</script>
