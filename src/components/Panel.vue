<script setup lang="ts">
import { ref, onMounted } from 'vue';

import { ResizableHandle, ResizablePanel, ResizablePanelGroup, } from '@/components/ui/resizable';
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue, } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, } from '@/components/ui/dropdown-menu';
import { LogOut, Bolt, Search, Plus } from 'lucide-vue-next';
import { Input } from "@/components/ui/input";
import { Button } from '@/components/ui/button';

import PlanList from "@/components/PlanList.vue";
import { planList } from "@/components/data/plan.ts";
import type { IPlan } from "@/components/data/plan.ts";
import Plan from "@/components/Plan.vue";

const searchValue = ref('');
const selectedPlan = ref<IPlan | null>(null);

function refreshSelectedPlan(plan: IPlan) {
  selectedPlan.value = plan;
}

onMounted(() => {
  selectedPlan.value = planList ? planList[0] : null;
});

</script>



<template>
  <div class="w-full h-full bg-white">
    <ResizablePanelGroup direction="horizontal">
      <ResizablePanel :collapsible="false" :default-size="25" :min-size="20" :max-size="30">
        <div class="w-full h-full flex flex-col">
          <!-- KeyLime -->
          <div class="flex items-center justify-between px-4 py-2">
            <div class="flex items-center  h-[36px] space-x-2">
              <h1 class="text-xl font-bold">
                KeyLime
              </h1>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger class="flex items-center">
                <Avatar class="w-8 h-8">
                  <AvatarImage src="https://gravatar.loli.net/avatar/3fe291420d30381731cca89f5fa7c451"
                    alt="@radix-vue" />
                  <AvatarFallback>User</AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>Lonisletend</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem class="cursor-pointer">
                  <Bolt class="mr-2 h-4 w-4" />
                  <span>设置</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem class="cursor-pointer">
                  <LogOut class="mr-2 h-4 w-4" />
                  <span>退出登录</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Separator class="mb-2" />
          <!-- Filter Form -->
          <form
            class="bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 py-2 flex flex-col gap-2">
            <div class="flex items-center justify-between space-x-2">
              <div class="w-[50%]">
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="全部分类" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="null">
                        全部分类
                      </SelectItem>
                      <SelectItem value="WorkFlow">
                        WorkFlow
                      </SelectItem>
                      <SelectItem value="LiteLife">
                        LiteLife
                      </SelectItem>
                      <SelectItem value="DevSpace">
                        DevSpace
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div class="w-[50%]">
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="进行中" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="0">
                        未开始
                      </SelectItem>
                      <SelectItem value="5">
                        进行中
                      </SelectItem>
                      <SelectItem value="10">
                        已完成
                      </SelectItem>
                      <SelectItem value="15">
                        已过期
                      </SelectItem>
                      <SelectItem value="20">
                        已归档
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div class="flex items-center justify-between">
              <div class="relative flex-auto">
                <Search class="absolute left-2 top-2.5 size-4 text-muted-foreground" />
                <Input v-model="searchValue" placeholder="查询计划" class="pl-8" />
              </div>
              <div class="w-12 flex items-center justify-end">
                <Button variant="outline" size="icon">
                  <Plus class="w-4 h-4" />
                </Button>
              </div>
            </div>

          </form>
          <!-- PlanList -->
          <PlanList class="px-4 py-2" :plan-list="planList" @selected="refreshSelectedPlan"></PlanList>
        </div>

      </ResizablePanel>
      <ResizableHandle with-handle />
      <ResizablePanel :collapsible="false" :default-size="35" :min-size="25" :max-size="50">
        <Plan :plan="selectedPlan" />
      </ResizablePanel>
      <ResizableHandle with-handle />
      <ResizablePanel :collapsible="false" :default-size="40" :min-size="30" :max-size="60">
        TaskInfo
      </ResizablePanel>
    </ResizablePanelGroup>
  </div>
</template>

<style scoped></style>
