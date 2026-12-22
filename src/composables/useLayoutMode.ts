import { computed, ref } from 'vue'
import { useMediaQuery } from '@vueuse/core'

const isDesktopQuery = useMediaQuery('(min-width: 1024px)')
const isCompactDesktopQuery = useMediaQuery('(min-width: 1024px) and (max-width: 1279px)')

// 模块级共享侧边栏折叠状态：1024~1279px（如 iPad 横屏）默认收起为窄图标栏
const sidebarCollapsed = ref<boolean>(
  typeof window !== 'undefined' ? window.innerWidth < 1280 : false,
)

export function useLayoutMode() {
  const isDesktop = isDesktopQuery
  const isMobile = computed(() => !isDesktopQuery.value)
  const isCompactDesktop = isCompactDesktopQuery

  const toggleSidebar = () => {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  const setSidebarCollapsed = (collapsed: boolean) => {
    sidebarCollapsed.value = collapsed
  }

  return {
    isDesktop,
    isMobile,
    isCompactDesktop,
    sidebarCollapsed,
    toggleSidebar,
    setSidebarCollapsed,
  }
}
