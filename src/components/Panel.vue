<script setup lang="ts">
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable';
import {Separator} from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
</script>


<template>
  <div class="w-full h-full bg-white">
    <ResizablePanelGroup direction="horizontal">
      <ResizablePanel :collapsible="false" :default-size="20" :min-size="15" :max-size="30">
        <div class="flex h-[52px] items-center justify-between px-4 py-2">
          <div class="flex items-center space-x-2">
            <h1 class="text-xl font-bold">
              KeyLime
            </h1>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger class="flex items-center">
              <Avatar class="w-8 h-8">
                <AvatarImage src="https://github.com/radix-vue.png" alt="@radix-vue" />
                <AvatarFallback>User</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>设置</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>退出登录</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Separator />
      </ResizablePanel>
      <ResizableHandle with-handle />
      <ResizablePanel :collapsible="false" :default-size="35" :min-size="20" :max-size="50">
        TaskList
      </ResizablePanel>
      <ResizableHandle with-handle />
      <ResizablePanel :collapsible="false" :default-size="45" :min-size="25" :max-size="60">
        TaskInfo
      </ResizablePanel>
    </ResizablePanelGroup>
  </div>
</template>

<style scoped></style>
