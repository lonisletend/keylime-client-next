<script setup lang="ts">

import { watch, reactive } from 'vue';
import dayjs from 'dayjs';

import { planList, type IPlan } from "@/components/data/plan.ts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from "@/components/ui/button";
import {
  Archive, EllipsisVertical, Pencil, Trash, ArrowDownWideNarrow, Calendar as CalendarIcon,
  CalendarFold, CalendarHeart, Clock3, LoaderCircle
} from "lucide-vue-next";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, } from '@/components/ui/select';
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from '@/components/ui/scroll-area';
import { DateFormatter, type DateValue, CalendarDate, getLocalTimeZone, } from '@internationalized/date';
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

import { cn } from "@/lib/utils.ts";

import { taskList } from "@/components/data/tasks.ts";
import TaskList from "@/components/TaskList.vue";
import { ca } from 'date-fns/locale';

interface PlanProps {
  plan: IPlan;
}
const props = defineProps<PlanProps>()

interface PlanInfo {
  priority: string;
  startTime: DateValue | null;
  endTime: DateValue | null;
}
const planInfo = reactive<PlanInfo>({
  priority: '',
  startTime: null,
  endTime: null,
})

watch(() => props.plan, (plan) => {
  planInfo.priority = JSON.stringify(plan.priority);
  // 初始化日期 DateValue
  planInfo.startTime = getCalendarDateFromTimestamp(plan.startTime);
  planInfo.endTime = getCalendarDateFromTimestamp(plan.endTime);
})
const priorityChange = (value: string): void => {
  console.log('Update priority ==> ', value);
}
const df = new DateFormatter('zh-CN', {
  dateStyle: 'long',
})

const getCalendarDateFromTimestamp = (timestamp: number): DateValue => {
  let date = new Date(timestamp * 1000);
  return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

const getShowDate = (date: DateValue): string => {
  console.log('date ==> ', date);
  return df.format(date.toDate(getLocalTimeZone()));
}


</script>

<template>
  <div class="flex items-center px-4 py-2">
    <h1 class="text-lg h-[36px] flex items-center" v-if="plan">
      {{ plan.title }}
    </h1>
    <Skeleton v-else class="w-1/2 h-6" />
    <div class="ml-auto space-x-2 flex items-center" v-if="plan">
      <Badge variant="outline" class="h-9">{{ plan.categoryName }}</Badge>
      <Button variant="outline" size="icon">
        <Pencil class="w-4 h-4" />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger>
          <Button variant="outline" size="icon">
            <EllipsisVertical class="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem class="cursor-pointer">
            <Archive class="mr-2 h-4 w-4" />
            <span>归档</span>
          </DropdownMenuItem>
          <DropdownMenuItem class="cursor-pointer text-[#E11D48]/80 hover:text-[#E11D48]">
            <Trash class="mr-2 h-4 w-4" />
            <span>删除</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <Skeleton v-else class="ml-auto w-1/6 h-6" />
  </div>
  <Separator />
  <div class="w-full p-4 space-y-2" v-if="plan">
    <div class="line-clamp-2 text-muted-foreground">
      {{ plan.description.substring(0, 300) }}
    </div>
    <div class="px-4 py-2">
      <div class="flex items-center h-10">
        <span class=" text-lg text-muted-foreground w-32 flex items-center justify-left space-x-2">
          <ArrowDownWideNarrow class="w-5 h-5" />
          <span>优先级</span>
        </span>
        <div class="w-16">
          <Select v-model="planInfo.priority" @update:model-value="priorityChange">
            <SelectTrigger>
              <SelectValue placeholder="优先级" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="0">
                  P0
                </SelectItem>
                <SelectItem value="1">
                  P1
                </SelectItem>
                <SelectItem value="2">
                  P2
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

      </div>
      <div class="flex items-center h-10">
        <span class=" text-lg text-muted-foreground w-32 flex items-center space-x-2">
          <CalendarFold class="w-5 h-5" />
          <span>开始时间</span>
        </span>
        <div>
          <Popover>
            <PopoverTrigger as-child>
              <Button variant="outline" :class="cn(
                'w-[280px] justify-start text-left font-normal',
                !planInfo.startTime && 'text-muted-foreground',
              )">
                <CalendarIcon class="mr-2 h-4 w-4" />
                {{ planInfo.startTime ? df.format(planInfo.startTime.toDate(getLocalTimeZone())) : "开始时间" }}
              </Button>
            </PopoverTrigger>
            <PopoverContent class="w-auto p-0">
              <Calendar v-model="planInfo.startTime" initial-focus />
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <div class="flex items-center h-10">
        <span class=" text-lg text-muted-foreground w-32 flex items-center space-x-2">
          <CalendarHeart class="w-5 h-5" />
          <span>结束时间</span>
        </span>
        <div>
          <Popover>
            <PopoverTrigger as-child>
              <Button variant="outline" :class="cn(
                'w-[280px] justify-start text-left font-normal',
                !planInfo.endTime && 'text-muted-foreground',
              )">
                <CalendarIcon class="mr-2 h-4 w-4" />
                {{ planInfo.endTime ? df.format(planInfo.endTime.toDate(getLocalTimeZone())) : "结束时间" }}
              </Button>
            </PopoverTrigger>
            <PopoverContent class="w-auto p-0">
              <Calendar v-model="planInfo.endTime" initial-focus />
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <div class="flex items-center h-10">
        <span class=" text-lg text-muted-foreground w-32 flex items-center space-x-2">
          <Clock3 class="w-5 h-5" />
          <span>当前天数</span>
        </span>
        <div class="flex">
          <span class="w-20">{{ plan.currDay }} / {{ plan.expDay }}</span>
          <span class="w-4">({{ plan.currDayRatio }}%)</span>
        </div>
      </div>
      <div class="flex items-center h-10">
        <span class=" text-lg text-muted-foreground w-32 flex items-center space-x-2">
          <LoaderCircle class="w-5 h-5" />
          <span>当前进度</span>
        </span>
        <div :class="cn('flex', plan.currDayRatio <= plan.complNumRatio ? 'text-green-500' : 'text-orange-500')">
          <span class="w-20">{{ plan.complNum }} / {{ plan.expNum }}</span>
          <span class="w-4">({{ plan.complNumRatio }}%)</span>
        </div>
      </div>
    </div>
  </div>
  <div class="w-full p-4 space-y-2" v-else>
    <div class="line-clamp-2 text-muted-foreground">
      <Skeleton class="w-full h-6" />
    </div>
    <div>
      <Skeleton class="w-full h-36" />
    </div>
  </div>
  <div>
  </div>
  <Separator />
  <ScrollArea class="h-screen">
    <div class="w-full h-full px-4 py-2">
      <Tabs default-value="await">
        <div class="flex items-center justify-between">
          <div>
            <TabsList class="ml-auto" v-if="plan">
              <TabsTrigger value="await" class="text-zinc-600 dark:text-zinc-200">
                未完成
              </TabsTrigger>
              <TabsTrigger value="finished" class="text-zinc-600 dark:text-zinc-200">
                已完成
              </TabsTrigger>
            </TabsList>
          </div>
          <div>ColumnsSetting</div>
        </div>
        <TabsContent value="await" class="m-0">
          <TaskList :task-list="taskList" />
        </TabsContent>
        <TabsContent value="finished" class="m-0">
          <TaskList :task-list="taskList" />
        </TabsContent>
      </Tabs>
    </div>

  </ScrollArea>


</template>

<style scoped></style>
