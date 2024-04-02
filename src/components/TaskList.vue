<script setup lang="ts">
import {ScrollArea} from "@/components/ui/scroll-area";
import type { Task } from "@/components/data/Task.ts";

interface TaskListProps {
  taskList: Task[];
}
defineProps<TaskListProps>();




</script>

<template>
  <ScrollArea class="h-screen flex">
    <div class="flex-1 flex flex-col gap-2 p-4 pt-0">
      asdfsadf
    </div>
  </ScrollArea>
</template>

<style scoped>

</style>
