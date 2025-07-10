<template>
  <div class="min-h-screen bg-gray-50 flex items-center justify-center">
    <div class="w-full max-w-md">
      <!-- Logo区域 -->
      <div class="text-center mb-8">
        <div class="flex items-center justify-center mb-4">
          <img src="@/assets/logo.png" alt="Logo" class="h-10">
          <span class="ml-3 text-3xl font-bold text-gray-900">Keylime</span>
        </div>
        <p class="text-gray-600 text-sm">计划管理系统</p>
      </div>

      <!-- 登录卡片 -->
      <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div class="mb-6">
          <h2 class="text-xl font-semibold text-gray-900 text-center">欢迎登录</h2>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-6">
          <!-- 用户名输入框 -->
          <div>
            <label for="username" class="block text-sm font-medium text-gray-700 mb-2">
              用户名
            </label>
            <input
              id="username"
              v-model="loginForm.username"
              name="username"
              type="text"
              required
              autocomplete="username"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
              placeholder="请输入用户名"
            />
          </div>

          <!-- 密码输入框 -->
          <div>
            <label for="password" class="block text-sm font-medium text-gray-700 mb-2">
              密码
            </label>
            <input
              id="password"
              v-model="loginForm.password"
              name="password"
              type="password"
              required
              autocomplete="current-password"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
              placeholder="请输入密码"
              @keyup.enter="handleLogin"
            />
          </div>

          <!-- 错误信息 -->
          <div v-if="errorMessage" class="bg-red-50 border border-red-200 rounded-md p-3">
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

          <!-- 登录按钮 -->
          <button
            type="submit"
            :disabled="loading"
            class="w-full flex justify-center items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <svg v-if="loading" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            {{ loading ? '登录中...' : '登录' }}
          </button>
        </form>
      </div>

      <!-- 底部信息 -->
      <div class="mt-8 text-center">
        <p class="text-xs text-gray-500">
          © 2025 Keylime. 保留所有权利。
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { authenticate, setToken, setUserInfo, type AuthForm } from '@/api'

const router = useRouter()

const loginForm = reactive<AuthForm>({
  username: '',
  password: ''
})

const loading = ref(false)
const errorMessage = ref('')

// 检查用户是否已经登录
onMounted(() => {
  // const userInfo = getUserInfo()
  // const token = localStorage.getItem('token')
  
  // if (token && userInfo && Object.keys(userInfo).length > 0) {
  //   // 用户已经登录，跳转到主页面
  //   router.push({ name: 'Panel' })
  // }
})

const handleLogin = async () => {
  if (!loginForm.username || !loginForm.password) {
    errorMessage.value = '请输入用户名和密码'
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    const response = await authenticate(loginForm)
    
    if (response && response.code === 0) {
      // 从响应中提取 token 和 user 信息
      const { token, user } = response.data || response
      
      if (token) {
        setToken(token)
      }
      
      if (user) {
        setUserInfo(user)
      }

      // 登录成功，跳转到主页面
      router.push({ name: 'Panel' })
    } else {
      errorMessage.value = response?.message || '登录失败，请检查用户名和密码'
    }
  } catch (error: any) {
    console.error('Login error:', error)
    
    // 处理不同类型的错误
    if (error.response) {
      const status = error.response.status
      const data = error.response.data
      
      if (status === 401) {
        errorMessage.value = '用户名或密码错误'
      } else if (status === 403) {
        errorMessage.value = '账户被禁用，请联系管理员'
      } else if (status >= 500) {
        errorMessage.value = '服务器错误，请稍后重试'
      } else {
        errorMessage.value = data?.message || '登录失败，请稍后重试'
      }
    } else if (error.request) {
      errorMessage.value = '网络连接失败，请检查网络连接'
    } else {
      errorMessage.value = '登录过程中发生错误，请稍后重试'
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* 可以添加自定义样式 */
</style>
