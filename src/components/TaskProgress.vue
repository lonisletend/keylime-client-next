<script setup lang="ts">
import { cn } from '@/lib/utils'
import {ref, watch} from "vue";

interface TaskProgressProps {
  ratio: number;
  expectRatio: number;
}

defineProps<TaskProgressProps>();

const ratioModel = ref(0);
const expectModel = ref(0);

// watch props change update model
watch(() => props.ratio, (val) => {
  ratioModel.value = val;
});


</script>

<template>
  <div class="flex items-center h-6">
    <Progress v-model="ratio" :class="cn('w-full bg-[#16a34a]/20 [&>div]:bg-[#16a34a]')" />
  </div>
</template>

<style scoped>

</style>
