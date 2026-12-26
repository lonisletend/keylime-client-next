import { ref } from 'vue'
import { toast } from 'vue-sonner'
import {
  getPushPublicConfig,
  getPushSubscriptions,
  sendTestPush,
  subscribePush,
  unsubscribePush,
  type PushSubscriptionItem,
} from '@/api'

export type PushSupportState =
  | 'checking'
  | 'unsupported'
  | 'ios-needs-pwa'
  | 'sw-unavailable'
  | 'denied'
  | 'ready'

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const buffer = new ArrayBuffer(rawData.length)
  const outputArray = new Uint8Array(buffer)
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return ''
  }
  const encoded = new TextEncoder().encode(input)
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false
  const nav = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
}

function detectDeviceName(): string {
  if (typeof navigator === 'undefined') return 'Web Browser'
  const ua = navigator.userAgent
  const standalone = isStandalonePwa()

  let os = '未知设备'
  if (/iPhone/i.test(ua)) os = 'iPhone'
  else if (/iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) os = 'iPad'
  else if (/Android/i.test(ua)) os = 'Android'
  else if (/Macintosh|Mac OS X/i.test(ua)) os = 'macOS'
  else if (/Windows/i.test(ua)) os = 'Windows'
  else if (/Linux/i.test(ua)) os = 'Linux'

  let browser = 'Browser'
  if (/Edg\//i.test(ua)) browser = 'Edge'
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome'
  else if (/Firefox\//i.test(ua)) browser = 'Firefox'
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari'

  return `${os} ${browser}${standalone ? ' PWA' : ''}`
}

export async function cleanupPushSubscriptionOnLogout(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return
  }
  try {
    const registration = await navigator.serviceWorker.getRegistration()
    const subscription = await registration?.pushManager?.getSubscription()
    if (!subscription) {
      return
    }
    await unsubscribePush({ endpoint: subscription.endpoint }).catch(() => {})
    await subscription.unsubscribe().catch(() => {})
  } catch (error) {
    console.warn('清理推送订阅失败:', error)
  }
}

export function useWebPush() {
  const supportState = ref<PushSupportState>('checking')
  const serverEnabled = ref(false)
  const vapidPublicKey = ref('')
  const advanceMinutes = ref(5)
  const isSubscribed = ref(false)
  const currentEndpointHash = ref('')
  const subscriptions = ref<PushSubscriptionItem[]>([])
  const loading = ref(false)
  const submitting = ref(false)
  const testing = ref(false)

  async function refreshSubscriptions(): Promise<void> {
    const res = await getPushSubscriptions()
    if (res?.code === 0 && Array.isArray(res.data)) {
      subscriptions.value = res.data
    }
  }

  async function init(): Promise<void> {
    if (typeof window === 'undefined') {
      supportState.value = 'unsupported'
      return
    }

    loading.value = true
    try {
      const [configRes, subListRes] = await Promise.all([
        getPushPublicConfig(),
        getPushSubscriptions(),
      ])

      if (configRes?.code === 0 && configRes.data) {
        serverEnabled.value = configRes.data.enabled
        vapidPublicKey.value = configRes.data.publicKey || ''
        advanceMinutes.value = configRes.data.advanceMinutes || 5
      }
      if (subListRes?.code === 0 && Array.isArray(subListRes.data)) {
        subscriptions.value = subListRes.data
      }

      if (isIosDevice() && !isStandalonePwa()) {
        supportState.value = 'ios-needs-pwa'
        isSubscribed.value = false
        currentEndpointHash.value = ''
        return
      }

      if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
        supportState.value = 'unsupported'
        isSubscribed.value = false
        currentEndpointHash.value = ''
        return
      }

      if (Notification.permission === 'denied') {
        supportState.value = 'denied'
        isSubscribed.value = false
        currentEndpointHash.value = ''
        return
      }

      const registration = await navigator.serviceWorker.getRegistration()
      if (!registration) {
        supportState.value = 'sw-unavailable'
        isSubscribed.value = false
        currentEndpointHash.value = ''
        return
      }

      supportState.value = 'ready'
      const subscription = await registration.pushManager.getSubscription()
      if (subscription) {
        currentEndpointHash.value = await sha256Hex(subscription.endpoint)
        isSubscribed.value = currentEndpointHash.value
          ? subscriptions.value.some((item) => item.endpointHash === currentEndpointHash.value)
          : true
      } else {
        currentEndpointHash.value = ''
        isSubscribed.value = false
      }
    } finally {
      loading.value = false
    }
  }

  async function enableCurrentDevice(): Promise<void> {
    if (submitting.value || !serverEnabled.value || !vapidPublicKey.value) return
    submitting.value = true
    try {
      const registration = await navigator.serviceWorker.getRegistration()
      if (!registration) {
        supportState.value = 'sw-unavailable'
        toast.error('当前环境未注册 Service Worker，请在 HTTPS 生产环境开启')
        return
      }

      let permission = Notification.permission
      if (permission === 'default') {
        permission = await Notification.requestPermission()
      }
      if (permission !== 'granted') {
        supportState.value = permission === 'denied' ? 'denied' : 'ready'
        toast.warning('未授予通知权限，无法开启日程提醒')
        return
      }

      let subscription = await registration.pushManager.getSubscription()
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey.value),
        })
      }

      const json = subscription.toJSON()
      const endpoint = json.endpoint || subscription.endpoint
      const p256dh = json.keys?.p256dh || ''
      const auth = json.keys?.auth || ''
      if (!endpoint || !p256dh || !auth) {
        toast.error('获取设备推送凭据失败，请稍后重试')
        return
      }

      const res = await subscribePush({
        endpoint,
        p256dh,
        auth,
        deviceName: detectDeviceName(),
      })
      if (res?.code === 0) {
        currentEndpointHash.value = await sha256Hex(endpoint)
        isSubscribed.value = true
        await refreshSubscriptions()
        toast.success('已开启本机日程提醒')
      } else {
        toast.error(res?.message || '保存推送订阅失败')
      }
    } catch (error) {
      console.error('开启 Web Push 失败:', error)
      toast.error('开启通知失败，请确认网络和浏览器推送权限')
    } finally {
      submitting.value = false
    }
  }

  async function disableCurrentDevice(): Promise<void> {
    if (submitting.value) return
    submitting.value = true
    try {
      const registration = await navigator.serviceWorker.getRegistration()
      const subscription = await registration?.pushManager?.getSubscription()
      if (subscription) {
        await unsubscribePush({ endpoint: subscription.endpoint })
        await subscription.unsubscribe().catch(() => {})
      } else if (currentEndpointHash.value) {
        const current = subscriptions.value.find((item) => item.endpointHash === currentEndpointHash.value)
        if (current) {
          await unsubscribePush({ id: current.id })
        }
      }
      isSubscribed.value = false
      currentEndpointHash.value = ''
      await refreshSubscriptions()
      toast.success('已关闭本机日程提醒')
    } catch (error) {
      console.error('关闭 Web Push 失败:', error)
      toast.error('关闭通知失败，请稍后重试')
    } finally {
      submitting.value = false
    }
  }

  async function removeDevice(item: PushSubscriptionItem): Promise<void> {
    try {
      const res = await unsubscribePush({ id: item.id })
      if (res?.code !== 0) {
        toast.error(res?.message || '移除设备失败')
        return
      }
      if (item.endpointHash === currentEndpointHash.value) {
        const registration = await navigator.serviceWorker.getRegistration()
        const subscription = await registration?.pushManager?.getSubscription()
        if (subscription) {
          await subscription.unsubscribe().catch(() => {})
        }
        isSubscribed.value = false
        currentEndpointHash.value = ''
      }
      await refreshSubscriptions()
      toast.success('已移除设备通知')
    } catch (error) {
      console.error('移除推送设备失败:', error)
      toast.error('移除设备失败，请稍后重试')
    }
  }

  async function sendTest(): Promise<void> {
    if (testing.value || !serverEnabled.value) return
    testing.value = true
    try {
      const res = await sendTestPush()
      if (res?.code !== 0 || !res.data) {
        toast.error(res?.message || '发送测试通知失败')
        return
      }
      const { success, removedInvalid } = res.data
      if (removedInvalid > 0) {
        await refreshSubscriptions()
      }
      if (success > 0) {
        toast.success(`已发送测试通知到 ${success} 台设备`)
      } else {
        toast.warning(
          removedInvalid > 0
            ? `未送达，已自动清理 ${removedInvalid} 个失效设备`
            : '测试通知未送达，请检查设备网络与通知权限'
        )
      }
    } finally {
      testing.value = false
    }
  }

  return {
    supportState,
    serverEnabled,
    advanceMinutes,
    isSubscribed,
    currentEndpointHash,
    subscriptions,
    loading,
    submitting,
    testing,
    init,
    enableCurrentDevice,
    disableCurrentDevice,
    removeDevice,
    sendTest,
  }
}
