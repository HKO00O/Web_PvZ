<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useGameStore } from '@/stores/gameStore'
import { audio } from '@/game/audio/AudioManager'
import GameCanvas from '@/components/GameCanvas.vue'
import HUD from '@/components/HUD.vue'
import LoseScreen from '@/components/LoseScreen.vue'
import HugeWaveBanner from '@/components/HugeWaveBanner.vue'
import ReadySetPlant from '@/components/ReadySetPlant.vue'
import PauseMenu from '@/components/PauseMenu.vue'

const store = useGameStore()
const canvasRef = ref<InstanceType<typeof GameCanvas> | null>(null)
const showRsp = ref(true)
// 通过 key 强制重建 GameCanvas
const canvasKey = ref(0)

function onRspDone() {
  showRsp.value = false
  canvasRef.value?.kickoff()
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (store.screen !== 'playing') return
    if (store.isPaused) {
      audio.play('pause')
      store.isPaused = false
      audio.resumeBgm()
    } else {
      audio.play('pause')
      store.isPaused = true
      audio.pauseBgm()
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
})

function onResume() {}
function onMenuRestart() {
  store.isPaused = false
  audio.resumeBgm()
  store.restart()
  showRsp.value = true
  canvasKey.value++
}
function onMenuBack() {
  store.isPaused = false
  audio.stopBgm()
  store.reset()
  store.setScreen('loading')
}
</script>

<template>
  <div class="game-view">
    <GameCanvas
      v-if="store.screen === 'playing' || store.screen === 'lost'"
      :key="canvasKey"
      ref="canvasRef"
    />
    <HUD />
    <HugeWaveBanner />
    <ReadySetPlant
      v-if="showRsp && store.screen === 'playing'"
      @done="onRspDone"
    />
    <PauseMenu
      v-if="store.isPaused && store.screen === 'playing'"
      @resume="onResume"
      @restart="onMenuRestart"
      @menu="onMenuBack"
    />
    <LoseScreen v-if="store.screen === 'lost'" @restart="onMenuRestart" />
  </div>
</template>

<style lang="less" scoped>
@import '@/assets/variables.less';

.game-view {
  position: relative;
  width: @game-w;
  height: @game-h;
  background: #000;
  overflow: hidden;
}
</style>
