<template>
  <div class="min-h-dvh w-full bg-canvas flex items-center justify-center px-4 py-8 pt-safe pb-safe">
    <div class="w-full max-w-md">
      <!-- Logo区域 -->
      <div class="text-center mb-8">
        <div class="flex items-center justify-center mb-3">
          <img src="@/assets/logo.png" alt="Logo" class="h-10 w-10" />
          <span class="ml-3 text-3xl font-bold tracking-tight text-foreground">Keylime</span>
        </div>
        <p class="text-muted-foreground text-sm">计划管理系统</p>
      </div>

      <!-- 登录卡片 -->
      <div class="bg-background rounded-2xl shadow-xs border border-border p-6 sm:p-8">
        <div class="mb-6">
          <h2 class="text-xl font-semibold text-foreground text-center">欢迎登录</h2>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-5">
          <!-- 用户名输入框 -->
          <div class="space-y-2">
            <Label for="username">用户名</Label>
            <Input
              id="username"
              v-model="loginForm.username"
              name="username"
              type="text"
              required
              autocomplete="username"
              class="h-11 sm:h-10"
              placeholder="请输入用户名"
            />
          </div>

          <!-- 密码输入框 -->
          <div class="space-y-2">
            <Label for="password">密码</Label>
            <Input
              id="password"
              v-model="loginForm.password"
              name="password"
              type="password"
              required
              autocomplete="current-password"
              class="h-11 sm:h-10"
              placeholder="请输入密码"
              @keyup.enter="handleLogin"
            />
          </div>

          <!-- 错误信息 -->
          <div
            v-if="errorMessage"
            class="flex items-start gap-2.5 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 rounded-lg p-3"
          >
            <AlertCircle class="h-4 w-4 text-rose-500 flex-shrink-0 mt-0.5" />
            <p class="text-sm text-rose-700 dark:text-rose-300 leading-snug">{{ errorMessage }}</p>
          </div>

          <!-- 登录按钮 -->
          <Button
            type="submit"
            :disabled="loading"
            class="w-full h-11 sm:h-10 text-base sm:text-sm font-medium cursor-pointer"
          >
            <Loader2 v-if="loading" class="h-4 w-4 animate-spin" />
            {{ loading ? '登录中...' : '登录' }}
          </Button>
        </form>
      </div>

      <!-- 底部信息 -->
      <div class="mt-8 text-center">
        <p class="text-xs text-muted-foreground tabular-nums">
          © {{ currentYear }} Keylime. 保留所有权利。
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AlertCircle, Loader2 } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authenticate, setToken, setUserInfo, type AuthForm } from '@/api'
import { useCategories } from '@/composables/useCategories'

const route = useRoute()
const router = useRouter()
const { resetCategories } = useCategories()
const currentYear = new Date().getFullYear()

onMounted(() => {
  resetCategories()
})

const loginForm = reactive<AuthForm>({
  username: '',
  password: '',
})

const loading = ref(false)
const errorMessage = ref('')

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
      const { token, user } = response.data || response

      if (token) {
        setToken(token)
      }

      if (user) {
        setUserInfo(user)
      }

      resetCategories()

      const redirectTarget = route.query.redirect
      if (typeof redirectTarget === 'string' && redirectTarget.startsWith('/') && !redirectTarget.startsWith('/auth')) {
        router.replace(redirectTarget)
      } else {
        router.replace({ name: 'PlanMode' })
      }
    } else {
      errorMessage.value = response?.message || '登录失败，请检查用户名和密码'
    }
  } catch (error: any) {
    console.error('Login error:', error)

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
