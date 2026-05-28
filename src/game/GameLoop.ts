// 游戏主循环：requestAnimationFrame → tick(systems) → render
import { GameClock } from './GameClock'
import { type PlantKind } from './Config'
import { plantTickPotatoMine, type Plant } from './entities/Plant'
import { type Sunlight, startCollect } from './entities/Sunlight'
import { type Zombie } from './entities/Zombie'
import { type Pea } from './entities/Pea'
import { createCarts, type Cart } from './entities/Cart'
import { audio } from './audio/AudioManager'
import {
  cleanupDeadPlants, createPlantGrid, type PlantGrid,
  pointToCell, tryPlant, tryShovel,
} from './systems/PlantingSystem'
import {
  createSunlightSystemState, pickSunlightAt, SUN_COLLECT_TARGET,
  updateSunlightSystem, type SunlightSystemState,
} from './systems/SunlightSystem'
import {
  cleanupPeas, cleanupZombies, updatePeas, updateZombies,
} from './systems/CollisionSystem'
import { updateShooters } from './systems/ShootingSystem'
import { applyShake, updatePotatoMines } from './systems/PotatoMineSystem'
import { cleanupCarts, updateCarts } from './systems/CartSystem'
import { createSpawnSystemState, stopSpawn, updateSpawnSystem, type SpawnSystemState } from './systems/SpawnSystem'
import { createWaveSystemState, startWave, updateWaveSystem, type WaveSystemState, type Wave } from './systems/WaveSystem'
import { checkLose } from './systems/WinLoseSystem'
import { createRenderState, Renderer, type RenderState } from './render/Renderer'
import { GifLayer } from './render/GifLayer'

export interface GameWorld {
  plants: Plant[]
  plantGrid: PlantGrid
  zombies: Zombie[]
  peas: Pea[]
  carts: Cart[]
  sunlightState: SunlightSystemState
  spawnState: SpawnSystemState
  waveState: WaveSystemState
}

export interface GameHooks {
  onSunCollected: () => void
  trySpend: (cost: number) => boolean
  getSelectedSeed: () => PlantKind | null
  isSeedReady: (kind: PlantKind) => boolean
  onPlanted: (p: Plant) => void
  isShovelActive: () => boolean
  onShovelled: () => void
  isPaused: () => boolean
  isEnabled: () => boolean
  onLose: () => void
  // M6
  onWaveStart: (w: Wave) => void
  onWaveEnd: (w: Wave) => void
  onCountdownTick: (msLeft: number) => void
  onHugeBannerStart: () => void
  onHugeBannerEnd: () => void
}

export class GameLoop {
  clock = new GameClock()
  world: GameWorld
  renderState: RenderState
  renderer: Renderer
  gifLayer: GifLayer
  hooks: GameHooks
  canvas: HTMLCanvasElement
  private rafId = 0
  private running = false
  private pointerX = -1
  private pointerY = -1
  private lostFired = false

  constructor(canvas: HTMLCanvasElement, hooks: GameHooks) {
    this.canvas = canvas
    this.hooks = hooks
    this.renderState = createRenderState()
    this.renderer = new Renderer(canvas, this.renderState)
    // GifLayer 挂在 canvas 的父容器内（与 canvas 同坐标系）
    const host = canvas.parentElement ?? document.body
    this.gifLayer = new GifLayer(host)
    this.world = {
      plants: [],
      plantGrid: createPlantGrid(),
      zombies: [],
      peas: [],
      carts: createCarts(),
      sunlightState: createSunlightSystemState(0),
      spawnState: createSpawnSystemState(),
      waveState: createWaveSystemState(),
    }
    this.bindMouseEvents()
  }

  private bindMouseEvents() {
    const cv = this.canvas
    const px = (e: MouseEvent) => {
      const rect = cv.getBoundingClientRect()
      this.pointerX = ((e.clientX - rect.left) / rect.width) * cv.width
      this.pointerY = ((e.clientY - rect.top) / rect.height) * cv.height
    }
    cv.addEventListener('mousemove', e => {
      px(e)
      this.updatePreview()
    })
    cv.addEventListener('mouseleave', () => {
      this.pointerX = -1
      this.pointerY = -1
      this.renderState.previewRow = -1
      this.renderState.previewCol = -1
    })
    cv.addEventListener('click', e => {
      px(e)
      this.handleClick()
    })
  }

  private updatePreview() {
    const seed = this.hooks.getSelectedSeed()
    const shovel = this.hooks.isShovelActive()
    if (!seed && !shovel) {
      this.renderState.previewRow = -1
      this.renderState.previewCol = -1
      this.renderState.previewKind = null
      this.renderState.shovelHover = false
      return
    }
    const cell = pointToCell(this.pointerX, this.pointerY, this.renderState.offsetX)
    if (cell) {
      this.renderState.previewRow = cell.row
      this.renderState.previewCol = cell.col
      this.renderState.previewKind = seed
      this.renderState.shovelHover = shovel
    } else {
      this.renderState.previewRow = -1
      this.renderState.previewCol = -1
    }
  }

  private handleClick() {
    if (!this.hooks.isEnabled()) return
    if (this.hooks.isPaused()) return
    const now = this.clock.gameTime

    const s = pickSunlightAt(
      this.world.sunlightState, this.pointerX, this.pointerY, this.renderState.offsetX,
    )
    if (s) {
      audio.play('points')
      startCollect(s, SUN_COLLECT_TARGET.x, SUN_COLLECT_TARGET.y, now)
      this.hooks.onSunCollected()
      return
    }

    if (this.hooks.isShovelActive()) {
      const cell = pointToCell(this.pointerX, this.pointerY, this.renderState.offsetX)
      if (!cell) return
      const removed = tryShovel(this.world.plantGrid, this.world.plants, cell.row, cell.col)
      if (removed) {
        audio.play('plant0')
        this.hooks.onShovelled()
      }
      return
    }

    const seed = this.hooks.getSelectedSeed()
    if (!seed) return
    const cell = pointToCell(this.pointerX, this.pointerY, this.renderState.offsetX)
    if (!cell) return
    const ready = this.hooks.isSeedReady(seed)
    if (!ready) {
      audio.play('buzzer')
      return
    }
    const res = tryPlant(
      this.world.plantGrid, this.world.plants,
      seed, cell.row, cell.col, now,
      this.hooks.trySpend, true,
    )
    if (res.ok && res.plant) {
      audio.playGroup('plant')
      this.hooks.onPlanted(res.plant)
    } else if (res.reason === 'no-sun') {
      audio.play('buzzer')
    }
  }

  start() {
    if (this.running) return
    this.running = true
    this.lostFired = false
    this.clock.start()
    // 不在此处开第 1 波。等外部 kickoff() 触发（ReadySetPlant 完成后）。
    const tick = (now: number) => {
      if (!this.running) return
      this.clock.setPaused(this.hooks.isPaused())
      const dt = this.clock.tick(now)
      this.update(dt)
      this.render()
      this.rafId = requestAnimationFrame(tick)
    }
    this.rafId = requestAnimationFrame(tick)
  }

  // 外部在 Ready/Set/Plant 结束后调用
  kickoff() {
    if (this.world.waveState.current) return
    startWave(this.world.waveState, this.world.spawnState, 1, this.clock.gameTime, this.waveCb())
  }

  private waveCb() {
    return {
      onWaveStart: (w: Wave) => this.hooks.onWaveStart(w),
      onWaveEnd: (w: Wave) => this.hooks.onWaveEnd(w),
      onCountdownTick: (ms: number) => this.hooks.onCountdownTick(ms),
      onHugeBannerStart: () => this.hooks.onHugeBannerStart(),
      onHugeBannerEnd: () => this.hooks.onHugeBannerEnd(),
    }
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.rafId)
    stopSpawn(this.world.spawnState)
    this.gifLayer.destroy()
  }

  private update(dt: number) {
    if (!this.hooks.isEnabled()) return
    if (this.hooks.isPaused()) {
      // 暂停时也要驱动 GifLayer reconcile（让位置不漂），但 GIF 帧由浏览器决定
      // 简单做法：暂停时直接 return，DOM 元素留在原地，GIF 仍会播但视觉上不再移动
      return
    }
    const now = this.clock.gameTime

    // 波次推进
    updateWaveSystem(this.world.waveState, this.world.spawnState, this.world.zombies, now, this.waveCb())
    // 出怪
    updateSpawnSystem(this.world.spawnState, this.world.zombies, now)

    // 植物
    for (const p of this.world.plants) plantTickPotatoMine(p, now)
    updatePotatoMines(this.world.plants, this.world.zombies, now)
    cleanupDeadPlants(this.world.plantGrid, this.world.plants)

    // 射击
    updateShooters(this.world.plants, this.world.zombies, this.world.peas, now)

    // 豌豆 + 命中
    updatePeas(this.world.peas, this.world.zombies, dt, now)
    cleanupPeas(this.world.peas)

    // 僵尸位移 + 啃咬
    updateZombies(this.world.zombies, this.world.plantGrid, dt, now)
    // 推车（在僵尸推进之后做拦截）
    updateCarts(this.world.carts, this.world.zombies, dt, now)
    cleanupCarts(this.world.carts)
    cleanupZombies(this.world.zombies)

    // 阳光
    updateSunlightSystem(this.world.sunlightState, this.world.plants, now, true)

    // 失败检测
    if (!this.lostFired && checkLose(this.world.zombies)) {
      this.lostFired = true
      stopSpawn(this.world.spawnState)
      audio.play('loseSound')
      this.hooks.onLose()
    }
  }

  private render() {
    const r = this.renderer
    const now = this.clock.gameTime
    applyShake(this.renderState, now)
    r.clear()
    r.drawGrass()
    r.drawGrid()
    r.drawPreview()
    // Canvas 始终画静态：植物阴影 / 血条 / 土豆泥 / 豌豆
    r.drawPlants(this.world.plants, now)
    r.drawPeas(this.world.peas)

    const paused = this.hooks.isPaused()
    if (paused) {
      // 暂停 / 失败时：DOM GIF 层下钻 → 改用 Canvas 画静帧
      this.gifLayer.setVisible(false)
      r.drawCartsStatic(this.world.carts)
      r.drawPlantsStatic(this.world.plants)
      r.drawZombiesStatic(this.world.zombies)
      r.drawSunlightsStatic(this.world.sunlightState.sunlights)
    } else {
      this.gifLayer.setVisible(true)
      this.gifLayer.update(
        {
          plants: this.world.plants,
          zombies: this.world.zombies,
          sunlights: this.world.sunlightState.sunlights,
          carts: this.world.carts,
        },
        this.renderState,
        now,
      )
    }
  }

  getPlants(): Plant[] { return this.world.plants }
  getZombies(): Zombie[] { return this.world.zombies }
  getSunlights(): Sunlight[] { return this.world.sunlightState.sunlights }
  getOffsetX(): number {
    return this.renderState.offsetX + this.renderState.shakeX
  }
  getShakeY(): number { return this.renderState.shakeY }
  getGameTime(): number { return this.clock.gameTime }
}
