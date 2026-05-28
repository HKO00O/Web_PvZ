// 失败检测：僵尸 x + w < LEFT_MARGIN 即输
import { LEFT_MARGIN } from '../Config'
import { type Zombie } from '../entities/Zombie'

export function checkLose(zombies: Zombie[]): boolean {
  for (const z of zombies) {
    if (z.removed || z.state === 'dying' || z.state === 'dead') continue
    if (z.x + z.w < LEFT_MARGIN) return true
    // 更早一点：僵尸接近 leftMargin 一半穿过时即可（与原版一致 — x+w<leftMargin）
  }
  return false
}
