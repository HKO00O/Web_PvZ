// 僵尸实体：状态字段 + 行为状态机
import { rowYBottom } from '../Grid'
import { ZOMBIE_BASE_SPEED, ZOMBIE_FREEZE_DURATION_MS, ZOMBIE_SPECS, type ZombieKind } from '../Config'
import { nextId, randInt } from '../Random'
import type { Plant } from './Plant'

export type ZombieState = 'walk' | 'attack' | 'dying' | 'dead'

export interface Zombie {
  id: number
  kind: ZombieKind
  row: number
  // 草坪坐标（左上）
  x: number
  y: number
  w: number
  h: number
  hp: number
  maxHp: number
  attack: number
  // 速度倍率（受减速影响），最终 speed = baseSpeed * speedMul
  baseSpeed: number
  speedMul: number
  state: ZombieState
  attacking: boolean
  attackTarget: Plant | null
  // 攻击节拍（gameTime ms）
  nextAttackAt: number
  // 减速结束（gameTime ms），0 = 未减速
  frozenUntil: number
  // 闪烁结束
  twinkleUntil: number
  // 站立动画用：随机选 0/1 资源
  variant: 0 | 1
  // 移除标记（用于 cleanup）
  removed: boolean
  // 死亡动画选用 0/1/2
  diedVariant: 0 | 1 | 2
  diedStartedAt: number
}

export function createZombie(kind: ZombieKind, row: number, fromX: number, _now: number): Zombie {
  const spec = ZOMBIE_SPECS[kind]
  // 高度按行高比例：h = chunk_h * 1.32（原版铁桶等接近 1.4，普通约 1.35），简化成定值 130~150
  // 用纹理高度等比换算：基准高度 = 行高 * 1.5（让僵尸视觉与原版 24~27% 屏高吻合）
  const h = 144 // 大致中位（FlagZombie 150 / Basic 130）
  const w = (h / spec.texH) * spec.texW
  const y = rowYBottom(row) - h
  return {
    id: nextId(),
    kind, row,
    x: fromX, y, w, h,
    hp: spec.hp,
    maxHp: spec.hp,
    attack: spec.attack,
    baseSpeed: ZOMBIE_BASE_SPEED,
    speedMul: 1,
    state: 'walk',
    attacking: false,
    attackTarget: null,
    nextAttackAt: 0,
    frozenUntil: 0,
    twinkleUntil: 0,
    variant: (randInt(0, 1) as 0 | 1),
    removed: false,
    diedVariant: (randInt(0, 2) as 0 | 1 | 2),
    diedStartedAt: 0,
  }
}

export function zombieSpeed(z: Zombie): number {
  return z.baseSpeed * z.speedMul
}

export function decelerate(z: Zombie, now: number) {
  if (now < z.frozenUntil) {
    z.frozenUntil = now + ZOMBIE_FREEZE_DURATION_MS
    return
  }
  z.speedMul *= 0.5
  z.frozenUntil = now + ZOMBIE_FREEZE_DURATION_MS
}

export function tickZombieFreeze(z: Zombie, now: number) {
  if (z.frozenUntil > 0 && now >= z.frozenUntil) {
    z.frozenUntil = 0
    z.speedMul = 1
  }
}

export function zombieTakeHit(z: Zombie, dmg: number, now: number) {
  z.hp -= dmg
  z.twinkleUntil = now + 80
  if (z.hp <= 0 && z.state !== 'dying') {
    z.state = 'dying'
    z.diedStartedAt = now
    z.attacking = false
    z.attackTarget = null
  }
}

// DiedZombie 动画时长（gif 大概 1.5s）
export const DIED_ANIMATION_MS = 1500
