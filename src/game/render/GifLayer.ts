// GifLayer：在 Canvas 上方维护一个 DOM 层，用 <img> 元素播放 GIF 动画。
// Canvas 只能拿到 GIF 首帧静帧；要让向日葵摇头、僵尸走动、阳光闪烁、推车滚动正确播放，
// 必须用 DOM <img>。每帧 reconcile：复用已有元素、按 entity.id 索引。
import {
  PLANT_SPECS, SCENE, ZOMBIE_SPECS, type PlantKind,
} from '../Config'
import type { Plant } from '../entities/Plant'
import type { Zombie } from '../entities/Zombie'
import type { Sunlight } from '../entities/Sunlight'
import type { Cart } from '../entities/Cart'
import type { RenderState } from './Renderer'

export interface GifLayerWorld {
  plants: Plant[]
  zombies: Zombie[]
  sunlights: Sunlight[]
  carts: Cart[]
}

interface NodeRecord {
  el: HTMLImageElement
  src: string  // 当前 src，避免每帧赋值导致 GIF 从头播
}

export class GifLayer {
  private root: HTMLDivElement
  private plantNodes = new Map<number, NodeRecord>()
  private zombieNodes = new Map<number, NodeRecord>()
  private deathNodes = new Map<number, NodeRecord>()
  private sunlightNodes = new Map<number, NodeRecord>()
  private cartNodes = new Map<number, NodeRecord>()

  constructor(host: HTMLElement) {
    this.root = document.createElement('div')
    Object.assign(this.root.style, {
      position: 'absolute',
      left: '0', top: '0',
      width: '100%', height: '100%',
      pointerEvents: 'none',
      overflow: 'hidden',
      // 形成 stacking context，让子 <img> 的 z-index 不会穿透到 PauseMenu / HUD 之上
      zIndex: '5',
    } as Partial<CSSStyleDeclaration>)
    host.appendChild(this.root)
  }

  destroy() {
    this.root.remove()
    this.plantNodes.clear()
    this.zombieNodes.clear()
    this.deathNodes.clear()
    this.sunlightNodes.clear()
    this.cartNodes.clear()
  }

  setVisible(visible: boolean) {
    this.root.style.display = visible ? 'block' : 'none'
  }

  // 每帧：根据世界状态 reconcile DOM，offsetX/shake 给定相机位移
  update(world: GifLayerWorld, state: RenderState, now: number) {
    const cam = state.offsetX + state.shakeX
    const camY = state.shakeY

    this.reconcilePlants(world.plants, cam, camY, now)
    this.reconcileZombies(world.zombies, cam, camY, now)
    this.reconcileSunlights(world.sunlights, cam, camY)
    this.reconcileCarts(world.carts, cam, camY)
  }

  // ─────────── plants ───────────
  private reconcilePlants(plants: Plant[], cam: number, camY: number, now: number) {
    const seen = new Set<number>()
    for (const p of plants) {
      if (p.dead) continue
      // potatoMine 在 exploded / initializing 阶段都画的是 PNG，由 Canvas 处理；
      // 仅 ready 后的 potatoMine.gif 走这里
      if (p.kind === 'potatoMine' && (p.exploded || !p.ready)) continue
      seen.add(p.id)
      const src = pickPlantSprite(p)
      const rec = ensure(this.plantNodes, this.root, p.id, src)
      const el = rec.el
      el.style.transform = `translate(${p.x + cam}px, ${p.y + camY}px)`
      el.style.width = `${p.w}px`
      el.style.height = `${p.h}px`
      el.style.zIndex = `${Math.round(p.y)}`
      // 受击闪烁
      el.style.opacity = now < p.twinkleUntil ? '0.55' : '1'
    }
    cleanup(this.plantNodes, seen)
  }

  // ─────────── zombies + 死亡帧 ───────────
  private reconcileZombies(zombies: Zombie[], cam: number, camY: number, now: number) {
    const seenZ = new Set<number>()
    const seenD = new Set<number>()
    for (const z of zombies) {
      if (z.removed) continue
      if (z.state === 'dying') {
        seenD.add(z.id)
        const src = SCENE.diedZombies[z.diedVariant]
        const rec = ensure(this.deathNodes, this.root, z.id, src)
        const el = rec.el
        const w = 180, h = 136
        const dx = z.x + z.w / 2 - w / 2 + cam
        const dy = z.y + z.h - h + camY
        el.style.transform = `translate(${dx}px, ${dy}px)`
        el.style.width = `${w}px`
        el.style.height = `${h}px`
        el.style.zIndex = `${Math.round(z.y) + 5}`
        // 同时把行走 GIF 隐掉
        const walking = this.zombieNodes.get(z.id)
        if (walking) walking.el.style.display = 'none'
        continue
      }
      seenZ.add(z.id)
      const src = pickZombieSprite(z)
      const rec = ensure(this.zombieNodes, this.root, z.id, src)
      const el = rec.el
      el.style.display = 'block'
      el.style.transform = `translate(${z.x + cam}px, ${z.y + camY}px)`
      el.style.width = `${z.w}px`
      el.style.height = `${z.h}px`
      el.style.zIndex = `${Math.round(z.y)}`
      // 受击 / 减速
      const twinkle = now < z.twinkleUntil
      const frozen = z.frozenUntil > now
      el.style.opacity = twinkle ? '0.55' : '1'
      el.style.filter = frozen
        ? 'hue-rotate(180deg) brightness(0.9) saturate(1.4)'
        : ''
    }
    cleanup(this.zombieNodes, seenZ)
    cleanup(this.deathNodes, seenD)
  }

  // ─────────── sunlights ───────────
  private reconcileSunlights(sunlights: Sunlight[], cam: number, camY: number) {
    const seen = new Set<number>()
    for (const s of sunlights) {
      if (s.phase === 'gone') continue
      seen.add(s.id)
      const rec = ensure(this.sunlightNodes, this.root, s.id, SCENE.sunlight)
      const el = rec.el
      const w = s.w * s.scale
      const h = s.h * s.scale
      const dx = s.x + (s.w - w) / 2 + cam
      const dy = s.y + (s.h - h) / 2 + camY
      el.style.transform = `translate(${dx}px, ${dy}px)`
      el.style.width = `${w}px`
      el.style.height = `${h}px`
      el.style.zIndex = '900'
      el.style.pointerEvents = 'none' // 点击交给 Canvas 处理
    }
    cleanup(this.sunlightNodes, seen)
  }

  // ─────────── carts ───────────
  private reconcileCarts(carts: Cart[], cam: number, camY: number) {
    const seen = new Set<number>()
    for (const c of carts) {
      if (c.removed) continue
      seen.add(c.id)
      const rec = ensure(this.cartNodes, this.root, c.id, SCENE.cart)
      const el = rec.el
      el.style.transform = `translate(${c.x + cam}px, ${c.y + camY}px)`
      el.style.width = `${c.w}px`
      el.style.height = `${c.h}px`
      el.style.zIndex = `${Math.round(c.y) + 1}`
    }
    cleanup(this.cartNodes, seen)
  }
}

// ─────────── 工具 ───────────

function ensure(
  map: Map<number, NodeRecord>,
  root: HTMLElement,
  id: number,
  src: string,
): NodeRecord {
  let rec = map.get(id)
  if (!rec) {
    const el = document.createElement('img')
    el.draggable = false
    Object.assign(el.style, {
      position: 'absolute',
      left: '0', top: '0',
      transformOrigin: '0 0',
      pointerEvents: 'none',
      userSelect: 'none',
    } as Partial<CSSStyleDeclaration>)
    el.src = src
    root.appendChild(el)
    rec = { el, src }
    map.set(id, rec)
    return rec
  }
  if (rec.src !== src) {
    rec.el.src = src
    rec.src = src
  }
  return rec
}

function cleanup(map: Map<number, NodeRecord>, seen: Set<number>) {
  for (const [id, rec] of map) {
    if (!seen.has(id)) {
      rec.el.remove()
      map.delete(id)
    }
  }
}

function pickPlantSprite(p: Plant): string {
  const spec = PLANT_SPECS[p.kind]
  if (p.kind === 'potatoMine') {
    if (p.ready) return SCENE.potatoMine
  }
  if (p.state === 'shoot' && spec.shootSprite) return spec.shootSprite
  return spec.idleSprite
}

function pickZombieSprite(z: Zombie): string {
  const spec = ZOMBIE_SPECS[z.kind]
  if (z.attacking) return spec.attackSprite
  return spec.walkSprites[z.variant]
}

// 仅为 TS 不抱怨 PlantKind 引用
export type _PlantKindRef = PlantKind
