<script setup lang="ts">

import dayjs from 'dayjs';

import type { IPlan } from "@/components/data/plan.ts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from "@/components/ui/button";
import { Archive, EllipsisVertical, Pencil, SquarePen, Trash } from "lucide-vue-next";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from "@/lib/utils.ts";

import { taskList } from "@/components/data/tasks.ts";
import TaskList from "@/components/TaskList.vue";

interface PlanProps {
  plan: IPlan;
}
defineProps<PlanProps>()

</script>

<template>
  <div class="flex items-center px-4 py-2">
    <h1 class="text-lg h-[36px] flex items-center" v-if="plan">
      {{ plan.title }}
    </h1>
    <Skeleton v-else class="w-1/2 h-6" />
    <div class="ml-auto space-x-2" v-if="plan">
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
        <span class=" text-lg text-muted-foreground w-32">
          分类 | 优先级
        </span>
        <div class="space-x-2">
          <Badge class="h-8 bg-primary/80 rounded-full">{{ plan.categoryName }}</Badge>
          <Badge variant="outline" class="h-8 rounded-full">P{{ plan.priority }}</Badge>
        </div>
      </div>
      <div class="flex items-center h-10">
        <span class=" text-lg text-muted-foreground w-32">
          开始时间
        </span>
        <span>
          {{ dayjs(plan.startTime * 1000).format('YYYY-MM-DD') }}
        </span>
      </div>
      <div class="flex items-center h-10">
        <span class=" text-lg text-muted-foreground w-32">
          结束时间
        </span>
        <span>
          {{ dayjs(plan.endTime * 1000).format('YYYY-MM-DD') }}
        </span>
      </div>
      <div class="flex items-center h-10">
        <span class=" text-lg text-muted-foreground w-32">
          当前天数
        </span>
        <div class="flex">
          <span class="w-20">{{ plan.currDay }} / {{ plan.expDay }}</span>
          <span class="w-4">({{ plan.currDayRatio }}%)</span>
        </div>
      </div>
      <div class="flex items-center h-10">
        <span class=" text-lg text-muted-foreground w-32">
          当前进度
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
