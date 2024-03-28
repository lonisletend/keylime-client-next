<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { onMounted } from "vue";
import router from "../router";

onMounted(() => {
  console.log('mounted loading!');
  router.push({name: 'Panel'});
})


</script>

<template>
  <div>
    <Button>Click me</Button>
  </div>
</template>

<style scoped></style>
