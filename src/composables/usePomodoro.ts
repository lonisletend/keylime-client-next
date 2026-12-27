import { computed, ref } from 'vue'
import { toast } from 'vue-sonner'

export type PomodoroMode = 'focus' | 'break'

export const FOCUS_PRESETS = [15, 25, 45, 60] as const
export const BREAK_PRESETS = [5, 10, 15] as const

const DEFAULT_FOCUS_MINUTES = 25
const DEFAULT_BREAK_MINUTES = 5
const STORAGE_KEY = 'keylime:pomodoro'
const BASE_TITLE = 'Keylime'
const MAX_NOTE_LENGTH = 60
const MAX_MISSED_FEEDBACK_MS = 12 * 3600 * 1000

interface WakeLockSentinelLike {
  release(): Promise<void>
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request(type: 'screen'): Promise<WakeLockSentinelLike>
  }
}

interface PersistedPomodoroState {
  mode: PomodoroMode
  focusMinutes: number
  breakMinutes: number
  remainingTime: number
  isRunning: boolean
  endAt: number | null
  note: string
}

const mode = ref<PomodoroMode>('focus')
const focusMinutes = ref(DEFAULT_FOCUS_MINUTES)
const breakMinutes = ref(DEFAULT_BREAK_MINUTES)
const remainingTime = ref(DEFAULT_FOCUS_MINUTES * 60)
const isRunning = ref(false)
const endAt = ref<number | null>(null)
const note = ref('')
const completedCycle = ref<PomodoroMode | null>(null)

let intervalId: number | null = null
let wakeLockSentinel: WakeLockSentinelLike | null = null
let visibilityListenerAttached = false
let hydrated = false

const encouragementMessages = [
  '太棒了，成功完成{minutes}分钟的专注时间，休息一会儿吧！',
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

function clampMinutes(value: number, targetMode: PomodoroMode): number {
  const max = targetMode === 'focus' ? 180 : 60
  const fallback = targetMode === 'focus' ? DEFAULT_FOCUS_MINUTES : DEFAULT_BREAK_MINUTES
  if (!Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(1, Math.round(value)))
}

function getDurationSeconds(targetMode: PomodoroMode): number {
  const mins = targetMode === 'focus' ? focusMinutes.value : breakMinutes.value
  return clampMinutes(mins, targetMode) * 60
}

export function formatPomodoroTime(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(safeSeconds / 60)
  const secs = safeSeconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

function isSessionActive(): boolean {
  return isRunning.value || remainingTime.value < getDurationSeconds(mode.value)
}

function syncDocumentTitle() {
  if (typeof document === 'undefined') return
  if (isRunning.value) {
    const label = mode.value === 'break' ? '休息' : '专注'
    document.title = `${formatPomodoroTime(remainingTime.value)} ${label} · ${BASE_TITLE}`
  } else if (isSessionActive()) {
    document.title = `⏸ ${formatPomodoroTime(remainingTime.value)} · ${BASE_TITLE}`
  } else {
    document.title = BASE_TITLE
  }
}

function saveState() {
  if (typeof window === 'undefined') return
  try {
    const payload: PersistedPomodoroState = {
      mode: mode.value,
      focusMinutes: focusMinutes.value,
      breakMinutes: breakMinutes.value,
      remainingTime: remainingTime.value,
      isRunning: isRunning.value,
      endAt: endAt.value,
      note: note.value,
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // 忽略隐私模式或存储空间不足导致的异常
  }
}

function clearTick() {
  if (intervalId !== null) {
    window.clearInterval(intervalId)
    intervalId = null
  }
}

async function acquireWakeLock() {
  if (typeof navigator === 'undefined') return
  const nav: NavigatorWithWakeLock = navigator
  if (!nav.wakeLock || wakeLockSentinel !== null) return
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
  try {
    wakeLockSentinel = await nav.wakeLock.request('screen')
  } catch {
    wakeLockSentinel = null
  }
}

async function releaseWakeLock() {
  if (wakeLockSentinel === null) return
  const current = wakeLockSentinel
  wakeLockSentinel = null
  try {
    await current.release()
  } catch {
    // 忽略已失效 WakeLock 的释放异常
  }
}

function sendCompletionFeedback(finishedMode: PomodoroMode, minutes: number) {
  let title = '番茄时间完成！'
  let body: string

  if (finishedMode === 'break') {
    title = '休息结束！'
    body = '休息结束！准备好开始下一轮专注了吗？'
    toast.success(body, { duration: 8000 })
  } else {
    const randomIndex = Math.floor(Math.random() * encouragementMessages.length)
    const message = encouragementMessages[randomIndex].replace('{minutes}', String(minutes))
    const notePrefix = note.value.trim() ? `「${note.value.trim()}」` : ''
    body = `${notePrefix}${message}`
    toast.success(`${title}${body}`, { duration: 8000 })
  }

  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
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
  const finishedMode = mode.value
  const finishedMinutes = finishedMode === 'focus' ? focusMinutes.value : breakMinutes.value

  isRunning.value = false
  endAt.value = null
  clearTick()
  void releaseWakeLock()

  completedCycle.value = finishedMode
  remainingTime.value = getDurationSeconds(finishedMode)
  saveState()
  syncDocumentTitle()
  sendCompletionFeedback(finishedMode, finishedMinutes)
}

function syncRemainingFromClock() {
  if (!isRunning.value || endAt.value === null) {
    return
  }
  const diffSeconds = Math.ceil((endAt.value - Date.now()) / 1000)
  if (diffSeconds <= 0) {
    completeTimer()
  } else if (diffSeconds !== remainingTime.value) {
    remainingTime.value = diffSeconds
    syncDocumentTitle()
  }
}

function ensureTick() {
  clearTick()
  intervalId = window.setInterval(syncRemainingFromClock, 500)
}

function attachVisibilityListener() {
  if (visibilityListenerAttached || typeof document === 'undefined') {
    return
  }
  visibilityListenerAttached = true
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncRemainingFromClock()
      if (isRunning.value) {
        void acquireWakeLock()
      }
    } else {
      void releaseWakeLock()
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

function hydrateState() {
  if (hydrated || typeof window === 'undefined') {
    return
  }
  hydrated = true

  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    raw = null
  }
  if (!raw) {
    syncDocumentTitle()
    return
  }

  let parsed: unknown = null
  try {
    parsed = JSON.parse(raw)
  } catch {
    parsed = null
  }
  if (typeof parsed !== 'object' || parsed === null) {
    saveState()
    syncDocumentTitle()
    return
  }

  const data = parsed as Partial<PersistedPomodoroState>
  const storedMode: PomodoroMode = data.mode === 'break' ? 'break' : 'focus'
  mode.value = storedMode
  focusMinutes.value = clampMinutes(Number(data.focusMinutes ?? DEFAULT_FOCUS_MINUTES), 'focus')
  breakMinutes.value = clampMinutes(Number(data.breakMinutes ?? DEFAULT_BREAK_MINUTES), 'break')
  note.value = typeof data.note === 'string' ? data.note.slice(0, MAX_NOTE_LENGTH) : ''

  const fullSeconds = getDurationSeconds(storedMode)

  if (data.isRunning && typeof data.endAt === 'number' && Number.isFinite(data.endAt)) {
    const diffSeconds = Math.ceil((data.endAt - Date.now()) / 1000)
    if (diffSeconds > 0) {
      remainingTime.value = Math.min(diffSeconds, fullSeconds)
      endAt.value = data.endAt
      isRunning.value = true
      ensureTick()
      void acquireWakeLock()
    } else {
      isRunning.value = false
      endAt.value = null
      remainingTime.value = fullSeconds
      if (Date.now() - data.endAt < MAX_MISSED_FEEDBACK_MS) {
        completedCycle.value = storedMode
        const finishedMinutes = storedMode === 'focus' ? focusMinutes.value : breakMinutes.value
        sendCompletionFeedback(storedMode, finishedMinutes)
      }
    }
  } else {
    isRunning.value = false
    endAt.value = null
    const storedRemaining = Number(data.remainingTime)
    if (Number.isFinite(storedRemaining) && storedRemaining > 0 && storedRemaining <= fullSeconds) {
      remainingTime.value = Math.floor(storedRemaining)
    } else {
      remainingTime.value = fullSeconds
    }
  }

  saveState()
  syncDocumentTitle()
}

export function usePomodoro() {
  attachVisibilityListener()
  hydrateState()

  const currentDurationMinutes = computed(() => {
    return mode.value === 'focus' ? focusMinutes.value : breakMinutes.value
  })

  const totalSeconds = computed(() => {
    return Math.max(1, Math.round(currentDurationMinutes.value)) * 60
  })

  const hasActiveSession = computed(() => {
    return isRunning.value || remainingTime.value < totalSeconds.value
  })

  const progress = computed(() => {
    return Math.min(1, Math.max(0, (totalSeconds.value - remainingTime.value) / totalSeconds.value))
  })

  const formattedTime = computed(() => {
    return formatPomodoroTime(remainingTime.value)
  })

  const startTimer = () => {
    completedCycle.value = null
    if (remainingTime.value <= 0) {
      remainingTime.value = totalSeconds.value
    }
    void requestNotificationPermission()
    endAt.value = Date.now() + remainingTime.value * 1000
    isRunning.value = true
    ensureTick()
    void acquireWakeLock()
    saveState()
    syncDocumentTitle()
  }

  const pauseTimer = () => {
    syncRemainingFromClock()
    isRunning.value = false
    endAt.value = null
    clearTick()
    void releaseWakeLock()
    saveState()
    syncDocumentTitle()
  }

  const toggleTimer = () => {
    if (isRunning.value) {
      pauseTimer()
    } else {
      startTimer()
    }
  }

  const stopTimer = () => {
    isRunning.value = false
    endAt.value = null
    clearTick()
    void releaseWakeLock()
    completedCycle.value = null
    remainingTime.value = totalSeconds.value
    saveState()
    syncDocumentTitle()
  }

  const setMode = (newMode: PomodoroMode, autoStart = false) => {
    clearTick()
    void releaseWakeLock()
    mode.value = newMode
    isRunning.value = false
    endAt.value = null
    completedCycle.value = null
    remainingTime.value = getDurationSeconds(newMode)
    saveState()
    syncDocumentTitle()
    if (autoStart) {
      startTimer()
    }
  }

  const setMinutes = (minutes: number) => {
    const valid = clampMinutes(minutes, mode.value)
    if (mode.value === 'focus') {
      focusMinutes.value = valid
    } else {
      breakMinutes.value = valid
    }
    isRunning.value = false
    endAt.value = null
    clearTick()
    void releaseWakeLock()
    completedCycle.value = null
    remainingTime.value = valid * 60
    saveState()
    syncDocumentTitle()
  }

  const setNote = (value: string) => {
    note.value = value.slice(0, MAX_NOTE_LENGTH)
    saveState()
  }

  const dismissCompletedCycle = () => {
    completedCycle.value = null
  }

  return {
    mode,
    focusMinutes,
    breakMinutes,
    currentDurationMinutes,
    totalSeconds,
    remainingTime,
    isRunning,
    endAt,
    note,
    completedCycle,
    hasActiveSession,
    progress,
    formattedTime,
    formatTime: formatPomodoroTime,
    startTimer,
    pauseTimer,
    toggleTimer,
    stopTimer,
    setMode,
    setMinutes,
    setNote,
    dismissCompletedCycle,
    requestNotificationPermission,
  }
}
