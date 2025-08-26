<template>
    <div class="w-full h-screen overflow-hidden bg-white p-5 flex min-w-0">
        <div class="w-[280px] h-full bg-white flex-shrink-0">
            <MenuBar />
        </div>
        <router-view />
    </div>
</template>

<script setup lang="ts">
import MenuBar from './MenuBar.vue'

defineProps({})
</script>

<style scoped>
</style>