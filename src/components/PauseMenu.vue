<script setup lang="ts">
import { SCENE } from '@/game/Config'
import { useGameStore } from '@/stores/gameStore'
import { audio } from '@/game/audio/AudioManager'

const store = useGameStore()
const emit = defineEmits<{ resume: [], restart: [], menu: [] }>()

function onResume() {
  audio.play('pause')
  store.isPaused = false
  audio.resumeBgm()
  emit('resume')
}
function onRestart() {
  audio.play('pause')
  emit('restart')
}
function onMenu() {
  audio.play('pause')
  emit('menu')
}
</script>

<template>
  <div class="pause-menu">
    <div class="panel" :style="{ backgroundImage: `url(${SCENE.optionsMenuBackground})` }">
      <div class="title">暂停</div>
      <button class="opt" :style="{ backgroundImage: `url(${SCENE.optionsMenuButton})` }" @click="onResume">继续游戏</button>
      <button class="opt" :style="{ backgroundImage: `url(${SCENE.optionsMenuButton})` }" @click="onRestart">重新开始</button>
      <button class="opt" :style="{ backgroundImage: `url(${SCENE.optionsMenuButton})` }" @click="onMenu">返回封面</button>
    </div>
  </div>
</template>

<style lang="less" scoped>
@import '@/assets/variables.less';

.pause-menu {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: @z-modal;
}
.panel {
  width: 402px;
  height: 476px;
  background-size: 100% 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding-top: 100px;
  gap: 12px;

  .title {
    font-size: 28px;
    font-weight: 800;
    color: #fff;
    text-shadow: @text-shadow;
    margin-bottom: 18px;
  }
  .opt {
    width: 280px;
    height: 60px;
    background-size: 100% 100%;
    color: #fff;
    font-size: 18px;
    font-weight: 700;
    text-shadow: @text-shadow;
    cursor: pointer;
    transition: transform 0.15s;
    &:hover { transform: scale(1.05) }
  }
}
</style>
