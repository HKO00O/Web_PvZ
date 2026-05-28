<script setup lang="ts">
import { SCENE } from '@/game/Config'
import { useGameStore } from '@/stores/gameStore'

const store = useGameStore()
</script>

<template>
  <transition name="huge">
    <div v-if="store.showHugeWaveBanner" class="huge-wave">
      <img :src="SCENE.hugeWave" alt="一大波僵尸来袭" />
    </div>
  </transition>
</template>

<style lang="less" scoped>
@import '@/assets/variables.less';

.huge-wave {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: @z-banner;
  pointer-events: none;
  background: rgba(0, 0, 0, 0.25);
  img {
    width: 471px;
    height: 58px;
    animation: hugepop 0.6s ease forwards;
    filter: drop-shadow(0 0 12px #000);
  }
}
@keyframes hugepop {
  0% { transform: scale(3); opacity: 0; }
  60% { transform: scale(0.92); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}
.huge-enter-active, .huge-leave-active { transition: opacity 0.3s }
.huge-enter-from, .huge-leave-to { opacity: 0 }
</style>
