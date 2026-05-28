// 资源预加载：图片 + 音频（HTMLAudio canplaythrough）
import { PLANT_SPECS, SCENE, ZOMBIE_SPECS } from '../game/Config'
import { preloadImages } from '../game/render/SpriteCache'

const RES = '/res'

export function collectImageUrls(): string[] {
  const urls: string[] = []
  // 场景
  for (const v of Object.values(SCENE)) {
    if (Array.isArray(v)) urls.push(...v)
    else urls.push(v as string)
  }
  // 植物
  for (const p of Object.values(PLANT_SPECS)) {
    urls.push(p.idleSprite, p.seedIcon)
    if (p.shootSprite) urls.push(p.shootSprite)
  }
  // 植物额外的 PNG 静帧（暂停时使用）
  urls.push(
    `${RES}/plants/sunflower.png`,
    `${RES}/plants/peaShooter.png`,
    `${RES}/plants/snowPeaShooter.png`,
    `${RES}/plants/repeater.png`,
    `${RES}/plants/wallNut.png`,
    `${RES}/plants/potatoMine.png`,
  )
  // 僵尸
  for (const z of Object.values(ZOMBIE_SPECS)) {
    urls.push(...z.walkSprites, z.attackSprite, ...z.standSprites)
  }
  return Array.from(new Set(urls))
}

export function collectAudioUrls(): string[] {
  const sfx = [
    'awooga', 'bleep', 'buzzer', 'evilLaugh', 'frozen', 'gulp',
    'hugeWave', 'lawnMower', 'loseSound', 'pause', 'points',
    'potatoMine', 'readySetPlant', 'scream', 'seedLift', 'shovel', 'siren',
    'chomp0', 'chomp1', 'chomp2',
    'splat0', 'splat1', 'splat2',
    'shieldHit0', 'shieldHit1',
    'plant0', 'plant1',
    'groan0', 'groan1', 'groan2', 'groan3', 'groan4', 'groan5',
  ]
  const wavs = sfx.map(n => `${RES}/sounds/${n}.wav`)
  const musics = ['crazyDave', 'chooseYourSeeds', 'grassWalk'].map(
    n => `${RES}/music/${n}.flac`,
  )
  return [...wavs, ...musics]
}

export function preloadAudio(urls: string[]): Promise<void> {
  return new Promise(resolve => {
    let pending = urls.length
    if (pending === 0) return resolve()
    const done = () => {
      if (--pending === 0) resolve()
    }
    for (const url of urls) {
      const a = new Audio()
      a.preload = 'auto'
      a.src = url
      a.addEventListener('canplaythrough', done, { once: true })
      a.addEventListener('error', done, { once: true })
      // 兜底：超时也算完成（FLAC 在 Safari 可能 canplaythrough 不触发）
      setTimeout(done, 4000)
    }
  })
}

export interface PreloadProgress {
  total: number
  loaded: number
}

export function preloadAll(onProgress?: (p: PreloadProgress) => void): Promise<void> {
  const imgs = collectImageUrls()
  const auds = collectAudioUrls()
  const total = imgs.length + auds.length
  let loaded = 0
  const tick = () => {
    loaded++
    onProgress?.({ total, loaded })
  }
  // 并行启动，单独跟踪进度
  const imgP = new Promise<void>(resolve => {
    let n = imgs.length
    if (n === 0) return resolve()
    const done = () => { tick(); if (--n === 0) resolve() }
    for (const u of imgs) {
      const img = new Image()
      img.src = u
      if (img.complete && img.naturalWidth > 0) done()
      else {
        img.addEventListener('load', done, { once: true })
        img.addEventListener('error', done, { once: true })
      }
    }
  })
  const audP = new Promise<void>(resolve => {
    let n = auds.length
    if (n === 0) return resolve()
    const done = () => { tick(); if (--n === 0) resolve() }
    for (const u of auds) {
      const a = new Audio()
      a.preload = 'auto'
      a.src = u
      a.addEventListener('canplaythrough', done, { once: true })
      a.addEventListener('error', done, { once: true })
      setTimeout(done, 4000)
    }
  })
  // 同时把图片塞进 SpriteCache
  preloadImages(imgs)
  return Promise.all([imgP, audP]).then(() => undefined)
}
