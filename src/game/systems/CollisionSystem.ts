// 碰撞系统：豌豆-僵尸命中、僵尸-植物啃咬调度、土豆雷触发
//
// 豌豆命中：pea.x+pea.w 进入 [zombie.x+0.3w, zombie.x+w] 即扣血、销毁
// 啃咬：zombie.x ∈ [plant.x, plant.x + 0.5*plant.w] 时启动 attackTimer 600ms
import { ZOMBIE_ATTACK_INTERVAL_MS } from '../Config'
import { audio } from '../audio/AudioManager'
import { plantTakeHit, type Plant } from '../entities/Plant'
import {
  decelerate, tickZombieFreeze, zombieTakeHit,
  type Zombie, zombieSpeed, DIED_ANIMATION_MS,
} from '../entities/Zombie'
import { type Pea, updatePea } from '../entities/Pea'
import type { PlantGrid } from './PlantingSystem'

// 推进所有僵尸（位移 + 啃咬调度）
export function updateZombies(
  zombies: Zombie[],
  plantGrid: PlantGrid,
  dt: number,
  now: number,
) {
  for (const z of zombies) {
    if (z.state === 'dead' || z.removed) continue
    if (z.state === 'dying') {
      if (now - z.diedStartedAt >= DIED_ANIMATION_MS) {
        z.state = 'dead'
        z.removed = true
      }
      continue
    }
    tickZombieFreeze(z, now)

    // 找当前行最靠左、与 z 接触的植物
    const target = findChompTarget(z, plantGrid)

    if (target) {
      // 进入啃咬态
      if (!z.attacking || z.attackTarget !== target) {
        z.attacking = true
        z.attackTarget = target
        z.state = 'attack'
        z.nextAttackAt = now + ZOMBIE_ATTACK_INTERVAL_MS
        audio.playGroup('chomp')
      } else if (now >= z.nextAttackAt) {
        plantTakeHit(target, z.attack, now)
        if (target.dead) {
          audio.play('gulp')
          z.attacking = false
          z.attackTarget = null
          z.state = 'walk'
        } else {
          audio.playGroup('chomp')
          z.nextAttackAt = now + ZOMBIE_ATTACK_INTERVAL_MS
        }
      }
    } else {
      if (z.attacking) {
        z.attacking = false
        z.attackTarget = null
        z.state = 'walk'
      }
      // 行走
      z.x -= zombieSpeed(z) * dt
    }
  }
}

function findChompTarget(z: Zombie, grid: PlantGrid): Plant | null {
  const row = grid[z.row]
  // 命中区：zombie.x 进入 [plant.x, plant.x + 0.5*plant.w]
  // 优先取最右侧（最先碰到）的植物
  for (let c = row.length - 1; c >= 0; c--) {
    const p = row[c]
    if (!p || p.dead) continue
    if (z.x >= p.x && z.x <= p.x + p.w * 0.5) return p
  }
  return null
}

// 豌豆推进 + 命中检测
export function updatePeas(
  peas: Pea[],
  zombies: Zombie[],
  dt: number,
  now: number,
) {
  for (const p of peas) {
    if (p.removed) continue
    updatePea(p, dt)
    if (p.removed) continue
    // 命中：同行 + pea.x+pea.w 在 [z.x+0.3w, z.x+w] 之间
    const peaRight = p.x + p.w
    let hit: Zombie | null = null
    for (const z of zombies) {
      if (z.row !== p.row) continue
      if (z.state === 'dying' || z.state === 'dead' || z.removed) continue
      if (peaRight >= z.x + 0.3 * z.w && peaRight <= z.x + z.w) {
        hit = z
        break
      }
    }
    if (hit) {
      zombieTakeHit(hit, p.attack, now)
      if (p.kind === 'snow') {
        decelerate(hit, now)
        if (!hit.removed) audio.play('frozen')
      }
      // 命中音效：BucketHead → shieldHit*；其他 → splat*
      if (hit.kind === 'bucket') audio.playGroup('shieldHit')
      else audio.playGroup('splat')
      p.removed = true
    }
  }
}

export function cleanupZombies(zombies: Zombie[]) {
  for (let i = zombies.length - 1; i >= 0; i--) {
    if (zombies[i].removed) zombies.splice(i, 1)
  }
}

export function cleanupPeas(peas: Pea[]) {
  for (let i = peas.length - 1; i >= 0; i--) {
    if (peas[i].removed) peas.splice(i, 1)
  }
}
