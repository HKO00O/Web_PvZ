// 出怪系统：按原版 index 0..9 决定僵尸种类
// 0-3 BasicZombie / 4-7 ConeHead / 8-9 BucketHead；index=0 播 awooga；每只随机 groan
// 巨潮：interval=1000ms、强制 FlagZombie
import { GRASS_W, RIGHT_MARGIN, SPAWN_BASE_INTERVAL_MS, type ZombieKind } from '../Config'
import { audio } from '../audio/AudioManager'
import { createZombie, type Zombie } from '../entities/Zombie'
import { randInt } from '../Random'

export interface SpawnSystemState {
  enabled: boolean
  index: number
  nextSpawnAt: number
  intervalMs: number
  // 每次出怪节拍释放的僵尸数量（同时从不同行入场，形成"一波"压迫感）
  batchSize: number
  hugeWave: boolean
  hpMultiplier: number
  // 受波次系统接管时关闭自动 cycle，由外部决定下一只是什么
  manualMode: boolean
  // manualMode 下，外部把待出 kind 队列推进来
  queue: ZombieKind[]
}

export function createSpawnSystemState(): SpawnSystemState {
  return {
    enabled: false, index: 0, nextSpawnAt: 0,
    intervalMs: SPAWN_BASE_INTERVAL_MS, batchSize: 1,
    hugeWave: false, hpMultiplier: 1, manualMode: false, queue: [],
  }
}

export function startSpawn(state: SpawnSystemState, now: number) {
  state.enabled = true
  state.nextSpawnAt = now + state.intervalMs
}

export function stopSpawn(state: SpawnSystemState) {
  state.enabled = false
}

function defaultKind(state: SpawnSystemState): ZombieKind {
  if (state.hugeWave) return 'flag'
  const i = state.index
  if (i <= 3) return 'basic'
  if (i <= 7) return 'cone'
  return 'bucket'
}

export function updateSpawnSystem(
  state: SpawnSystemState,
  zombies: Zombie[],
  now: number,
) {
  if (!state.enabled) return
  if (now < state.nextSpawnAt) return

  // 本节拍释放一批僵尸，分散到不同行，形成集中压迫
  const batch = Math.max(1, state.batchSize)
  const rows = shuffledRows()
  let spawnedThisTick = 0
  let playedAwooga = false

  for (let n = 0; n < batch; n++) {
    let kind: ZombieKind
    if (state.manualMode) {
      if (state.queue.length === 0) break
      kind = state.queue.shift()!
    } else {
      kind = defaultKind(state)
    }

    const row = rows[n % rows.length]
    const x = GRASS_W - RIGHT_MARGIN - 60
    const z = createZombie(kind, row, x, now)
    // 应用 HP 倍率
    if (state.hpMultiplier !== 1) {
      z.hp = Math.floor(z.hp * state.hpMultiplier)
      z.maxHp = z.hp
    }
    zombies.push(z)

    if (state.index === 0 && !playedAwooga) {
      audio.play('awooga')
      playedAwooga = true
    }
    state.index = (state.index + 1) % 10
    spawnedThisTick++
  }

  if (spawnedThisTick > 0) audio.playGroup('groan')
  state.nextSpawnAt = now + state.intervalMs
}

// 行顺序随机化，让一批僵尸尽量铺开到不同行
function shuffledRows(): number[] {
  const rows = [0, 1, 2, 3, 4]
  for (let i = rows.length - 1; i > 0; i--) {
    const j = randInt(0, i)
    ;[rows[i], rows[j]] = [rows[j], rows[i]]
  }
  return rows
}
