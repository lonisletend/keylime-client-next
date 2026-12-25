<script setup lang="ts">
import { Toaster } from 'vue-sonner'
import 'vue-sonner/style.css'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { useTheme } from '@/composables/useTheme'

const { isMobile } = useLayoutMode()
const { resolvedTheme } = useTheme()
</script>

<template>
  <div class="w-full min-h-dvh lg:h-dvh lg:overflow-hidden bg-background text-foreground">
    <router-view />
    <Toaster
      :position="isMobile ? 'top-center' : 'top-right'"
      :theme="resolvedTheme"
      :rich-colors="true"
      :close-button="!isMobile"
      :mobile-offset="{ top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }"
    />
  </div>
</template>
