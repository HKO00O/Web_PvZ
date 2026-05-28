// 种植 / 铲除：处理 Canvas 鼠标事件 → 网格 → 种植 / 铲除
import { COLS, PLANT_SPECS, ROWS, type PlantKind } from '../Config'
import { screenToCell } from '../Grid'
import { createPlant, type Plant } from '../entities/Plant'

export type PlantGrid = (Plant | null)[][]

export function createPlantGrid(): PlantGrid {
  const g: PlantGrid = []
  for (let r = 0; r < ROWS; r++) {
    const row: (Plant | null)[] = []
    for (let c = 0; c < COLS; c++) row.push(null)
    g.push(row)
  }
  return g
}

export interface PlantingHooks {
  onPlanted?: (p: Plant) => void
  onShovelled?: (p: Plant) => void
  onInsufficientSun?: () => void
  onInvalidCell?: () => void
}

export interface PlantingResult {
  ok: boolean
  reason?: 'no-sun' | 'occupied' | 'cooldown' | 'invalid'
  plant?: Plant
}

export function tryPlant(
  grid: PlantGrid,
  list: Plant[],
  kind: PlantKind,
  row: number,
  col: number,
  now: number,
  spend: (cost: number) => boolean,
  cooldownReady: boolean,
): PlantingResult {
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) {
    return { ok: false, reason: 'invalid' }
  }
  if (grid[row][col]) return { ok: false, reason: 'occupied' }
  if (!cooldownReady) return { ok: false, reason: 'cooldown' }
  const spec = PLANT_SPECS[kind]
  if (!spend(spec.cost)) return { ok: false, reason: 'no-sun' }
  const p = createPlant(kind, row, col, now)
  grid[row][col] = p
  list.push(p)
  return { ok: true, plant: p }
}

export function tryShovel(
  grid: PlantGrid,
  list: Plant[],
  row: number,
  col: number,
): Plant | null {
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return null
  const p = grid[row][col]
  if (!p) return null
  p.dead = true
  grid[row][col] = null
  // list 在每帧 cleanup 时移除 dead
  void list
  return p
}

export function cleanupDeadPlants(grid: PlantGrid, list: Plant[]) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i]
    if (p.dead) {
      // grid 可能已置空（铲除路径），也可能仍指向（HP=0 路径）
      if (grid[p.row][p.col] === p) grid[p.row][p.col] = null
      list.splice(i, 1)
    }
  }
}

export function pointToCell(
  screenX: number,
  screenY: number,
  viewportOffset: number,
) {
  return screenToCell(screenX, screenY, viewportOffset)
}
