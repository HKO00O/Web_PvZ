// 推车系统：触发 + 移动 + 撞死同行僵尸
import { CART_TRAVEL_MS } from '../Config'
import { audio } from '../audio/AudioManager'
import type { Cart } from '../entities/Cart'
import type { Zombie } from '../entities/Zombie'

export function updateCarts(carts: Cart[], zombies: Zombie[], _dt: number, now: number) {
  for (const c of carts) {
    if (c.removed) continue
    // 触发：同行有未启动的僵尸 x + 0.4w <= cart.x + cart.w
    if (!c.marching) {
      for (const z of zombies) {
        if (z.row !== c.row) continue
        if (z.removed || z.state === 'dying') continue
        if (z.x + z.w * 0.4 <= c.x + c.w) {
          c.marching = true
          c.startedAt = now
          c.startX = c.x
          audio.play('lawnMower')
          break
        }
      }
    }
    if (!c.marching) continue
    // 推进
    const t = Math.min(1, (now - c.startedAt) / CART_TRAVEL_MS)
    c.x = c.startX + (c.endX - c.startX) * t
    // 横扫：碾压同行僵尸
    for (const z of zombies) {
      if (z.row !== c.row) continue
      if (z.removed || z.state === 'dying') continue
      // 命中：僵尸中心 x ∈ [cart.x, cart.x + cart.w]
      const zcx = z.x + z.w * 0.5
      if (zcx >= c.x && zcx <= c.x + c.w) {
        z.hp = 0
        z.state = 'dying'
        z.diedStartedAt = now
        z.attacking = false
      }
    }
    if (t >= 1) c.removed = true
  }
}

export function cleanupCarts(carts: Cart[]) {
  for (let i = carts.length - 1; i >= 0; i--) {
    if (carts[i].removed) carts.splice(i, 1)
  }
}
