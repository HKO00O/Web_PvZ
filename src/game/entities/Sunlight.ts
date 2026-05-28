// 阳光实体：飘落 + 8s 寿命 + 收集飞行
import { GAME_H, LEFT_MARGIN, SUN_COLLECT_MS, SUN_FALL_MS, SUN_LIFETIME_MS } from '../Config'
import { nextId } from '../Random'

export type SunlightSource = 'natural' | 'plant'
export type SunlightPhase = 'spawn-grow' | 'falling' | 'idle' | 'collecting' | 'gone'

export interface Sunlight {
  id: number
  source: SunlightSource
  // 草坪坐标（左上）
  x: number
  y: number
  w: number
  h: number
  // 飘落起止
  startY: number
  endY: number
  phase: SunlightPhase
  // 时间锚点（gameTime ms）
  spawnAt: number
  fallStart: number
  fallEnd: number
  idleUntil: number
  // 收集飞行
  collectStart: number
  collectFromX: number
  collectFromY: number
  collectTargetX: number
  collectTargetY: number
  scale: number
}

export function createSunlight(
  source: SunlightSource,
  spawnX: number,
  spawnY: number,
  endY: number,
  now: number,
): Sunlight {
  const w = 66, h = 66
  const isNatural = source === 'natural'
  return {
    id: nextId(),
    source,
    x: spawnX - w / 2, y: spawnY - h / 2,
    w, h,
    startY: spawnY,
    endY,
    phase: isNatural ? 'falling' : 'spawn-grow',
    spawnAt: now,
    fallStart: isNatural ? now : now + 300,
    fallEnd: isNatural ? now + SUN_FALL_MS : now + 300,
    idleUntil: 0,
    collectStart: 0,
    collectFromX: 0,
    collectFromY: 0,
    collectTargetX: 0,
    collectTargetY: 0,
    scale: isNatural ? 1 : 0.5,
  }
}

// 自然阳光起点（顶部）+ 终点 Y
export function naturalSpawnPoint(): { x: number; y: number; endY: number } {
  const minX = LEFT_MARGIN + 50
  const maxX = LEFT_MARGIN + 800 - 50
  const x = minX + Math.random() * (maxX - minX)
  const y = 90
  const endY = y + (GAME_H - y - 80) * (0.3 + Math.random() * 0.6)
  return { x, y, endY }
}

export function updateSunlight(s: Sunlight, now: number) {
  if (s.phase === 'gone') return
  if (s.phase === 'spawn-grow') {
    const t = Math.min(1, (now - s.spawnAt) / 300)
    s.scale = 0.5 + t * 0.5
    if (t >= 1) {
      s.phase = 'idle'
      s.idleUntil = now + SUN_LIFETIME_MS
    }
  } else if (s.phase === 'falling') {
    const t = Math.min(1, (now - s.fallStart) / SUN_FALL_MS)
    s.y = s.startY + (s.endY - s.startY) * t - s.h / 2
    if (t >= 1) {
      s.phase = 'idle'
      s.idleUntil = now + SUN_LIFETIME_MS
    }
  } else if (s.phase === 'idle') {
    if (now >= s.idleUntil) s.phase = 'gone'
  } else if (s.phase === 'collecting') {
    const t = Math.min(1, (now - s.collectStart) / SUN_COLLECT_MS)
    s.x = s.collectFromX + (s.collectTargetX - s.collectFromX) * t
    s.y = s.collectFromY + (s.collectTargetY - s.collectFromY) * t
    s.scale = 1 - t * 0.5
    if (t >= 1) s.phase = 'gone'
  }
}

export function startCollect(
  s: Sunlight,
  targetGrassX: number,
  targetGrassY: number,
  now: number,
) {
  s.phase = 'collecting'
  s.collectStart = now
  s.collectFromX = s.x
  s.collectFromY = s.y
  s.collectTargetX = targetGrassX - s.w / 2
  s.collectTargetY = targetGrassY - s.h / 2
}
