<template>
  <div class="h-4 flex items-center space-x-2">
    <!-- 时间显示 -->
    <div class="text-xl font-mono font-bold text-[#42B983] min-w-[60px]">
      {{ formatTime(remainingTime) }}
    </div>
    
    <!-- 控制按钮 -->
    <div class="flex items-center space-x-1">
      <!-- 开始/暂停按钮 -->
      <Button
        variant="ghost"
        size="sm"
        class="h-4 w-4 p-0 cursor-pointer"
        @click="toggleTimer"
      >
        <Play v-if="!isRunning" class="h-3 w-3 text-[#42B983]" />
        <Pause v-else class="h-3 w-3 text-yellow-600" />
      </Button>
      
      <!-- 停止按钮 -->
      <Button
        variant="ghost"
        size="sm"
        class="h-4 w-4 p-0 cursor-pointer"
        @click="stopTimer"
      >
        <Square class="h-3 w-3 text-red-600" />
      </Button>
      
      <!-- 设置按钮 -->
      <Popover v-model:open="isSettingsOpen">
        <PopoverTrigger as-child>
          <Button
            variant="ghost"
            size="sm"
            class="h-4 w-4 p-0 cursor-pointer"
          >
            <Settings class="h-3 w-3 text-gray-600" />
          </Button>
        </PopoverTrigger>
        <PopoverContent class="w-48 p-3">
          <div class="space-y-3">
            <div class="text-sm font-medium text-gray-700">设置倒计时</div>
            <div class="flex items-center space-x-2">
              <Input
                v-model.number="inputMinutes"
                type="number"
                min="1"
                max="60"
                class="w-16 h-6 text-xs"
                placeholder="25"
                @keydown.enter="setTime"
              />
              <span class="text-xs text-gray-600">分钟</span>
            </div>
            <div class="flex justify-end space-x-2">
              <Button
                variant="outline"
                size="sm"
                class="h-6 px-2 text-xs cursor-pointer"
                @click="closePopover"
              >
                取消
              </Button>
              <Button
                size="sm"
                class="h-6 px-2 text-xs cursor-pointer"
                @click="setTime"
              >
                确定
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onUnmounted, onMounted } from 'vue'
import { Play, Pause, Square, Settings } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

// Props
interface Props {
  defaultMinutes?: number
}

const props = withDefaults(defineProps<Props>(), {
  defaultMinutes: 25
})

// 状态管理
const isRunning = ref(false)
const remainingTime = ref(props.defaultMinutes * 60) // 秒数
const inputMinutes = ref(props.defaultMinutes)
const intervalId = ref<number | null>(null)
const isSettingsOpen = ref(false)

// 请求通知权限
const requestNotificationPermission = async () => {
  if ('Notification' in window) {
    const permission = await Notification.requestPermission()
    return permission === 'granted'
  }
  return false
}

// 鼓励性话语列表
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
  '你做到了！{minutes}分钟的专注投入，休息一下准备下一轮吧！'
]

// 发送通知
const sendNotification = (minutes: number) => {
  if ('Notification' in window && Notification.permission === 'granted') {
    // 随机选择一条鼓励话语
    const randomIndex = Math.floor(Math.random() * encouragementMessages.length)
    const message = encouragementMessages[randomIndex].replace('{minutes}', minutes.toString())
    
    new Notification('番茄时间完成！', {
      body: message,
      icon: '/src/assets/logo.png', // 使用项目的logo图标
      tag: 'pomodoro-timer',
      silent: false, // 允许声音提示
      requireInteraction: true, // 通知不会自动消失，需要用户手动关闭
    })
  }
}

// 格式化时间显示
const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

// 开始/暂停计时器
const toggleTimer = () => {
  if (isRunning.value) {
    pauseTimer()
  } else {
    startTimer()
  }
}

// 开始计时器
const startTimer = () => {
  if (remainingTime.value <= 0) {
    remainingTime.value = props.defaultMinutes * 60
  }
  
  isRunning.value = true
  intervalId.value = window.setInterval(() => {
    if (remainingTime.value > 0) {
      remainingTime.value--
    } else {
      // 时间到了
      completeTimer()
    }
  }, 1000)
}

// 暂停计时器
const pauseTimer = () => {
  isRunning.value = false
  if (intervalId.value) {
    clearInterval(intervalId.value)
    intervalId.value = null
  }
}

// 停止计时器
const stopTimer = () => {
  isRunning.value = false
  if (intervalId.value) {
    clearInterval(intervalId.value)
    intervalId.value = null
  }
  remainingTime.value = inputMinutes.value * 60
}

// 完成计时器
const completeTimer = () => {
  isRunning.value = false
  if (intervalId.value) {
    clearInterval(intervalId.value)
    intervalId.value = null
  }
  
  // 发送通知
  const completedMinutes = Math.floor(inputMinutes.value)
  sendNotification(completedMinutes)
  
  console.log('番茄钟时间到！')
  
  // 重置时间
  remainingTime.value = inputMinutes.value * 60
}

// 设置时间
const setTime = () => {
  if (inputMinutes.value && inputMinutes.value > 0) {
    // 停止当前的计时器（如果有的话）
    if (isRunning.value) {
      stopTimer()
    }
    
    // 设置新的时间
    remainingTime.value = inputMinutes.value * 60
    
    // 自动开始倒计时
    startTimer()
    
    console.log(`设置番茄钟时间为 ${inputMinutes.value} 分钟并开始倒计时`)
  }
  
  // 关闭设置弹窗
  isSettingsOpen.value = false
}

// 关闭设置弹窗
const closePopover = () => {
  inputMinutes.value = Math.floor(remainingTime.value / 60) || props.defaultMinutes
  isSettingsOpen.value = false
}

// 组件挂载时请求通知权限
onMounted(() => {
  requestNotificationPermission()
})

// 组件卸载时清理定时器
onUnmounted(() => {
  if (intervalId.value) {
    clearInterval(intervalId.value)
  }
})
</script>

<style scoped>
/* 确保按钮大小一致 */
.h-4.w-4 {
  min-width: 1rem;
  min-height: 1rem;
}
</style>
