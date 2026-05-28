import { defineStore } from 'pinia'
import { ref } from 'vue'
import { SUN_START, type PlantKind } from '@/game/Config'

export type Screen = 'loading' | 'playing' | 'lost'

export const useGameStore = defineStore('game', () => {
  // ──── 屏幕切换 ────
  const screen = ref<Screen>('loading')
  // ──── 暂停（GameLoop 会读取此值驱动 GameClock）────
  const isPaused = ref(false)
  // ──── 资源 ────
  const sun = ref(SUN_START)
  // ──── 选种 / 铲子 ────
  const selectedSeed = ref<PlantKind | null>(null)
  const shovelActive = ref(false)
  // ──── 冷却进度（0~1，1 = 满 cooldown）────
  const seedCooldowns = ref<Record<PlantKind, number>>({
    sunflower: 0, peaShooter: 0, wallNut: 0,
    snowPeaShooter: 0, repeater: 0, potatoMine: 0,
  })
  // ──── 波次 ────
  const waveIndex = ref(0)
  const waveCountdownMs = ref(0)
  const isHugeWave = ref(false)
  const showHugeWaveBanner = ref(false)
  // ──── 调试计数（GameLoop 每帧写入；仅 DEV 显示）────
  const debugZombies = ref(0)
  const debugCarts = ref(0)
  const debugPlants = ref(0)
  const debugSunlights = ref(0)
  const debugSpawnQueue = ref(0)
  const debugGameTime = ref(0)
  // ──── 启动序列 ────
  const showReadySetPlant = ref(false)
  const readySetPlantStep = ref<0 | 1 | 2 | 3>(0) // 0 = 隐藏，1 Ready 2 Set 3 Plant

  function setScreen(s: Screen) {
    // 进入战斗时强制按 SUN_START 初始化（防止 HMR 保留旧 sun 值）
    if (s === 'playing' && screen.value !== 'playing') {
      sun.value = SUN_START
    }
    screen.value = s
  }
  function addSun(d: number) { sun.value = Math.max(0, sun.value + d) }
  function trySpend(cost: number): boolean {
    if (sun.value < cost) return false
    sun.value -= cost
    return true
  }
  function selectSeed(k: PlantKind | null) {
    selectedSeed.value = k
    if (k) shovelActive.value = false
  }
  function toggleShovel() {
    shovelActive.value = !shovelActive.value
    if (shovelActive.value) selectedSeed.value = null
  }
  function reset() {
    sun.value = SUN_START
    selectedSeed.value = null
    shovelActive.value = false
    waveIndex.value = 0
    waveCountdownMs.value = 0
    isHugeWave.value = false
    showHugeWaveBanner.value = false
    isPaused.value = false
    showReadySetPlant.value = false
    readySetPlantStep.value = 0
    for (const k in seedCooldowns.value) {
      seedCooldowns.value[k as PlantKind] = 0
    }
  }
  function setLost() { screen.value = 'lost' }
  function restart() {
    reset()
    screen.value = 'playing'
  }

  return {
    screen, isPaused, sun, selectedSeed, shovelActive, seedCooldowns,
    waveIndex, waveCountdownMs, isHugeWave, showHugeWaveBanner,
    showReadySetPlant, readySetPlantStep,
    debugZombies, debugCarts, debugPlants, debugSunlights, debugSpawnQueue, debugGameTime,
    setScreen, addSun, trySpend, selectSeed, toggleShovel, reset,
    setLost, restart,
  }
})
