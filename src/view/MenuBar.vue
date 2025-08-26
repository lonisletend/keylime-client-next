<template>
    <div class="w-full h-full flex flex-col">
        <div class="h-[60px] flex items-center justify-center">
            <img src="@/assets/logo.png" alt="Logo" class="h-8">
            <span class="ml-2 text-2xl">Keylime</span>
        </div>
        <div class="flex-1 bg-white overflow-auto">
            <!-- 分类列表 -->
            <ul class="p-4 space-y-2">
                <li>
                    <Button variant="ghost" class="w-full justify-start flex items-center text-sm cursor-pointer hover:bg-slate-100"
                        :class="allActive ? 'bg-slate-100' : ''" @click="selectAll">
                        <HomeIcon class="w-5 h-5 mr-2" />
                        全部计划
                    </Button>
                </li>
                <li>
                    <div class="h-[1px] bg-gray-100 my-2"></div>
                </li>
                <!-- 分类列表 -->
                <template v-if="categoriesLoading">
                    <li class="flex items-center justify-center py-4">
                        <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400"></div>
                        <span class="ml-2 text-sm text-gray-500">加载中...</span>
                    </li>
                </template>
                <template v-else-if="categories.length === 0">
                    <li class="text-center py-4">
                        <span class="text-sm text-gray-400">暂无分类</span>
                    </li>
                </template>
                <template v-else>
                    <li v-for="cat in categories" :key="cat.id">
                        <Button variant="ghost" class="w-full justify-start flex items-center text-sm cursor-pointer hover:bg-slate-100"
                            :class="!allActive && selectedCategoryId === cat.id ? 'bg-slate-100' : ''"
                            @click="selectCategory(cat.id)">
                            <FolderIcon class="w-5 h-5 mr-2" />
                            {{ cat.name }}
                        </Button>
                    </li>
                </template>
                <li>
                    <div class="h-[1px] bg-gray-100 my-2"></div>
                </li>
                <li>
                    <Button variant="ghost" class="mt-4 w-full justify-start flex items-center text-sm cursor-pointer hover:bg-slate-100"
                        :class="scheduleActive ? 'bg-slate-100' : ''"
                        @click="selectSchedule">
                        <CalendarCheck class="w-5 h-5 mr-2" />
                        日程视图
                    </Button>
                </li>
            </ul>
        </div>
        <div class="h-[120px] flex items-center justify-center">
            <div class="flex items-center w-full max-w-xs p-4 bg-white rounded-lg ">
                <img :src="userInfo.gravatar"
                    class="w-8 h-8 rounded-full border mr-3 cursor-pointer" alt="avatar" />
                <div class="flex-1">
                    <div class="font-semibold text-xl">{{ userInfo.username }}</div>
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger as-child>
                        <Button variant="ghost" size="icon" class="ml-2">
                            <EllipsisVertical class="w-5 h-5" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" class="w-36">
                        <DropdownMenuItem>
                            <SettingsIcon class="w-4 h-4 mr-2" /> 设置
                        </DropdownMenuItem>
                        <DropdownMenuItem @click="handleLogout">
                            <LogOutIcon class="w-4 h-4 mr-2" /> 退出
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Button } from '@/components/ui/button'
import { FolderIcon, HomeIcon, CalendarCheck } from 'lucide-vue-next'
import { EllipsisVertical, SettingsIcon, LogOutIcon } from 'lucide-vue-next'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { clearLocalInfo, logout, getUserInfo, getCategoryList, type Category } from '@/api'

const router = useRouter()
const route = useRoute()

// 用户信息
const userInfo = ref<any>({})

// 分类数据
const categories = ref<Category[]>([])
const categoriesLoading = ref(true)

// 计算当前激活状态
const allActive = computed(() => {
    return route.name === 'PlanMode' && !route.params.categoryId
})

const selectedCategoryId = computed(() => {
    return route.name === 'PlanMode' && route.params.categoryId 
        ? Number(route.params.categoryId) 
        : null
})

const scheduleActive = computed(() => {
    return route.name === 'ScheduleMode'
})

// 获取分类列表
async function loadCategories() {
  try {
    categoriesLoading.value = true
    const response = await getCategoryList()
    if (response && response.code === 0 && response.data) {
      categories.value = response.data
      console.log('分类数据加载成功:', response.data)
    } else {
      console.warn('获取分类数据失败:', response?.message)
      // 如果获取失败，使用空数组
      categories.value = []
    }
  } catch (error) {
    console.error('获取分类数据出错:', error)
    // 出错时使用空数组
    categories.value = []
  } finally {
    categoriesLoading.value = false
  }
}

// 获取用户信息
onMounted(async () => {
  console.log('MenuBar mounted');
  
  // 获取当前用户信息
  const currentUser = getUserInfo();
  userInfo.value = currentUser;
  
  // 加载分类数据
  await loadCategories();
  
  // 如果当前路由不是计划或日程模式，默认导航到全部计划
  if (route.name === 'Panel' || (!route.name?.toString().includes('Mode'))) {
    router.replace({ name: 'PlanMode' })
  }
})

function selectAll() {
  router.push({ name: 'PlanMode' })
}

function selectCategory(id: number) {
  router.push({ 
    name: 'PlanMode', 
    params: { categoryId: id.toString() } 
  })
}

function selectSchedule() {
  // 获取当天凌晨的时间戳（秒级）
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayTimestamp = Math.floor(today.getTime() / 1000)
  
  router.push({ 
    name: 'ScheduleMode',
    params: { scheduleTime: todayTimestamp.toString() }
  })
}

// 退出功能
async function handleLogout() {
  try {
    // 调用后端退出接口
    await logout()
  } catch (error) {
    console.error('Logout error:', error)
    // 即使退出接口调用失败，也要清除本地信息
  } finally {
    // 清除本地存储的信息
    clearLocalInfo()
    // 跳转到登录页面
    router.push({ name: 'Auth' })
  }
}

</script>

<style scoped>
</style>