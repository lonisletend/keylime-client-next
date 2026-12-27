<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  HomeIcon,
  CalendarCheck,
  LogOutIcon,
  Timer,
  Pause,
  Play,
  Square,
  Smartphone,
  ChevronRight,
  Monitor,
  Sun,
  Moon,
  Loader2,
  Bell,
  BellOff,
  Send,
  Trash2,
  Laptop,
  AlertCircle,
  Info,
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { clearLocalInfo, logout, getUserInfo, type User } from '@/api'
import { useCategories } from '@/composables/useCategories'
import { usePomodoro } from '@/composables/usePomodoro'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { useTheme, type ThemeMode } from '@/composables/useTheme'
import { useWebPush, cleanupPushSubscriptionOnLogout } from '@/composables/useWebPush'
import { getCategoryDotClass } from '@/constants/ui'

const router = useRouter()
const { categories, categoriesLoading, loadCategories, resetCategories } = useCategories()
const pomodoro = usePomodoro()
const { isMobile, isDesktop } = useLayoutMode()
const { themeMode, setThemeMode } = useTheme()
const webPush = useWebPush()

const themeOptions: { value: ThemeMode; label: string; icon: typeof Monitor }[] = [
  { value: 'system', label: '跟随系统', icon: Monitor },
  { value: 'light', label: '浅色', icon: Sun },
  { value: 'dark', label: '深色', icon: Moon },
]

const userInfo = ref<User>({})
const avatarFailed = ref(false)
const loggingOut = ref(false)
const appVersion = __APP_VERSION__

const userInitial = computed(() => {
  return (userInfo.value.username || 'K').slice(0, 1).toUpperCase()
})

onMounted(async () => {
  userInfo.value = getUserInfo()
  await Promise.all([loadCategories(), webPush.init()])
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
    await cleanupPushSubscriptionOnLogout()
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
  <div
    :class="
      isDesktop
        ? 'flex-1 h-full bg-background rounded-2xl border border-border/80 shadow-2xs overflow-hidden flex flex-col min-w-0'
        : 'w-full bg-canvas'
    "
  >
    <!-- 桌面顶栏（统一 56px 水平基线） -->
    <header
      v-if="isDesktop"
      class="h-14 px-6 border-b border-border-subtle flex items-center justify-between flex-shrink-0"
    >
      <h1 class="text-lg font-semibold text-foreground">设置与账户</h1>
    </header>

    <!-- 移动端顶部固定栏（不透明背景，消除 iOS 26 顶部模糊） -->
    <header v-if="isMobile" class="fixed top-0 inset-x-0 z-30 bg-background pt-safe border-b border-border-subtle">
      <div class="max-w-3xl mx-auto h-12 px-4 flex items-center justify-between">
        <h1 class="text-base font-semibold text-foreground">我的</h1>
      </div>
    </header>

    <div :class="isDesktop ? 'flex-1 min-h-0 overflow-y-auto' : ''">
      <div class="max-w-3xl mx-auto w-full px-4 lg:px-6 py-4 lg:py-5 space-y-4">
        <!-- 用户信息卡片 -->
        <div class="bg-card rounded-xl border border-border p-4 flex items-center gap-3.5 shadow-2xs">
          <img
            v-if="userInfo.gravatar && !avatarFailed"
            :src="userInfo.gravatar"
            class="h-14 w-14 rounded-full border border-border object-cover flex-shrink-0"
            alt="avatar"
            @error="avatarFailed = true"
          />
          <div
            v-else
            class="h-14 w-14 rounded-full bg-brand-soft text-brand text-xl font-bold flex items-center justify-center flex-shrink-0"
          >
            {{ userInitial }}
          </div>
          <div class="min-w-0 flex-1">
            <div class="text-lg font-semibold text-foreground truncate">
              {{ userInfo.username || 'Keylime 用户' }}
            </div>
            <div class="text-sm text-muted-foreground truncate">
              {{ userInfo.email || '未绑定邮箱' }}
            </div>
          </div>
        </div>

        <!-- 外观主题切换 -->
        <div class="bg-card rounded-xl border border-border p-4 space-y-3 shadow-2xs">
          <div class="flex items-center justify-between">
            <span class="text-sm font-medium text-foreground">外观主题</span>
            <span class="text-xs text-muted-foreground">默认跟随系统自动切换</span>
          </div>
          <div class="grid grid-cols-3 gap-1.5 rounded-lg bg-subtle p-1">
            <button
              v-for="opt in themeOptions"
              :key="opt.value"
              type="button"
              class="flex items-center justify-center gap-1.5 h-9 rounded-md text-xs sm:text-sm font-medium transition-all cursor-pointer"
              :class="
                themeMode === opt.value
                  ? 'bg-background text-brand shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="setThemeMode(opt.value)"
            >
              <component :is="opt.icon" class="h-4 w-4 shrink-0" />
              <span>{{ opt.label }}</span>
            </button>
          </div>
        </div>

        <!-- 日程提醒（PWA Web Push） -->
        <div class="bg-card rounded-xl border border-border p-4 space-y-3 shadow-2xs">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <Bell class="h-4 w-4 text-brand flex-shrink-0" />
              <span class="text-sm font-medium text-foreground">日程提醒</span>
            </div>
            <span class="text-xs text-muted-foreground flex-shrink-0">
              日程开始前 {{ webPush.advanceMinutes.value }} 分钟自动推送
            </span>
          </div>

          <div
            v-if="webPush.loading.value"
            class="py-2 flex items-center text-xs text-muted-foreground"
          >
            <Loader2 class="animate-spin h-3.5 w-3.5 text-brand mr-2" />
            检查推送状态中...
          </div>

          <template v-else>
            <!-- 状态提示 -->
            <div
              v-if="!webPush.serverEnabled.value"
              class="flex items-start gap-2 rounded-lg border border-border bg-subtle px-3 py-2.5 text-xs leading-relaxed text-muted-foreground"
            >
              <AlertCircle class="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <span>服务端尚未配置 VAPID 推送密钥，请联系管理员配置后启用。</span>
            </div>

            <div
              v-else-if="webPush.supportState.value === 'ios-needs-pwa'"
              class="flex items-start gap-2 rounded-lg border border-border bg-subtle px-3 py-2.5 text-xs leading-relaxed text-muted-foreground"
            >
              <Smartphone class="h-4 w-4 text-brand flex-shrink-0 mt-0.5" />
              <span>iPhone / iPad 请先点击浏览器分享按钮「添加到主屏幕」，再从桌面图标打开即可开启推送。</span>
            </div>

            <div
              v-else-if="webPush.supportState.value === 'unsupported'"
              class="flex items-start gap-2 rounded-lg border border-border bg-subtle px-3 py-2.5 text-xs leading-relaxed text-muted-foreground"
            >
              <AlertCircle class="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
              <span>当前浏览器不支持 Web Push 推送通知。</span>
            </div>

            <div
              v-else-if="webPush.supportState.value === 'sw-unavailable'"
              class="flex items-start gap-2 rounded-lg border border-border bg-subtle px-3 py-2.5 text-xs leading-relaxed text-muted-foreground"
            >
              <AlertCircle class="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
              <span>当前环境未注册 Service Worker（如本地开发模式），请在 HTTPS 生产/预览环境开启。</span>
            </div>

            <div
              v-else-if="webPush.supportState.value === 'denied'"
              class="flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 px-3 py-2.5 text-xs leading-relaxed text-rose-700 dark:text-rose-300"
            >
              <AlertCircle class="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>通知权限已被浏览器拦截，请在浏览器或系统设置中允许通知后重试。</span>
            </div>

            <!-- 操作按钮 -->
            <div
              v-if="webPush.serverEnabled.value && (webPush.supportState.value === 'ready' || webPush.subscriptions.value.length > 0)"
              class="flex flex-wrap items-center gap-2"
            >
              <Button
                v-if="webPush.supportState.value === 'ready'"
                :variant="webPush.isSubscribed.value ? 'outline' : 'default'"
                size="sm"
                class="h-9 cursor-pointer"
                :disabled="webPush.submitting.value"
                @click="
                  webPush.isSubscribed.value
                    ? webPush.disableCurrentDevice()
                    : webPush.enableCurrentDevice()
                "
              >
                <Loader2 v-if="webPush.submitting.value" class="animate-spin h-4 w-4 mr-1.5" />
                <BellOff v-else-if="webPush.isSubscribed.value" class="h-4 w-4 mr-1.5" />
                <Bell v-else class="h-4 w-4 mr-1.5" />
                {{ webPush.isSubscribed.value ? '关闭本机通知' : '开启本机通知' }}
              </Button>

              <Button
                v-if="webPush.subscriptions.value.length > 0"
                variant="outline"
                size="sm"
                class="h-9 cursor-pointer"
                :disabled="webPush.testing.value"
                @click="webPush.sendTest()"
              >
                <Loader2 v-if="webPush.testing.value" class="animate-spin h-4 w-4 mr-1.5" />
                <Send v-else class="h-4 w-4 mr-1.5" />
                发送测试通知
              </Button>
            </div>

            <!-- 已绑定设备列表 -->
            <div
              v-if="webPush.subscriptions.value.length > 0"
              class="space-y-1.5 pt-2 border-t border-border-subtle"
            >
              <div class="text-xs text-muted-foreground">已开启通知的设备</div>
              <div
                v-for="item in webPush.subscriptions.value"
                :key="item.id"
                class="flex items-center justify-between gap-2 rounded-lg bg-subtle/70 px-3 py-2"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <Laptop class="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <span class="text-xs sm:text-sm text-foreground truncate">{{ item.deviceName }}</span>
                  <span
                    v-if="webPush.currentEndpointHash.value && item.endpointHash === webPush.currentEndpointHash.value"
                    class="inline-flex items-center rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-medium text-brand flex-shrink-0"
                  >
                    当前设备
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  class="h-7 w-7 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer flex-shrink-0"
                  title="移除该设备"
                  @click="webPush.removeDevice(item)"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </template>
        </div>

        <!-- 活跃番茄钟快捷控制卡片 -->
        <div
          v-if="pomodoro.hasActiveSession.value"
          class="bg-card rounded-xl border border-emerald-500/30 p-4 space-y-3 shadow-2xs"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 text-brand font-medium text-sm">
              <Timer class="h-4 w-4" />
              <span>{{ pomodoro.isRunning.value ? '番茄专注进行中' : '番茄专注已暂停' }}</span>
            </div>
            <span class="font-mono text-xl font-bold text-brand tabular-nums">
              {{ pomodoro.formatTime(pomodoro.remainingTime.value) }}
            </span>
          </div>
          <div v-if="pomodoro.activeTaskTitle.value" class="text-sm text-muted-foreground truncate">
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
              class="h-10 text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300"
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
        <div class="bg-card rounded-xl border border-border p-4 space-y-3 shadow-2xs">
          <div class="text-sm font-medium text-muted-foreground">计划分类</div>
          <div v-if="categoriesLoading" class="py-4 flex items-center justify-center text-sm text-muted-foreground">
            <Loader2 class="animate-spin h-4 w-4 text-brand mr-2" />
            加载分类中...
          </div>
          <div v-else class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              class="flex items-center gap-2 rounded-lg border border-border bg-subtle/70 px-3 py-3 text-left text-sm font-medium text-foreground hover:bg-subtle transition-colors cursor-pointer"
              @click="openAllPlans"
            >
              <HomeIcon class="h-4 w-4 text-brand flex-shrink-0" />
              <span class="truncate">全部计划</span>
            </button>
            <button
              v-for="cat in categories"
              :key="cat.id"
              type="button"
              class="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-3 text-left text-sm text-foreground hover:bg-subtle transition-colors cursor-pointer"
              @click="openCategory(cat.id)"
            >
              <span :class="['w-2 h-2 rounded-full flex-shrink-0', getCategoryDotClass(cat.id)]" />
              <span class="truncate">{{ cat.name }}</span>
            </button>
          </div>
        </div>

        <!-- 快捷跳转 -->
        <div class="bg-card rounded-xl border border-border overflow-hidden shadow-2xs">
          <button
            type="button"
            class="w-full flex items-center justify-between px-4 py-3.5 text-sm text-foreground hover:bg-subtle transition-colors cursor-pointer"
            @click="openSchedule"
          >
            <span class="flex items-center gap-2.5">
              <CalendarCheck class="h-4 w-4 text-brand" />
              今日日程
            </span>
            <ChevronRight class="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <!-- PWA 使用提示 -->
        <div class="bg-card rounded-xl border border-border p-4 flex items-start gap-3 shadow-2xs">
          <Smartphone class="h-5 w-5 text-brand flex-shrink-0 mt-0.5" />
          <div class="text-xs leading-relaxed text-muted-foreground">
            <div class="font-medium text-foreground text-sm mb-0.5">添加到主屏幕（PWA）</div>
            在手机或 iPad 浏览器菜单中选择「添加到主屏幕」，即可全屏独立运行 Keylime，并缓存编辑资源提升打开速度。
          </div>
        </div>

        <!-- 版本信息 -->
        <div class="bg-card rounded-xl border border-border px-4 py-3.5 flex items-center justify-between shadow-2xs">
          <span class="flex items-center gap-2.5 text-sm text-foreground">
            <Info class="h-4 w-4 text-brand flex-shrink-0" />
            当前版本
          </span>
          <span class="text-xs font-mono text-muted-foreground tabular-nums">
            v{{ appVersion }}
          </span>
        </div>

        <!-- 退出登录 -->
        <Button
          variant="outline"
          class="w-full h-11 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-700 dark:hover:text-rose-300 cursor-pointer"
          :disabled="loggingOut"
          @click="handleLogout"
        >
          <LogOutIcon class="h-4 w-4 mr-2" />
          {{ loggingOut ? '退出中...' : '退出登录' }}
        </Button>
      </div>
    </div>
  </div>
</template>
