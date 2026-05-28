import { AREA_Y, CHUNK_H, CHUNK_W, COLS, LEFT_MARGIN, ROWS } from './Config'

// 行列 ↔ 像素（草坪坐标系，左上原点）
// 草坪宽度 1400px，渲染时整张草坪平移到 -LEFT_MARGIN，即左侧房子完全隐藏。

export interface CellPx {
  x: number
  y: number
  w: number
  h: number
  cx: number
  cy: number
}

export function cellRect(row: number, col: number): CellPx {
  const x = LEFT_MARGIN + col * CHUNK_W
  const y = AREA_Y + row * CHUNK_H
  return { x, y, w: CHUNK_W, h: CHUNK_H, cx: x + CHUNK_W / 2, cy: y + CHUNK_H / 2 }
}

// 屏幕坐标（以草坪整体平移到 viewportOffset 后的坐标）→ 行列
// viewportOffset 是草坪相对屏幕的水平位移，正常战斗中 = -LEFT_MARGIN。
export function screenToCell(
  screenX: number,
  screenY: number,
  viewportOffset: number,
): { row: number; col: number } | null {
  const grassX = screenX - viewportOffset
  const grassY = screenY
  if (grassX < LEFT_MARGIN) return null
  const col = Math.floor((grassX - LEFT_MARGIN) / CHUNK_W)
  const row = Math.floor((grassY - AREA_Y) / CHUNK_H)
  if (row < 0 || row >= ROWS) return null
  if (col < 0 || col >= COLS) return null
  return { row, col }
}

export function rowYBottom(row: number): number {
  return AREA_Y + (row + 1) * CHUNK_H
}

export function rowYCenter(row: number): number {
  return AREA_Y + (row + 0.5) * CHUNK_H
}

// 推车初始位置（草坪坐标系）
export function cartXY(row: number, cartW: number, cartH: number) {
  return {
    x: LEFT_MARGIN - cartW * 0.4,
    y: rowYBottom(row) - cartH,
  }
}
