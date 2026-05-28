// 通用实体基础工具：状态字段定义 + 屏幕坐标计算
import { LEFT_MARGIN } from '../Config'

export type EntityId = number

// 草坪坐标系：x ∈ [0, GRASS_W]，y ∈ [0, GAME_H]
// 屏幕坐标：screenX = grassX + viewportOffsetX
export function grassToScreenX(grassX: number, viewportOffsetX: number): number {
  return grassX + viewportOffsetX
}

export function screenToGrassX(screenX: number, viewportOffsetX: number): number {
  return screenX - viewportOffsetX
}

// 默认：草坪平移 -LEFT_MARGIN，房子区贴左屏边
export function defaultViewportOffset(): number {
  return -LEFT_MARGIN
}
