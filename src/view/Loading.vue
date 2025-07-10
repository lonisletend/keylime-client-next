<template>
  <div class="min-h-screen bg-gray-50 flex items-center justify-center">
    <div class="text-center">
      <!-- Logo区域 -->
      <div class="flex items-center justify-center mb-8">
        <img src="@/assets/logo.png" alt="Logo" class="h-12">
        <span class="ml-3 text-4xl font-bold text-gray-900">Keylime</span>
      </div>
      
      <!-- 加载动画 -->
      <div class="mb-6">
        <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
      </div>
      
      <!-- 错误信息 -->
      <div v-if="errorMessage" class="mt-6 max-w-md mx-auto">
        <div class="bg-red-50 border border-red-200 rounded-md p-4">
          <div class="flex">
            <div class="flex-shrink-0">
              <svg class="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
              </svg>
            </div>
            <div class="ml-3">
              <p class="text-sm text-red-800">{{ errorMessage }}</p>
            </div>
          </div>
        </div>
        
        <!-- 重试按钮 -->
        <button
          @click="initializeAuth"
          class="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors"
        >
          重试
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { initAuth, setUserInfo } from '@/api'

const router = useRouter()
const errorMessage = ref('')

const initializeAuth = async () => {
  errorMessage.value = ''
  
  try {
    console.log('开始初始化认证...')
    const response = await initAuth()
    
    if (response && response.code === 0) {
      // 初始化成功
      console.log('认证成功:', response)
      
      // 如果返回用户信息，设置用户信息
      if (response.data) {
        setUserInfo(response.data)
        // 跳转到主面板
        router.push({ name: 'Panel' })
      } else {
        // 认证失败，跳转到登录页
        console.log('认证失败，跳转到登录页')
        router.push({ name: 'Auth' })
      }
    } else {
      // 认证失败，跳转到登录页
      console.log('认证失败，跳转到登录页')
      router.push({ name: 'Auth' })
    }
  } catch (error: any) {
    console.error('初始化认证失败:', error)
    
    // 根据错误类型决定跳转或显示错误
    if (error.response) {
      const status = error.response.status
      
      if (status === 401 || status === 403) {
        // 未授权，跳转到登录页
        router.push({ name: 'Auth' })
      } else if (status >= 500) {
        // 服务器错误，显示错误信息和重试按钮
        errorMessage.value = '服务器暂时不可用，请稍后重试'
      } else {
        // 其他错误
        errorMessage.value = error.response.data?.message || '初始化失败，请重试'
      }
    } else if (error.request) {
      // 网络错误
      errorMessage.value = '网络连接失败，请检查网络连接后重试'
    } else {
      // 其他错误
      errorMessage.value = '系统初始化失败，请重试'
    }
  }
}

// 组件挂载时进行初始化
onMounted(() => {
  // 延迟一小段时间，让用户看到加载界面
  setTimeout(() => {
    initializeAuth()
  }, 800)
})
</script>

<style scoped>
/* 可以添加自定义样式 */
</style>
