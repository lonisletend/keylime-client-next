<script setup lang="ts">
import ITask from "@/components/data/task.ts";

interface TaskListProps {
  taskList: ITask[];
}

defineProps<TaskListProps>();

</script>
<template>
  {{ taskList }}
</template>
<style scoped></style>