<script setup lang="ts">
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { Task } from "@/components/data/Task.ts";
import { cn } from '@/lib/utils'

interface TaskListProps {
  taskList: Task[];
}
defineProps<TaskListProps>();




</script>

<template>
  <ScrollArea class="h-screen flex">
    <div class="flex-1 flex flex-col gap-4 p-4 pt-0">
      <button v-for="task of taskList" :key="task.id" :class="cn(
        'flex flex-col items-start gap-2 rounded-lg border p-3 text-left text-sm transition-all hover:bg-accent')">
        <div class="flex w-full flex-col gap-1">
          <div class="flex items-center">
            <div class="flex items-center gap-2">
              <div class="font-semibold text-lg">
                {{ task.title }}
              </div>
            </div>
            <div class="ml-auto text-xs space-x-1">
              <Badge variant="outline">P{{ task.priority }}</Badge>
              <Badge>{{ task.categoryName }}</Badge>
            </div>
          </div>
          <div class="flex items-center h-6">
            <Progress v-model="task.complNumRatio" :class="cn('w-full bg-[#16a34a]/20 [&>div]:bg-[#16a34a]')" />
          </div>
          <div class="flex items-center justify-between">
            <span>2024-01-01</span>
            <span>2024-01-31</span>
          </div>
        </div>
      </button>

    </div>
  </ScrollArea>
</template>

<style scoped></style>
