// 阳光系统：自然阳光 + 向日葵产光
import { LEFT_MARGIN, NATURAL_SUN_INTERVAL_MS, SUNFLOWER_PRODUCE_MS } from '../Config'
import { type Plant } from '../entities/Plant'
import {
  createSunlight, naturalSpawnPoint, type Sunlight, updateSunlight,
} from '../entities/Sunlight'

export interface SunlightSystemState {
  nextNaturalAt: number
  sunlights: Sunlight[]
}

export function createSunlightSystemState(now: number): SunlightSystemState {
  return {
    nextNaturalAt: now + NATURAL_SUN_INTERVAL_MS,
    sunlights: [],
  }
}

export function updateSunlightSystem(
  state: SunlightSystemState,
  plants: Plant[],
  now: number,
  enabled: boolean,
) {
  if (enabled && now >= state.nextNaturalAt) {
    const p = naturalSpawnPoint()
    state.sunlights.push(createSunlight('natural', p.x, p.y, p.endY, now))
    state.nextNaturalAt = now + NATURAL_SUN_INTERVAL_MS
  }

  // 向日葵产光
  for (const pl of plants) {
    if (pl.dead || pl.kind !== 'sunflower') continue
    if (pl.nextProduceAt && now >= pl.nextProduceAt) {
      const cx = pl.x + pl.w / 2
      const cy = pl.y + pl.h / 2
      // 在向日葵周围一小圈随机
      const dx = (Math.random() - 0.5) * 80
      const dy = 30 + Math.random() * 30
      state.sunlights.push(createSunlight('plant', cx + dx, cy + dy, cy + dy, now))
      pl.nextProduceAt = now + SUNFLOWER_PRODUCE_MS
    }
  }

  for (const s of state.sunlights) updateSunlight(s, now)
  state.sunlights = state.sunlights.filter(s => s.phase !== 'gone')
}

// 给定屏幕坐标 → 返回点击命中的阳光（最近一个），用 viewportOffset 转换
export function pickSunlightAt(
  state: SunlightSystemState,
  screenX: number,
  screenY: number,
  viewportOffset: number,
): Sunlight | null {
  const grassX = screenX - viewportOffset
  const grassY = screenY
  // 反向遍历优先取顶层
  for (let i = state.sunlights.length - 1; i >= 0; i--) {
    const s = state.sunlights[i]
    if (s.phase !== 'idle' && s.phase !== 'falling' && s.phase !== 'spawn-grow') continue
    const w = s.w * s.scale
    const h = s.h * s.scale
    const cx = s.x + s.w / 2
    const cy = s.y + s.h / 2
    if (grassX >= cx - w / 2 && grassX <= cx + w / 2 &&
        grassY >= cy - h / 2 && grassY <= cy + h / 2) {
      return s
    }
  }
  return null
}

// 种子栏左上方坐标（草坪坐标系）
export const SUN_COLLECT_TARGET = {
  // 屏幕上种子栏 SunCounter 的位置约在 (LEFT_MARGIN-100, 20)，
  // 这里给 collect 动画一个目标点，UI 会同步把数字 +25
  x: LEFT_MARGIN + 8,
  y: 20,
}
