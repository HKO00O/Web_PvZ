<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useGameStore } from '@/stores/gameStore'
import { GAME_H, GAME_W, PLANT_SPECS, type PlantKind } from '@/game/Config'
import { GameLoop } from '@/game/GameLoop'

const store = useGameStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)
let loop: GameLoop | null = null
let cdRafId = 0

// 记录每个种子上次种下的 gameTime（用于推进冷却进度）
const lastPlantedAt: Record<PlantKind, number> = {
  sunflower: -Infinity, peaShooter: -Infinity, wallNut: -Infinity,
  snowPeaShooter: -Infinity, repeater: -Infinity, potatoMine: -Infinity,
}

onMounted(() => {
  if (!canvasRef.value) return
  loop = new GameLoop(canvasRef.value, {
    onSunCollected: () => store.addSun(25),
    trySpend: (cost) => store.trySpend(cost),
    getSelectedSeed: () => store.selectedSeed,
    isSeedReady: (kind) => {
      const spec = PLANT_SPECS[kind]
      return store.sun >= spec.cost && store.seedCooldowns[kind] >= 1
    },
    onPlanted: (p) => {
      lastPlantedAt[p.kind] = loop!.getGameTime()
      store.seedCooldowns[p.kind] = 0
      // 种下后取消选种
      store.selectSeed(null)
    },
    isShovelActive: () => store.shovelActive,
    onShovelled: () => { store.shovelActive = false },
    isPaused: () => store.isPaused,
    isEnabled: () => store.screen === 'playing',
    onLose: () => store.setLost(),
    onWaveStart: (w) => {
      store.waveIndex = w.index
      store.isHugeWave = w.isHugeWave
      store.waveCountdownMs = 0
    },
    onWaveEnd: () => {},
    onCountdownTick: (ms) => { store.waveCountdownMs = ms },
    onHugeBannerStart: () => { store.showHugeWaveBanner = true },
    onHugeBannerEnd: () => { store.showHugeWaveBanner = false },
  })
  // 初始化全部冷却为完成
  for (const k in store.seedCooldowns) {
    store.seedCooldowns[k as PlantKind] = 1
  }
  loop.start()

  // 冷却进度推进 + debug 计数（脱开 GameLoop，专门驱动 store）
  const tickCd = () => {
    if (!loop) return
    const now = loop.getGameTime()
    for (const k in store.seedCooldowns) {
      const kind = k as PlantKind
      const last = lastPlantedAt[kind]
      const cd = PLANT_SPECS[kind].cooldownMs
      const v = last === -Infinity ? 1 : Math.min(1, (now - last) / cd)
      if (store.seedCooldowns[kind] !== v) store.seedCooldowns[kind] = v
    }
    // debug 计数：写到 store 给 HUD 看
    if (import.meta.env.DEV) {
      store.debugGameTime = Math.floor(now)
      store.debugZombies = loop.world.zombies.length
      store.debugCarts = loop.world.carts.length
      store.debugPlants = loop.world.plants.length
      store.debugSunlights = loop.world.sunlightState.sunlights.length
      store.debugSpawnQueue = loop.world.spawnState.queue.length
    }
    cdRafId = requestAnimationFrame(tickCd)
  }
  cdRafId = requestAnimationFrame(tickCd)
})

onBeforeUnmount(() => {
  loop?.stop()
  loop = null
  cancelAnimationFrame(cdRafId)
})

defineExpose({
  getLoop: () => loop,
  kickoff: () => loop?.kickoff(),
})
</script>

<template>
  <div class="canvas-wrap">
    <canvas
      ref="canvasRef"
      :width="GAME_W"
      :height="GAME_H"
      class="game-canvas"
    />
  </div>
</template>

<style lang="less" scoped>
@import '@/assets/variables.less';

.canvas-wrap {
  position: absolute;
  inset: 0;
  width: @game-w;
  height: @game-h;
}
.game-canvas {
  display: block;
  width: @game-w;
  height: @game-h;
  background: #000;
  cursor: crosshair;
}
</style>
