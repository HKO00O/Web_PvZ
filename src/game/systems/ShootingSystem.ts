// 射击系统：豌豆射手类植物每隔 SHOOT_INTERVAL_MS 发射一颗豌豆
// 原版触发条件：本行 zombieCount > 0 且攻击 GIF 第 13 帧
// Web 简化：本行有未死亡僵尸 → 启动间歇射击
import { CHUNK_H } from '../Config'
import { type Plant } from '../entities/Plant'
import { type Zombie } from '../entities/Zombie'
import { createPea, type Pea, type PeaKind } from '../entities/Pea'

export const SHOOT_INTERVAL_MS = 1400

// 计每株 shooter 的下一次发射时刻
const lastShotAt = new WeakMap<Plant, number>()

export function updateShooters(plants: Plant[], zombies: Zombie[], peas: Pea[], now: number) {
  for (const p of plants) {
    if (p.dead) continue
    let kind: PeaKind | null = null
    let count = 1
    if (p.kind === 'peaShooter') { kind = 'pea'; count = 1 }
    else if (p.kind === 'snowPeaShooter') { kind = 'snow'; count = 1 }
    else if (p.kind === 'repeater') { kind = 'pea'; count = 2 }
    else continue

    // 视野内是否有同行、x > 该植物 x 的活僵尸
    const hasTarget = zombies.some(z =>
      z.row === p.row && !z.removed && z.state !== 'dying' && z.x + z.w * 0.7 > p.x,
    )
    p.zombieCount = hasTarget ? 1 : 0
    p.state = hasTarget ? 'shoot' : 'idle'
    if (!hasTarget) continue

    const last = lastShotAt.get(p) ?? -Infinity
    if (now - last < SHOOT_INTERVAL_MS) continue
    lastShotAt.set(p, now)
    // 发射点：植物右侧、Y 大约在 12% 高度处
    const px = p.x + p.w
    const py = p.y + CHUNK_H * 0.12
    for (let i = 0; i < count; i++) {
      const pea = createPea(kind, p.row, px + i * 25, py)
      peas.push(pea)
    }
  }
}
