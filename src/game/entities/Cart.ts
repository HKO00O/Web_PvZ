// 小推车：5 行各一辆。僵尸越过 cart.x + cart.width 时启动 march()，3s 内横扫到右边界
import { GRASS_W, RIGHT_MARGIN } from '../Config'
import { rowYBottom } from '../Grid'
import { nextId } from '../Random'
import { LEFT_MARGIN } from '../Config'

export interface Cart {
  id: number
  row: number
  x: number
  y: number
  w: number
  h: number
  // 行进起止
  startX: number
  endX: number
  startedAt: number
  marching: boolean
  removed: boolean
}

const CART_H = 60
const CART_W = (CART_H / 70) * 85 // ≈ 73

export function createCarts(): Cart[] {
  const arr: Cart[] = []
  for (let row = 0; row < 5; row++) {
    arr.push({
      id: nextId(),
      row,
      x: LEFT_MARGIN - CART_W * 0.4,
      y: rowYBottom(row) - CART_H,
      w: CART_W,
      h: CART_H,
      startX: 0,
      endX: GRASS_W - RIGHT_MARGIN,
      startedAt: 0,
      marching: false,
      removed: false,
    })
  }
  return arr
}
