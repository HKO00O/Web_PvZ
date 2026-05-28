// 植物实体：状态字段 + 行为状态机
// 渲染由 Renderer 配合 GIF DOM 层做，此处只维护数据。
import {
  CHUNK_H, CHUNK_W, PLANT_SPECS, PLANT_TWINKLE_MS,
  POTATO_MINE_READY_MS, SUNFLOWER_PRODUCE_MS, type PlantKind,
} from '../Config'
import { cellRect } from '../Grid'
import { nextId } from '../Random'

export type PlantState = 'idle' | 'shoot' | 'rising' | 'ready' | 'exploded' | 'dying'

export interface Plant {
  id: number
  kind: PlantKind
  row: number
  col: number
  // 草坪坐标（左上）
  x: number
  y: number
  w: number
  h: number
  hp: number
  maxHp: number
  state: PlantState
  // 时间戳（gameTime 毫秒）
  bornAt: number
  // 闪烁结束时间（受击反馈）
  twinkleUntil: number
  // 攻击时显示的反派标识：当前行该植物视野内是否有僵尸（射手专用）
  zombieCount: number
  // sunflower：下一次产光的 gameTime
  nextProduceAt: number
  // potatoMine：是否已就绪、是否已爆
  ready: boolean
  exploded: boolean
  // 爆炸残留消失时刻（mashedPotato 1s 后真正移除）
  removeAt: number
  // 死亡 / 移除标记
  dead: boolean
}

export function createPlant(kind: PlantKind, row: number, col: number, now: number): Plant {
  const spec = PLANT_SPECS[kind]
  const cell = cellRect(row, col)
  const w = CHUNK_W * 0.9
  const h = CHUNK_H * 0.9
  const x = cell.x + (CHUNK_W - w) / 2
  const y = cell.y + (CHUNK_H - h) / 2
  return {
    id: nextId(),
    kind, row, col,
    x, y, w, h,
    hp: spec.hp,
    maxHp: spec.hp,
    state: 'idle',
    bornAt: now,
    twinkleUntil: 0,
    zombieCount: 0,
    nextProduceAt: kind === 'sunflower' ? now + SUNFLOWER_PRODUCE_MS : 0,
    ready: false,
    exploded: false,
    removeAt: 0,
    dead: false,
  }
}

export function plantIsBeingTwinkled(p: Plant, now: number): boolean {
  return now < p.twinkleUntil
}

export function plantTakeHit(p: Plant, dmg: number, now: number) {
  p.hp -= dmg
  p.twinkleUntil = now + PLANT_TWINKLE_MS
  if (p.hp <= 0) p.dead = true
}

// PotatoMine：从种下计数到就绪
export function plantTickPotatoMine(p: Plant, now: number) {
  if (p.kind !== 'potatoMine') return
  if (!p.ready && now - p.bornAt >= POTATO_MINE_READY_MS) {
    p.ready = true
    p.state = 'ready'
  } else if (!p.ready) {
    p.state = 'idle' // initializing
  }
}
