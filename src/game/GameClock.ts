// 暂停感知时间轴：仅在 !paused 时累加 dt，所有逻辑用 gameTime 比较。
// 取代 QML SuspendableTimer。

export class GameClock {
  gameTime = 0     // 游戏内累计毫秒
  realTime = 0     // 真实累计毫秒（用于 UI 动画，不受暂停影响）
  paused = false
  private lastNow = 0
  private started = false

  start(now: number = performance.now()) {
    this.lastNow = now
    this.started = true
  }

  // 每帧调用，返回本帧 dt（已考虑暂停）
  tick(now: number = performance.now()): number {
    if (!this.started) {
      this.lastNow = now
      this.started = true
      return 0
    }
    const realDt = now - this.lastNow
    this.lastNow = now
    this.realTime += realDt
    if (this.paused) return 0
    this.gameTime += realDt
    return realDt
  }

  setPaused(v: boolean) {
    this.paused = v
  }
}
