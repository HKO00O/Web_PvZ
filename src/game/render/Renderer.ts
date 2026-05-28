// Canvas 渲染层（仅画"静态/无动画"内容 + 暂停时的实体快照）。
//   • 草坪、网格、阴影
//   • 豌豆、土豆泥、网格预览、植物血条
//   • 暂停期 / 失败画面下：drawXxxStatic 复刻 GIF 当前帧（保证 PauseMenu 蒙层下不出现"还在跑"的实体）
//
// 正常运行时所有 GIF 动画走 GifLayer，DOM <img> 让浏览器原生播 GIF。
import {
  AREA_Y, CHUNK_H, CHUNK_W, COLS, GAME_H, GAME_W, GRASS_W,
  LEFT_MARGIN, PLANT_SPECS, ROWS, SCENE, ZOMBIE_SPECS,
} from '../Config'
import { type Plant } from '../entities/Plant'
import { type Zombie } from '../entities/Zombie'
import { type Pea } from '../entities/Pea'
import { type Sunlight } from '../entities/Sunlight'
import { type Cart } from '../entities/Cart'
import { getImage } from './SpriteCache'

export interface RenderState {
  offsetX: number
  showGrid: boolean
  shakeX: number
  shakeY: number
  // 预览（hover 中的格子 + 选中的植物种类）
  previewRow: number
  previewCol: number
  previewKind: import('../Config').PlantKind | null
  shovelHover: boolean
}

export function createRenderState(): RenderState {
  return {
    offsetX: -LEFT_MARGIN,
    showGrid: false,
    shakeX: 0,
    shakeY: 0,
    previewRow: -1,
    previewCol: -1,
    previewKind: null,
    shovelHover: false,
  }
}

export class Renderer {
  ctx: CanvasRenderingContext2D
  state: RenderState

  constructor(canvas: HTMLCanvasElement, state: RenderState) {
    canvas.width = GAME_W
    canvas.height = GAME_H
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2d context unavailable')
    this.ctx = ctx
    this.state = state
  }

  clear() { this.ctx.clearRect(0, 0, GAME_W, GAME_H) }

  withCamera(fn: () => void) {
    const { ctx, state } = this
    ctx.save()
    ctx.translate(state.offsetX + state.shakeX, state.shakeY)
    fn()
    ctx.restore()
  }

  drawGrass() {
    const img = getImage(SCENE.daytimeGrass)
    if (img.complete && img.naturalWidth > 0) {
      this.withCamera(() => this.ctx.drawImage(img, 0, 0, GRASS_W, GAME_H))
    } else {
      this.ctx.fillStyle = '#3b6f1d'
      this.ctx.fillRect(0, 0, GAME_W, GAME_H)
    }
  }

  drawGrid() {
    if (!this.state.showGrid) return
    this.withCamera(() => {
      const { ctx } = this
      ctx.save()
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'
      ctx.lineWidth = 1
      for (let r = 0; r <= ROWS; r++) {
        const y = AREA_Y + r * CHUNK_H
        ctx.beginPath()
        ctx.moveTo(LEFT_MARGIN, y)
        ctx.lineTo(LEFT_MARGIN + COLS * CHUNK_W, y)
        ctx.stroke()
      }
      for (let c = 0; c <= COLS; c++) {
        const x = LEFT_MARGIN + c * CHUNK_W
        ctx.beginPath()
        ctx.moveTo(x, AREA_Y)
        ctx.lineTo(x, AREA_Y + ROWS * CHUNK_H)
        ctx.stroke()
      }
      ctx.restore()
    })
  }

  drawPreview() {
    const s = this.state
    if (s.previewRow < 0 || s.previewCol < 0) return
    if (!s.previewKind && !s.shovelHover) return
    this.withCamera(() => {
      const { ctx } = this
      const x = LEFT_MARGIN + s.previewCol * CHUNK_W
      const y = AREA_Y + s.previewRow * CHUNK_H
      ctx.save()
      ctx.fillStyle = s.shovelHover
        ? 'rgba(255,80,80,0.18)'
        : 'rgba(255,255,255,0.18)'
      ctx.fillRect(x, y, CHUNK_W, CHUNK_H)
      ctx.strokeStyle = s.shovelHover ? 'rgba(255,80,80,0.7)' : 'rgba(255,255,255,0.6)'
      ctx.lineWidth = 2
      ctx.strokeRect(x + 1, y + 1, CHUNK_W - 2, CHUNK_H - 2)
      // 半透明植物图标预览
      if (s.previewKind && !s.shovelHover) {
        const spec = PLANT_SPECS[s.previewKind]
        const img = getImage(spec.idleSprite)
        if (img.complete && img.naturalWidth > 0) {
          ctx.globalAlpha = 0.5
          const w = CHUNK_W * 0.9
          const h = CHUNK_H * 0.9
          ctx.drawImage(img, x + (CHUNK_W - w) / 2, y + (CHUNK_H - h) / 2, w, h)
        }
      }
      ctx.restore()
    })
  }

  drawPlants(plants: Plant[], _now: number) {
    this.withCamera(() => {
      const { ctx } = this
      // 阴影（静态 PNG，可以在 Canvas）
      const shadow = getImage(SCENE.shadow)
      for (const p of plants) {
        if (p.dead) continue
        if (shadow.complete && shadow.naturalWidth > 0) {
          const sw = p.w * 0.9
          const sh = sw * (49 / 73)
          ctx.globalAlpha = 0.55
          ctx.drawImage(shadow, p.x + (p.w - sw) / 2, p.y + p.h - sh * 0.7, sw, sh)
          ctx.globalAlpha = 1
        }
      }
      // 血条（受击后短暂显示）
      for (const p of plants) {
        if (p.dead) continue
        if (p.hp < p.maxHp) {
          const barW = p.w * 0.8
          const barH = 4
          const bx = p.x + (p.w - barW) / 2
          const by = p.y - 6
          ctx.fillStyle = 'rgba(0,0,0,0.4)'
          ctx.fillRect(bx, by, barW, barH)
          ctx.fillStyle = '#7cff5a'
          ctx.fillRect(bx, by, barW * Math.max(0, p.hp / p.maxHp), barH)
        }
      }
      // 土豆泥（爆炸残留）单独画 PNG，土豆雷部署期的 initializing PNG 也在 Canvas
      // 这两类静态图本身不动，留在 Canvas 简单
      for (const p of plants) {
        if (p.dead) continue
        if (p.kind !== 'potatoMine') continue
        if (p.exploded) {
          const img = getImage(SCENE.mashedPotato)
          if (img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, p.x, p.y, p.w, p.h)
          }
        }
      }
    })
  }

  drawPeas(peas: Pea[]) {
    this.withCamera(() => {
      const { ctx } = this
      for (const p of peas) {
        if (p.removed) continue
        const url = p.kind === 'snow' ? SCENE.snowPea : SCENE.pea
        const img = getImage(url)
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, p.x, p.y, p.w, p.h)
        } else {
          ctx.fillStyle = p.kind === 'snow' ? '#9ccef5' : '#bce157'
          ctx.beginPath()
          ctx.arc(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    })
  }

  // ─────── 暂停 / 失败画面下用：把实体当前帧画到 Canvas，让 PauseMenu 蒙层正确覆盖 ───────
  drawZombiesStatic(zombies: Zombie[]) {
    this.withCamera(() => {
      const { ctx } = this
      const sorted = [...zombies].sort((a, b) => a.y - b.y)
      for (const z of sorted) {
        if (z.removed) continue
        if (z.state === 'dying') {
          const dz = getImage(SCENE.diedZombies[z.diedVariant])
          if (dz.complete && dz.naturalWidth > 0) {
            const w = 180, h = 136
            ctx.drawImage(dz, z.x + z.w / 2 - w / 2, z.y + z.h - h, w, h)
          }
          continue
        }
        const spec = ZOMBIE_SPECS[z.kind]
        const url = z.attacking ? spec.attackSprite : spec.walkSprites[z.variant]
        const img = getImage(url)
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, z.x, z.y, z.w, z.h)
        } else {
          ctx.fillStyle = '#9a9'
          ctx.fillRect(z.x, z.y, z.w, z.h)
        }
      }
    })
  }

  drawPlantsStatic(plants: Plant[]) {
    this.withCamera(() => {
      const { ctx } = this
      for (const p of plants) {
        if (p.dead) continue
        if (p.kind === 'potatoMine' && p.exploded) {
          const img = getImage(SCENE.mashedPotato)
          if (img.complete && img.naturalWidth > 0) ctx.drawImage(img, p.x, p.y, p.w, p.h)
          continue
        }
        const spec = PLANT_SPECS[p.kind]
        let url = spec.idleSprite
        if (p.kind === 'potatoMine' && p.ready) url = SCENE.potatoMine
        if (p.state === 'shoot' && spec.shootSprite) url = spec.shootSprite
        const img = getImage(url)
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, p.x, p.y, p.w, p.h)
        } else {
          ctx.fillStyle = '#7c3'
          ctx.fillRect(p.x, p.y, p.w, p.h)
        }
      }
    })
  }

  drawSunlightsStatic(sunlights: Sunlight[]) {
    this.withCamera(() => {
      const img = getImage(SCENE.sunlight)
      const { ctx } = this
      for (const s of sunlights) {
        if (s.phase === 'gone') continue
        const w = s.w * s.scale, h = s.h * s.scale
        const dx = s.x + (s.w - w) / 2
        const dy = s.y + (s.h - h) / 2
        if (img.complete && img.naturalWidth > 0) ctx.drawImage(img, dx, dy, w, h)
      }
    })
  }

  drawCartsStatic(carts: Cart[]) {
    this.withCamera(() => {
      const img = getImage(SCENE.cart)
      const { ctx } = this
      for (const c of carts) {
        if (c.removed) continue
        if (img.complete && img.naturalWidth > 0) ctx.drawImage(img, c.x, c.y, c.w, c.h)
      }
    })
  }
}
