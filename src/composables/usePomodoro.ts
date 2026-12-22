import { computed, ref } from 'vue'
import { toast } from 'vue-sonner'

export interface PomodoroTaskContext {
  taskId?: number | null
  taskTitle?: string | null
}

const DEFAULT_MINUTES = 25

const isRunning = ref(false)
const inputMinutes = ref(DEFAULT_MINUTES)
const remainingTime = ref(DEFAULT_MINUTES * 60)
const endAt = ref<number | null>(null)
const activeTaskId = ref<number | null>(null)
const activeTaskTitle = ref<string>('')

let intervalId: number | null = null
let visibilityListenerAttached = false

const encouragementMessages = [
  '太棒了，成功完成{minutes}分钟的番茄时间，休息一会儿吧！',
  '恭喜你！又完成了{minutes}分钟的专注时光，给自己一个小奖励～',
  '真厉害！{minutes}分钟的高效工作完成了，是时候放松一下了！',
  '你真是太优秀了！{minutes}分钟的专注投入值得表扬，休息片刻再继续！',
  '完美！{minutes}分钟的深度工作圆满结束，享受这份成就感吧！',
  '干得漂亮！{minutes}分钟的番茄时间顺利完成，让大脑休息一下～',
  '了不起！又一个{minutes}分钟的高效时段，你正在变得更强！',
  'Amazing！{minutes}分钟的专注工作完成，是时候犒赏自己了！',
  '太出色了！{minutes}分钟的番茄时间达成，继续保持这个节奏！',
  '你做到了！{minutes}分钟的专注投入，休息一下准备下一轮吧！',
]

function clearTick() {
  if (intervalId !== null) {
    window.clearInterval(intervalId)
    intervalId = null
  }
}

function sendCompletionFeedback(minutes: number) {
  const randomIndex = Math.floor(Math.random() * encouragementMessages.length)
  const message = encouragementMessages[randomIndex].replace('{minutes}', String(minutes))
  const taskPrefix = activeTaskTitle.value ? `「${activeTaskTitle.value}」` : ''

  toast.success(`番茄时间完成！${taskPrefix}${message}`, { duration: 8000 })

  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification('番茄时间完成！', {
        body: `${taskPrefix}${message}`,
        icon: '/apple-touch-icon.png',
        tag: 'pomodoro-timer',
        silent: false,
        requireInteraction: true,
      })
    } catch (error) {
      console.warn('发送系统通知失败:', error)
    }
  }
}

function completeTimer() {
  isRunning.value = false
  endAt.value = null
  clearTick()

  const completedMinutes = Math.max(1, Math.round(inputMinutes.value))
  sendCompletionFeedback(completedMinutes)

  remainingTime.value = Math.max(1, Math.round(inputMinutes.value)) * 60
}

function syncRemainingFromClock() {
  if (!isRunning.value || endAt.value === null) {
    return
  }
  const diffSeconds = Math.ceil((endAt.value - Date.now()) / 1000)
  if (diffSeconds <= 0) {
    completeTimer()
  } else {
    remainingTime.value = diffSeconds
  }
}

function attachVisibilityListener() {
  if (visibilityListenerAttached || typeof document === 'undefined') {
    return
  }
  visibilityListenerAttached = true
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncRemainingFromClock()
    }
  })
}

async function requestNotificationPermission() {
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
    try {
      await Notification.requestPermission()
    } catch {
      // 忽略部分浏览器/PWA 环境拒绝弹窗异常
    }
  }
}

function applyTaskContext(context?: PomodoroTaskContext) {
  if (!context) return
  if (context.taskId !== undefined && context.taskId !== null) {
    activeTaskId.value = context.taskId
  }
  if (context.taskTitle !== undefined && context.taskTitle !== null) {
    activeTaskTitle.value = context.taskTitle
  }
}

function ensureTick() {
  clearTick()
  intervalId = window.setInterval(syncRemainingFromClock, 500)
}

export function formatPomodoroTime(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(safeSeconds / 60)
  const secs = safeSeconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

export function usePomodoro() {
  attachVisibilityListener()

  const hasActiveSession = computed(() => {
    return isRunning.value || remainingTime.value < Math.max(1, Math.round(inputMinutes.value)) * 60
  })

  const startTimer = (context?: PomodoroTaskContext) => {
    applyTaskContext(context)
    if (remainingTime.value <= 0) {
      remainingTime.value = Math.max(1, Math.round(inputMinutes.value)) * 60
    }
    requestNotificationPermission()
    endAt.value = Date.now() + remainingTime.value * 1000
    isRunning.value = true
    ensureTick()
  }

  const pauseTimer = () => {
    syncRemainingFromClock()
    isRunning.value = false
    endAt.value = null
    clearTick()
  }

  const toggleTimer = (context?: PomodoroTaskContext) => {
    if (isRunning.value) {
      pauseTimer()
    } else {
      startTimer(context)
    }
  }

  const stopTimer = () => {
    isRunning.value = false
    endAt.value = null
    clearTick()
    remainingTime.value = Math.max(1, Math.round(inputMinutes.value)) * 60
    activeTaskId.value = null
    activeTaskTitle.value = ''
  }

  const setMinutesAndStart = (minutes: number, context?: PomodoroTaskContext) => {
    const validMinutes = Math.min(180, Math.max(1, Math.round(minutes)))
    inputMinutes.value = validMinutes
    clearTick()
    isRunning.value = false
    endAt.value = null
    remainingTime.value = validMinutes * 60
    startTimer(context)
  }

  return {
    isRunning,
    inputMinutes,
    remainingTime,
    endAt,
    activeTaskId,
    activeTaskTitle,
    hasActiveSession,
    formatTime: formatPomodoroTime,
    startTimer,
    pauseTimer,
    toggleTimer,
    stopTimer,
    setMinutesAndStart,
    requestNotificationPermission,
  }
}
