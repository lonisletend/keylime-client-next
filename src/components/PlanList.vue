<script setup lang="ts">
import {ref} from "vue";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { IPlan } from "@/components/data/plan.ts";
import { cn } from '@/lib/utils'
import dayjs from 'dayjs';
import { EllipsisVertical, SquarePen, Archive, Trash } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface PlanListProps {
  planList: IPlan[];
}
defineProps<PlanListProps>();
const emits = defineEmits(['selected'])

const selectedPlanId = ref<number | null>(null);
function selectPlan(plan: IPlan) {
  selectedPlanId.value = plan.id;
  emits('selected', plan);
}

</script>

<template>
  <ScrollArea class="h-screen flex">
    <div class="flex-1 flex flex-col gap-4">
      <button v-for="plan of planList" :key="plan.id" :class="cn(
        'flex flex-col items-start gap-2 rounded-lg border p-3 text-left text-sm transition-all hover:bg-accent', selectedPlanId === plan.id && 'bg-muted')"
              @click="selectPlan(plan)">
        <div class="flex w-full flex-col gap-1">
          <div class="flex items-center">
            <div class="flex items-center gap-2">
              <div class="font-semibold text-md">
                {{ plan.title }}
              </div>
            </div>
            <div class="ml-auto flex items-center text-xs space-x-1">
              <Badge class="bg-primary/80">{{ plan.categoryName }}</Badge>
              <Badge variant="outline">P{{ plan.priority }}</Badge>
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <EllipsisVertical class="h-4 w-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem class="cursor-pointer">
                    <SquarePen class="mr-2 h-4 w-4" />
                    <span>编辑</span>
                  </DropdownMenuItem>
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
          </div>
          <div class="flex items-center h-6">
            <!-- <Progress v-model="plan.complNumRatio" :class="cn('w-full bg-[#16a34a]/20 [&>div]:bg-[#16a34a]')" /> -->
            <Progress v-model="plan.complNumRatio" />
          </div>
          <div class="flex items-center justify-between">
            <span>{{ dayjs(plan.startTime * 1000).format('YYYY-MM-DD') }}</span>
            <span>{{ dayjs(plan.endTime * 1000).format('YYYY-MM-DD') }}</span>
          </div>
        </div>
      </button>
    </div>
  </ScrollArea>
</template>

<style scoped></style>
