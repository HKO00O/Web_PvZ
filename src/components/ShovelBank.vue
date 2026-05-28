<script setup lang="ts">
import { SCENE } from '@/game/Config'
import { useGameStore } from '@/stores/gameStore'
import { audio } from '@/game/audio/AudioManager'

const store = useGameStore()

function onClick() {
  audio.play('shovel')
  store.toggleShovel()
}
</script>

<template>
  <div class="shovel-bank" :class="{ active: store.shovelActive }" @click="onClick">
    <img class="bank" :src="SCENE.shovelBank" alt="" />
    <img class="shovel" :src="SCENE.shovel" alt="" />
  </div>
</template>

<style lang="less" scoped>
@import '@/assets/variables.less';

.shovel-bank {
  position: absolute;
  left: 510px;
  top: 4px;
  width: 70px;
  height: 72px;
  cursor: pointer;
  z-index: @z-hud;

  .bank {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .shovel {
    position: absolute;
    left: 6px;
    top: 4px;
    width: 59px;
    height: 63px;
    transition: transform 0.15s;
  }
  &.active .shovel {
    transform: translateY(-6px) rotate(-8deg);
    filter: drop-shadow(0 0 4px #ffd84a);
  }
}
</style>
