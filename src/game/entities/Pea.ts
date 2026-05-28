// 豌豆 / 寒冰豌豆
import { GRASS_W, LEFT_MARGIN, PEA_ATTACK, PEA_H, PEA_SPEED, PEA_W, RIGHT_MARGIN, SNOWPEA_H, SNOWPEA_W } from '../Config'
import { nextId } from '../Random'

export type PeaKind = 'pea' | 'snow'

export interface Pea {
  id: number
  kind: PeaKind
  row: number
  x: number
  y: number
  w: number
  h: number
  endX: number
  attack: number
  removed: boolean
}

export function createPea(kind: PeaKind, row: number, fromX: number, fromY: number): Pea {
  const w = kind === 'snow' ? SNOWPEA_W : PEA_W
  const h = kind === 'snow' ? SNOWPEA_H : PEA_H
  return {
    id: nextId(),
    kind, row,
    x: fromX, y: fromY,
    w, h,
    endX: GRASS_W - RIGHT_MARGIN,
    attack: PEA_ATTACK,
    removed: false,
  }
}

export function updatePea(p: Pea, dt: number) {
  if (p.removed) return
  p.x += PEA_SPEED * dt
  if (p.x > p.endX) p.removed = true
  if (p.x + p.w < LEFT_MARGIN) p.removed = true
}
