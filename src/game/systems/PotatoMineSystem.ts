// 土豆雷：ready 后被靠近的同行僵尸触发爆炸
// 范围：原版"圆心格内全部同行僵尸"。这里采用：以土豆雷中心为圆心，
// 半径 = chunk 宽 * 0.9，命中即直接 die。
import { CHUNK_W } from '../Config'
import { audio } from '../audio/AudioManager'
import { type Plant } from '../entities/Plant'
import { type Zombie } from '../entities/Zombie'
import type { RenderState } from '../render/Renderer'

const MASHED_LINGER_MS = 1000
const SHAKE_MS = 200
const SHAKE_AMP = 8

export interface PotatoExplosionFx {
  endAt: number
}

interface ShakeFx {
  endAt: number
}

let shake: ShakeFx | null = null

export function updatePotatoMines(plants: Plant[], zombies: Zombie[], now: number) {
  for (const p of plants) {
    if (p.dead) continue
    if (p.kind !== 'potatoMine') continue
    if (p.exploded) {
      // 残留时间到了 → dead
      if (now >= p.removeAt) p.dead = true
      continue
    }
    if (!p.ready) continue
    // 触发：同行僵尸 x 进入 [potatoMine.x - 5, potatoMine.x + w + 5]
    const minX = p.x - 5
    const maxX = p.x + p.w + 5
    let triggered = false
    for (const z of zombies) {
      if (z.row !== p.row) continue
      if (z.removed || z.state === 'dying') continue
      const zx = z.x
      if (zx + z.w * 0.5 >= minX && zx <= maxX) { triggered = true; break }
    }
    if (!triggered) continue

    // 爆炸：清除半径内同行僵尸
    // 半径 = 2 * CHUNK_W（覆盖土豆雷所在格 + 左右各 1 格，共"最近 2 格"内的所有僵尸）
    p.exploded = true
    p.state = 'exploded'
    p.removeAt = now + MASHED_LINGER_MS
    const cx = p.x + p.w / 2
    const cy = p.y + p.h / 2
    const r2 = (CHUNK_W * 2) ** 2
    for (const z of zombies) {
      if (z.row !== p.row) continue
      if (z.removed || z.state === 'dying') continue
      const zcx = z.x + z.w / 2
      const zcy = z.y + z.h / 2
      const dx = zcx - cx
      const dy = zcy - cy
      if (dx * dx + dy * dy <= r2) {
        z.hp = 0
        z.state = 'dying'
        z.diedStartedAt = now
        z.attacking = false
      }
    }
    audio.play('potatoMine')
    shake = { endAt: now + SHAKE_MS }
  }
}

export function applyShake(state: RenderState, now: number) {
  if (!shake) {
    state.shakeX = 0; state.shakeY = 0
    return
  }
  if (now >= shake.endAt) {
    shake = null
    state.shakeX = 0; state.shakeY = 0
    return
  }
  state.shakeX = (Math.random() - 0.5) * 2 * SHAKE_AMP
  state.shakeY = (Math.random() - 0.5) * 2 * SHAKE_AMP
}
