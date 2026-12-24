<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  HomeIcon,
  FolderIcon,
  CalendarCheck,
  LogOutIcon,
  Timer,
  Pause,
  Play,
  Square,
  Smartphone,
  ChevronRight,
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { clearLocalInfo, logout, getUserInfo, type User } from '@/api'
import { useCategories } from '@/composables/useCategories'
import { usePomodoro } from '@/composables/usePomodoro'
import { useLayoutMode } from '@/composables/useLayoutMode'

const router = useRouter()
const { categories, categoriesLoading, loadCategories, resetCategories } = useCategories()
const pomodoro = usePomodoro()
const { isMobile } = useLayoutMode()

const userInfo = ref<User>({})
const avatarFailed = ref(false)
const loggingOut = ref(false)

const userInitial = computed(() => {
  return (userInfo.value.username || 'K').slice(0, 1).toUpperCase()
})

onMounted(async () => {
  userInfo.value = getUserInfo()
  await loadCategories()
})

function openAllPlans() {
  router.push({ name: 'PlanMode' })
}

function openCategory(categoryId: number) {
  router.push({ name: 'PlanMode', query: { categoryId: String(categoryId) } })
}

function openSchedule() {
  router.push({ name: 'ScheduleMode' })
}

function openPomodoroTask() {
  if (pomodoro.activeTaskId.value) {
    router.push({ name: 'ScheduleMode', params: { taskId: String(pomodoro.activeTaskId.value) } })
  } else {
    router.push({ name: 'ScheduleMode' })
  }
}

async function handleLogout() {
  if (loggingOut.value) return
  loggingOut.value = true
  try {
    await logout()
  } catch (error) {
    console.error('Logout error:', error)
  } finally {
    clearLocalInfo()
    resetCategories()
    loggingOut.value = false
    router.replace({ name: 'Auth' })
  }
}
</script>

<template>
  <div class="w-full bg-gray-50 lg:h-full lg:overflow-y-auto">
    <!-- 移动端顶部固定栏（不透明纯白，消除 iOS 26 顶部模糊） -->
    <header v-if="isMobile" class="fixed top-0 inset-x-0 z-30 bg-white pt-safe border-b border-slate-100">
      <div class="max-w-2xl mx-auto h-12 px-4 flex items-center justify-between">
        <h1 class="text-lg font-semibold text-slate-900">我的</h1>
      </div>
    </header>

    <div class="max-w-2xl mx-auto w-full px-4 py-4 lg:py-5 space-y-4">
      <div v-if="!isMobile" class="flex items-center justify-between px-1">
        <h1 class="text-xl font-semibold text-slate-900">我的</h1>
      </div>

      <!-- 用户信息卡片 -->
      <div class="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-xs">
        <img
          v-if="userInfo.gravatar && !avatarFailed"
          :src="userInfo.gravatar"
          class="h-14 w-14 rounded-full border border-slate-200 object-cover flex-shrink-0"
          alt="avatar"
          @error="avatarFailed = true"
        />
        <div
          v-else
          class="h-14 w-14 rounded-full bg-green-100 text-green-700 text-xl font-bold flex items-center justify-center flex-shrink-0"
        >
          {{ userInitial }}
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-lg font-semibold text-slate-900 truncate">
            {{ userInfo.username || 'Keylime 用户' }}
          </div>
          <div class="text-sm text-slate-500 truncate">
            {{ userInfo.email || '未绑定邮箱' }}
          </div>
        </div>
      </div>

      <!-- 活跃番茄钟快捷控制卡片 -->
      <div
        v-if="pomodoro.hasActiveSession.value"
        class="bg-white rounded-xl border border-emerald-200 p-4 space-y-3 shadow-xs"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2 text-emerald-700 font-medium text-sm">
            <Timer class="h-4 w-4" />
            <span>{{ pomodoro.isRunning.value ? '番茄专注进行中' : '番茄专注已暂停' }}</span>
          </div>
          <span class="font-mono text-xl font-bold text-[#42B983]">
            {{ pomodoro.formatTime(pomodoro.remainingTime.value) }}
          </span>
        </div>
        <div v-if="pomodoro.activeTaskTitle.value" class="text-sm text-slate-600 truncate">
          关联任务：{{ pomodoro.activeTaskTitle.value }}
        </div>
        <div class="flex items-center gap-2">
          <Button
            variant="outline"
            class="flex-1 h-10"
            @click="pomodoro.toggleTimer()"
          >
            <Pause v-if="pomodoro.isRunning.value" class="h-4 w-4 mr-1.5" />
            <Play v-else class="h-4 w-4 mr-1.5" />
            {{ pomodoro.isRunning.value ? '暂停' : '继续' }}
          </Button>
          <Button
            variant="outline"
            class="h-10 text-red-600 hover:text-red-700"
            @click="pomodoro.stopTimer()"
          >
            <Square class="h-4 w-4 mr-1.5" />
            结束
          </Button>
          <Button
            v-if="pomodoro.activeTaskId.value"
            variant="default"
            class="h-10"
            @click="openPomodoroTask"
          >
            查看
          </Button>
        </div>
      </div>

      <!-- 计划分类快捷入口 -->
      <div class="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
        <div class="text-sm font-medium text-slate-500">计划分类</div>
        <div v-if="categoriesLoading" class="py-4 flex items-center justify-center text-sm text-slate-500">
          <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-slate-400 mr-2" />
          加载分类中...
        </div>
        <div v-else class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            class="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-3 text-left text-sm font-medium text-slate-800 hover:bg-slate-100 active:bg-slate-200 transition-colors"
            @click="openAllPlans"
          >
            <HomeIcon class="h-4 w-4 text-slate-600 flex-shrink-0" />
            <span class="truncate">全部计划</span>
          </button>
          <button
            v-for="cat in categories"
            :key="cat.id"
            type="button"
            class="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors"
            @click="openCategory(cat.id)"
          >
            <FolderIcon class="h-4 w-4 text-slate-500 flex-shrink-0" />
            <span class="truncate">{{ cat.name }}</span>
          </button>
        </div>
      </div>

      <!-- 快捷跳转 -->
      <div class="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <button
          type="button"
          class="w-full flex items-center justify-between px-4 py-3.5 text-sm text-slate-800 hover:bg-slate-50 active:bg-slate-100 transition-colors"
          @click="openSchedule"
        >
          <span class="flex items-center gap-2.5">
            <CalendarCheck class="h-4 w-4 text-slate-600" />
            今日日程
          </span>
          <ChevronRight class="h-4 w-4 text-slate-400" />
        </button>
      </div>

      <!-- PWA 使用提示 -->
      <div class="bg-white rounded-xl border border-slate-200 p-4 flex items-start gap-3 shadow-xs">
        <Smartphone class="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
        <div class="text-xs leading-relaxed text-slate-600">
          <div class="font-medium text-slate-800 text-sm mb-0.5">添加到主屏幕（PWA）</div>
          在手机或 iPad 浏览器菜单中选择「添加到主屏幕」，即可全屏独立运行 Keylime，并缓存编辑资源提升打开速度。
        </div>
      </div>

      <!-- 退出登录 -->
      <Button
        variant="outline"
        class="w-full h-11 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
        :disabled="loggingOut"
        @click="handleLogout"
      >
        <LogOutIcon class="h-4 w-4 mr-2" />
        {{ loggingOut ? '退出中...' : '退出登录' }}
      </Button>
    </div>
  </div>
</template>
