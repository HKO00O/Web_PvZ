// 波次系统：单关无限模式
// - N=1..2：仅 basic+少量 cone，数量 10+N*2，间隔 4000ms
// - N=3..5：basic/cone/bucket，数量 16+N*2
// - N=6..9：重装比例上升，数量 22+N*2
// - N≥10：路障+铁桶占大头，数量 28+N*2；每 10 波 isHugeWave=true（间隔 1000ms、数量 ×2、末尾追加 1 个 flag、播 hugeWave + siren）
// - HP 倍率 1.0 * 1.05^(N-1)
// - 推进：spawned == total 且场上 zombies.length==0 → 倒计时 → next wave
import {
  HUGE_WAVE_DURATION_MS, HUGE_WAVE_SPAWN_MS, NEXT_WAVE_COUNTDOWN_MS,
  SPAWN_BASE_INTERVAL_MS, type ZombieKind,
} from '../Config'
import { audio } from '../audio/AudioManager'
import { weightedPick } from '../Random'
import type { SpawnSystemState } from './SpawnSystem'
import type { Zombie } from '../entities/Zombie'

export interface Wave {
  index: number
  total: number
  composition: Record<ZombieKind, number>
  spawnInterval: number
  // 每个出怪节拍同时释放的僵尸数量（随波次递增，制造集中压力）
  batchSize: number
  hpMul: number
  isHugeWave: boolean
}

export interface WaveSystemState {
  current: Wave | null
  // 最近一波（含已结束）的序号，用于在倒计时阶段推算下一波序号
  lastIndex: number
  spawned: number
  // 倒计时（gameTime ms 起算）
  countdownStartAt: number
  countdownEnd: number
  // 巨潮 banner 计时（real time 也行，简单起见使用 gameTime）
  hugeWaveBannerEnd: number
  // 上一波 huge 期间结束需要恢复出怪间隔
  hugeWaveResetAt: number
}

export function createWaveSystemState(): WaveSystemState {
  return {
    current: null,
    lastIndex: 0,
    spawned: 0,
    countdownStartAt: 0,
    countdownEnd: 0,
    hugeWaveBannerEnd: 0,
    hugeWaveResetAt: 0,
  }
}

export function buildWave(index: number): Wave {
  const isHuge = index % 10 === 0
  const hpMul = Math.pow(1.05, index - 1)
  let total: number
  let composition: Record<ZombieKind, number>
  if (index <= 2) {
    // 开局热身：仅普通 + 少量路障，让玩家有时间布阵
    total = 7 + index
    composition = { basic: 0.75, cone: 0.2, bucket: 0, flag: 0.05 }
  } else if (index <= 5) {
    // 路障常驻、铁桶开始登场
    total = 14 + index * 2
    composition = { basic: 0.5, cone: 0.3, bucket: 0.15, flag: 0.05 }
  } else if (index <= 9) {
    // 重装比例进一步上升
    total = 21 + index * 2
    composition = { basic: 0.2, cone: 0.35, bucket: 0.35, flag: 0.1 }
  } else {
    // 后期：路障 + 铁桶占大头
    total = 28 + index * 2
    composition = { basic: 0.1, cone: 0.4, bucket: 0.4, flag: 0.1 }
  }
  if (isHuge) total *= 2
  // 每节拍释放的数量随波次递增：越往后僵尸越成群涌入，难度真正爬升
  // 普通波 2 起步、每 2 波 +1，巨潮直接翻倍且封顶更高
  let batchSize = 2 + Math.floor((index - 1) / 2)
  batchSize = Math.min(batchSize, 5)
  if (isHuge) batchSize = Math.min(batchSize * 2, 10)
  return {
    index, total, composition,
    spawnInterval: isHuge ? HUGE_WAVE_SPAWN_MS : SPAWN_BASE_INTERVAL_MS,
    batchSize, hpMul, isHugeWave: isHuge,
  }
}

// 把当前 wave 转成出怪队列（顺序随机）
function buildQueue(wave: Wave): ZombieKind[] {
  const q: ZombieKind[] = []
  for (let i = 0; i < wave.total; i++) {
    q.push(weightedPick(wave.composition))
  }
  if (wave.isHugeWave) q.push('flag') // 巨潮末尾追加旗帜
  return q
}

export interface WaveCallbacks {
  onWaveStart: (w: Wave) => void
  onWaveEnd: (w: Wave) => void
  onCountdownTick: (msLeft: number) => void
  onHugeBannerStart: () => void
  onHugeBannerEnd: () => void
}

export function startWave(
  state: WaveSystemState,
  spawn: SpawnSystemState,
  index: number,
  now: number,
  cb: WaveCallbacks,
) {
  const w = buildWave(index)
  state.current = w
  state.lastIndex = index
  state.spawned = 0
  state.countdownEnd = 0
  // 接管 SpawnSystem
  spawn.manualMode = true
  spawn.queue = buildQueue(w)
  spawn.intervalMs = w.spawnInterval
  spawn.batchSize = w.batchSize
  spawn.hpMultiplier = w.hpMul
  spawn.hugeWave = w.isHugeWave
  spawn.index = 0
  spawn.enabled = true
  spawn.nextSpawnAt = now + spawn.intervalMs
  // 巨潮：横幅 + 音效
  if (w.isHugeWave) {
    state.hugeWaveBannerEnd = now + 3000
    state.hugeWaveResetAt = now + HUGE_WAVE_DURATION_MS
    audio.play('hugeWave')
    setTimeout(() => audio.play('siren'), 600)
    cb.onHugeBannerStart()
  }
  cb.onWaveStart(w)
}

export function updateWaveSystem(
  state: WaveSystemState,
  spawn: SpawnSystemState,
  zombies: Zombie[],
  now: number,
  cb: WaveCallbacks,
) {
  // 同步 spawned 计数：spawn.queue 长度变化 = 已经出过的怪
  if (state.current) {
    const w = state.current
    const remaining = spawn.queue.length
    state.spawned = w.total + (w.isHugeWave ? 1 : 0) - remaining
  }
  // 巨潮 banner 关闭
  if (state.hugeWaveBannerEnd > 0 && now >= state.hugeWaveBannerEnd) {
    state.hugeWaveBannerEnd = 0
    cb.onHugeBannerEnd()
  }
  // 出怪倒计时
  if (state.countdownEnd > 0) {
    const left = Math.max(0, state.countdownEnd - now)
    cb.onCountdownTick(left)
    if (now >= state.countdownEnd) {
      state.countdownEnd = 0
      // current 在上一波结束时已置空，用 lastIndex 推算下一波序号
      const next = state.lastIndex + 1
      startWave(state, spawn, next, now, cb)
    }
    return
  }
  // 当前波是否结束：队列空 + 场上没有活僵尸
  if (state.current && spawn.queue.length === 0 && noLivingZombies(zombies)) {
    const finished = state.current
    state.current = null
    cb.onWaveEnd(finished)
    state.countdownStartAt = now
    state.countdownEnd = now + NEXT_WAVE_COUNTDOWN_MS
  }
}

function noLivingZombies(zombies: Zombie[]): boolean {
  for (const z of zombies) {
    if (z.removed) continue
    if (z.state === 'dying' || z.state === 'dead') continue
    return false
  }
  return true
}
