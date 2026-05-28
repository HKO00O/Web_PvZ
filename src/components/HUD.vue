<script setup lang="ts">
import { useGameStore } from '@/stores/gameStore'
import { audio } from '@/game/audio/AudioManager'
import SeedBank from './SeedBank.vue'
import ShovelBank from './ShovelBank.vue'

const store = useGameStore()
const isDev = import.meta.env.DEV

function onPause() {
  if (store.screen !== 'playing') return
  audio.play('pause')
  store.isPaused = true
  audio.pauseBgm()
}
</script>

<template>
  <div class="hud">
    <SeedBank />
    <ShovelBank />
    <div class="wave-info" v-if="store.waveIndex > 0">
      <div class="wave-title">第 {{ store.waveIndex }} 波</div>
      <div v-if="store.waveCountdownMs > 0" class="wave-cd">
        下一波：{{ Math.ceil(store.waveCountdownMs / 1000) }}s
      </div>
      <div v-else-if="store.isHugeWave" class="wave-tag">巨潮！</div>
    </div>
    <button class="menu-btn" @click="onPause">菜单</button>
    <div v-if="isDev" class="debug">
      <div>time: {{ (store.debugGameTime / 1000).toFixed(1) }}s</div>
      <div>wave: {{ store.waveIndex }} (queue {{ store.debugSpawnQueue }})</div>
      <div>zombies: {{ store.debugZombies }}</div>
      <div>plants: {{ store.debugPlants }}</div>
      <div>carts: {{ store.debugCarts }}</div>
      <div>suns: {{ store.debugSunlights }} (sun={{ store.sun }})</div>
    </div>
  </div>
</template>

<style lang="less" scoped>
@import '@/assets/variables.less';

.hud {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: @z-hud;

  > * {
    pointer-events: auto;
  }
}

.wave-info {
  position: absolute;
  right: 90px;
  top: 12px;
  background: @hud-bg;
  border-radius: 6px;
  padding: 6px 10px;
  text-shadow: @text-shadow;
  font-size: 13px;
  pointer-events: none;
  text-align: right;
  .wave-title { font-weight: 700 }
  .wave-cd { color: #ffd84a }
  .wave-tag {
    color: #ff5d5d;
    font-weight: 800;
    letter-spacing: 1px;
    text-transform: uppercase;
  }
}

.menu-btn {
  position: absolute;
  right: 12px;
  top: 12px;
  width: 70px;
  height: 30px;
  background: #5a3a17;
  color: #fff;
  border: 2px solid #cba26d;
  border-radius: 6px;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  text-shadow: @text-shadow;

  &:hover { background: #6b471c; }
}

.debug {
  position: absolute;
  left: 8px;
  top: 96px;
  background: rgba(0, 0, 0, 0.55);
  color: #d8ffb1;
  font: 11px/1.4 ui-monospace, monospace;
  padding: 6px 8px;
  border-radius: 4px;
  pointer-events: none;
  white-space: pre;
}
</style>
