<script setup lang="ts">
</script>

<template>
  <div class="w-full h-full bg-white app-font">
    <router-view />
  </div>
</template>

<style>
.app-font {
  font-family: "PingFang SC", "Hiragino Sans GB", "Heiti SC", "Microsoft YaHei", "WenQuanYi Micro Hei";
}

::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

/*定义滚动条轨道
   内阴影+圆角*/
::-webkit-scrollbar-track-piece {
  background-color: #fff;
  -webkit-border-radius: 0;
}

/*定义滑块
   内阴影+圆角*/
::-webkit-scrollbar-thumb {
  background-color: #ccc;
  height: 50px;
  outline-offset: -2px;
  outline: 2px solid #fff;
  -webkit-border-radius: 4px;
  border: 2px solid #fff;
}
</style>