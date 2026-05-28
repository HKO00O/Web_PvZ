// 波次系统：单关无限模式
// - N=1..4：仅 basic，数量 5+N，间隔 6000ms
// - N=5..9：basic 70% / cone 30%，数量 8+N
// - N≥10：basic 50% / cone 30% / bucket 20%；每 10 波 isHugeWave=true（间隔 1000ms、数量 ×2、末尾追加 1 个 flag、播 hugeWave + siren）
// - HP 倍率 1.0 * 1.05^(N-1)
// - 推进：spawned == total 且场上 zombies.length==0 → 5s 倒计时 → next wave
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
  hpMul: number
  isHugeWave: boolean
}

export interface WaveSystemState {
  current: Wave | null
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
    total = 5 + index
    composition = { basic: 0.8, cone: 0.2, bucket: 0, flag: 0 }
  } else if (index <= 5) {
    // 路障常驻、铁桶开始登场
    total = 7 + index
    composition = { basic: 0.55, cone: 0.3, bucket: 0.15, flag: 0 }
  } else if (index <= 9) {
    // 重装比例进一步上升
    total = 9 + index
    composition = { basic: 0.4, cone: 0.35, bucket: 0.25, flag: 0 }
  } else {
    // 后期：路障 + 铁桶占大头
    total = 10 + index
    composition = { basic: 0.3, cone: 0.35, bucket: 0.35, flag: 0 }
  }
  if (isHuge) total *= 2
  return {
    index, total, composition,
    spawnInterval: isHuge ? HUGE_WAVE_SPAWN_MS : SPAWN_BASE_INTERVAL_MS,
    hpMul, isHugeWave: isHuge,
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
  state.spawned = 0
  state.countdownEnd = 0
  // 接管 SpawnSystem
  spawn.manualMode = true
  spawn.queue = buildQueue(w)
  spawn.intervalMs = w.spawnInterval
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
      const next = (state.current?.index ?? 0) + 1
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
