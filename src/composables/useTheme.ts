import { computed, ref, watch } from 'vue'

export type ThemeMode = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'keylime:theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

function readStoredMode(): ThemeMode {
  if (typeof window === 'undefined') return 'system'
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      return raw
    }
  } catch {
    // 忽略隐私模式等 localStorage 访问异常
  }
  return 'system'
}

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia(DARK_QUERY).matches
}

const themeMode = ref<ThemeMode>(readStoredMode())
const systemPrefersDark = ref<boolean>(getSystemPrefersDark())

let listenerInitialized = false

function ensureSystemListener() {
  if (listenerInitialized || typeof window === 'undefined' || !window.matchMedia) return
  listenerInitialized = true
  const media = window.matchMedia(DARK_QUERY)
  const handleChange = (event: MediaQueryListEvent) => {
    systemPrefersDark.value = event.matches
  }
  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', handleChange)
  } else if (typeof media.addListener === 'function') {
    media.addListener(handleChange)
  }
}

const resolvedTheme = computed<'light' | 'dark'>(() => {
  if (themeMode.value === 'system') {
    return systemPrefersDark.value ? 'dark' : 'light'
  }
  return themeMode.value
})

const isDark = computed(() => resolvedTheme.value === 'dark')

const themeModeLabel = computed(() => {
  if (themeMode.value === 'light') return '浅色'
  if (themeMode.value === 'dark') return '深色'
  return '跟随系统'
})

function applyTheme(dark: boolean) {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', dark ? '#0f172a' : '#ffffff')
  }
}

let watcherInitialized = false

function ensureWatcher() {
  if (watcherInitialized) return
  watcherInitialized = true
  watch(
    isDark,
    (dark) => {
      applyTheme(dark)
    },
    { immediate: true },
  )
}

export function useTheme() {
  ensureSystemListener()
  ensureWatcher()

  function setThemeMode(mode: ThemeMode) {
    themeMode.value = mode
    try {
      window.localStorage.setItem(STORAGE_KEY, mode)
    } catch {
      // 忽略写入异常
    }
  }

  function cycleThemeMode() {
    if (themeMode.value === 'system') {
      setThemeMode('light')
    } else if (themeMode.value === 'light') {
      setThemeMode('dark')
    } else {
      setThemeMode('system')
    }
  }

  return {
    themeMode,
    resolvedTheme,
    isDark,
    themeModeLabel,
    setThemeMode,
    cycleThemeMode,
  }
}
