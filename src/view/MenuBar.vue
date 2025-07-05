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
                <li v-for="cat in categories" :key="cat.id">
                    <Button variant="ghost" class="w-full justify-start flex items-center text-sm cursor-pointer hover:bg-slate-100"
                        :class="!allActive && selectedCategoryId === cat.id ? 'bg-slate-100' : ''"
                        @click="selectCategory(cat.id)">
                        <FolderIcon class="w-5 h-5 mr-2" />
                        {{ cat.name }}
                    </Button>
                </li>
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
import { ref, defineEmits, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Button } from '@/components/ui/button'
import { FolderIcon, HomeIcon, CalendarCheck } from 'lucide-vue-next'
import { EllipsisVertical, SettingsIcon, LogOutIcon } from 'lucide-vue-next'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { clearLocalInfo, logout, getUserInfo } from '@/api'

const router = useRouter()

const emit = defineEmits<{
  (e: 'onSelectChange', menuInfo: Object): void
}>()

// 用户信息
const userInfo = ref<any>({})

function emitSelectChange(menuInfo: Object) {
  emit('onSelectChange', menuInfo);
}

// 获取用户信息
onMounted(() => {
  console.log('MenuBar mounted, categories:', categories);
  emitSelectChange({ mode: 'plan', categoryId: null });
  
  // 获取当前用户信息
  const currentUser = getUserInfo();
  userInfo.value = currentUser;
})

const categories = [
  { id: 1, name: 'WorkFlow', userId: 1, ct: 1682938260015, ut: 1682938260015, isDeleted: 0 },
  { id: 2, name: 'LiteLife', userId: 1, ct: 1682940001789, ut: 1682940001789, isDeleted: 0 },
  { id: 3, name: 'DevSpace', userId: 1, ct: 1687423133000, ut: 1687423133000, isDeleted: 0 }
]

const allActive = ref(true)
const selectedCategoryId = ref<number | null>(null)
const scheduleActive = ref(false)

function selectAll() {
  allActive.value = true
  selectedCategoryId.value = null
  scheduleActive.value = false
  emitSelectChange({ mode: 'plan', categoryId: null })
}

function selectCategory(id: number) {
  allActive.value = false
  selectedCategoryId.value = id
  scheduleActive.value = false
  emitSelectChange({ mode: 'plan', categoryId: id })
}

function selectSchedule() {
  allActive.value = false
  selectedCategoryId.value = null
  scheduleActive.value = true
  emitSelectChange({ mode: 'schedule', categoryId: null })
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