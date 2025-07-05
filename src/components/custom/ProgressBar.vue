<template>
    <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
        <div class="h-full bg-[#FFA62F] rounded-full" :style="{ width: expectRatio + '%' }" >
            <div class="h-full bg-[#42B983] rounded-full" :style="{ width: actualRatio + '%' }"></div>
        </div>
    </div>
</template>

<script setup>
import { ref, defineProps } from 'vue'

const props = defineProps({
    actualRatio: {
        type: Number,
        default: 0,
        validator: (value) => value >= 0 && value <= 100
    },
    expectRatio: {
        type: Number,
        default: 0,
        validator: (value) => value >= 0 && value <= 100
    }
})
</script>

<style scoped>
.progress-bar {
    width: 100%;
    height: 16px;
    background: #eee;
    border-radius: 8px;
    overflow: hidden;
}
.progress-bar__fill {
    height: 100%;
    /* background: #e74c3c; */
    background: #42b983;
    transition: width 0.3s;
}
</style>