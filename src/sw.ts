/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare let self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>
}

interface PushPayload {
  title?: string
  body?: string
  taskId?: number
  taskTitle?: string
  planTitle?: string
  scheduleTime?: number
  tag?: string
  url?: string
}

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

// 清理旧版 Vditor 运行时缓存，释放已安装 PWA 客户端空间
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.delete('vditor-assets-cache'))
})

registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/api\//],
  })
)

function formatLocalTime(timestampSeconds: number): string {
  const date = new Date(timestampSeconds * 1000)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

function getLocalDayStartSeconds(timestampSeconds: number): number {
  const date = new Date(timestampSeconds * 1000)
  date.setHours(0, 0, 0, 0)
  return Math.floor(date.getTime() / 1000)
}

self.addEventListener('push', (event) => {
  let payload: PushPayload = {}
  if (event.data) {
    try {
      payload = event.data.json() as PushPayload
    } catch {
      payload = { body: event.data.text() }
    }
  }

  const title = payload.title || '日程提醒'
  let body = payload.body || '您有一条新的日程提醒'
  if (payload.taskTitle && typeof payload.scheduleTime === 'number' && payload.scheduleTime > 0) {
    const timeStr = formatLocalTime(payload.scheduleTime)
    body = `「${payload.taskTitle}」将于 ${timeStr} 开始${payload.planTitle ? ` · ${payload.planTitle}` : ''}`
  }

  const options: NotificationOptions = {
    body,
    icon: '/android-chrome-192x192.png',
    badge: '/favicon-32x32.png',
    tag: payload.tag || 'keylime-reminder',
    data: {
      url: payload.url || '/schedule',
      taskId: payload.taskId,
      scheduleTime: payload.scheduleTime,
    },
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const data = (event.notification.data ?? {}) as {
    url?: string
    taskId?: number
    scheduleTime?: number
  }

  let targetPath = data.url || '/schedule'
  if (typeof data.taskId === 'number' && data.taskId > 0) {
    if (typeof data.scheduleTime === 'number' && data.scheduleTime > 0) {
      const dayStart = getLocalDayStartSeconds(data.scheduleTime)
      targetPath = `/schedule/${data.taskId}?date=${dayStart}`
    } else {
      targetPath = `/schedule/${data.taskId}`
    }
  }

  const targetUrl = new URL(targetPath, self.location.origin).href

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin)) {
          if ('focus' in client) {
            await client.focus()
          }
          if ('navigate' in client) {
            await client.navigate(targetUrl)
          }
          return
        }
      }
      await self.clients.openWindow(targetUrl)
    })
  )
})
