<script setup lang="ts">
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ref } from 'vue';

const type = ref("login");



</script>

<template>
  <div class="w-full h-full lg:grid lg:min-h-[600px] lg:grid-cols-2 xl:min-h-[800px]">

    <div class="hidden bg-muted lg:block">
      <img src="" alt="Image" width="1920" height="1080"
        class="h-full w-full object-cover dark:brightness-[0.2] dark:grayscale">
    </div>
    <div class="flex items-center justify-center py-12" v-if="type === 'login'">
      <form class="mx-auto grid w-[350px] gap-6">
        <div class="grid gap-2 text-center">
          <h1 class="text-3xl font-bold">
            登录
          </h1>
          <p class="text-balance text-muted-foreground">
            请登录开启计划和任务管理。
          </p>
        </div>
        <div class="grid gap-4">
          <div class="grid gap-2">
            <Label for="usernane">用户名</Label>
            <Input id="usernane" type="usernane" placeholder="用户名" required />
          </div>
          <div class="grid gap-2">
            <div class="flex items-center">
              <Label for="password">密码</Label>
              <button class="ml-auto inline-block text-sm underline text-primary">
                忘记密码?
              </button>
            </div>
            <Input id="password" type="password" placeholder="密码" required />
          </div>
          <Button type="submit" class="w-full">
            登录
          </Button>
        </div>
        <div class="mt-4 text-center text-sm">
          没有账号?
          <button href="#" class="underline text-primary" @click="() => type = 'register'">
            点击注册
          </button>
        </div>
      </form>
    </div>
    <div class="flex items-center justify-center py-12" v-if="type === 'register'">
      <form class="mx-auto grid w-[350px] gap-6">
        <div class="grid gap-2 text-center">
          <h1 class="text-3xl font-bold">
            注册
          </h1>
          <p class="text-balance text-muted-foreground">
            请注册开启计划和任务管理。
          </p>
        </div>
        <div class="grid gap-4">
          <div class="grid gap-2">
            <Label for="usernane">用户名</Label>
            <Input id="usernane" placeholder="用户名" required />
          </div>
          <div class="grid gap-2">
            <Label for="email">邮箱</Label>
            <Input id="email" type="email" placeholder="邮箱" required />
          </div>
          <div class="grid gap-2">
            <Label for="password">密码</Label>
            <Input id="password" type="password" placeholder="密码" required />
          </div>
          <div class="grid gap-2">
            <Label for="confirm_password">确认密码</Label>
            <Input id="confirm_password" type="password" placeholder="确认密码" required />
          </div>
          <div class="grid gap-2">
            <div class="flex items-center">
              <Label for="captcha">验证码</Label>
              <button class="ml-auto inline-block text-sm underline text-primary"
                @click="(e: Event) => e.preventDefault()">
                获取验证码
              </button>
            </div>
            <Input id="captcha" placeholder="验证码" required />
          </div>
          <Button type="submit" class="w-full">
            登录
          </Button>
        </div>
        <div class="mt-4 text-center text-sm">
          已有账号?
          <button href="#" class="underline text-primary" @click="() => type = 'login'">
            点击登录
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped></style>
