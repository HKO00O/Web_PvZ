import { pickGroupSrc, SFX_GROUPS, type SfxGroupName } from './SfxGroups'

const RES = '/res'
const POOL_SIZE = 3

type BgmKey = 'crazyDave' | 'chooseYourSeeds' | 'grassWalk'

const BGM_URLS: Record<BgmKey, string> = {
  crazyDave: `${RES}/music/crazyDave.flac`,
  chooseYourSeeds: `${RES}/music/chooseYourSeeds.flac`,
  grassWalk: `${RES}/music/grassWalk.flac`,
}

class AudioManagerImpl {
  private pool = new Map<string, HTMLAudioElement[]>()
  private cursor = new Map<string, number>()
  private bgm: HTMLAudioElement | null = null
  private bgmKey: BgmKey | null = null
  muted = false
  volumeSfx = 0.7
  volumeBgm = 0.45

  // 取一个可用的克隆（轮询，支持重叠）
  private take(url: string): HTMLAudioElement {
    let arr = this.pool.get(url)
    if (!arr) {
      arr = []
      for (let i = 0; i < POOL_SIZE; i++) {
        const a = new Audio(url)
        a.preload = 'auto'
        arr.push(a)
      }
      this.pool.set(url, arr)
      this.cursor.set(url, 0)
    }
    const idx = (this.cursor.get(url) || 0) % arr.length
    this.cursor.set(url, idx + 1)
    const a = arr[idx]
    try { a.currentTime = 0 } catch {}
    return a
  }

  play(name: string) {
    if (this.muted) return
    const url = `${RES}/sounds/${name}.wav`
    const a = this.take(url)
    a.volume = this.volumeSfx
    a.play().catch(() => {})
  }

  playUrl(url: string) {
    if (this.muted) return
    const a = this.take(url)
    a.volume = this.volumeSfx
    a.play().catch(() => {})
  }

  playGroup(g: SfxGroupName) {
    if (this.muted) return
    const url = pickGroupSrc(g)
    this.playUrl(url)
  }

  // 在用户手势中调用以解锁 autoplay
  startBgm(key: BgmKey) {
    if (this.bgmKey === key && this.bgm && !this.bgm.paused) return
    this.stopBgm()
    const a = new Audio(BGM_URLS[key])
    a.loop = true
    a.volume = this.muted ? 0 : this.volumeBgm
    this.bgm = a
    this.bgmKey = key
    a.play().catch(() => {})
  }

  pauseBgm() { this.bgm?.pause() }
  resumeBgm() {
    if (!this.muted) this.bgm?.play().catch(() => {})
  }
  stopBgm() {
    if (this.bgm) {
      this.bgm.pause()
      this.bgm = null
    }
    this.bgmKey = null
  }

  setMuted(v: boolean) {
    this.muted = v
    if (this.bgm) this.bgm.volume = v ? 0 : this.volumeBgm
  }

  // 提前预热 SFX 池（避免首发延迟）
  warmup() {
    for (const g of Object.values(SFX_GROUPS)) {
      for (const url of g) this.take(url)
    }
    const single = [
      'awooga','bleep','buzzer','evilLaugh','frozen','gulp','hugeWave',
      'lawnMower','loseSound','pause','points','potatoMine','readySetPlant',
      'scream','seedLift','shovel','siren',
    ]
    for (const n of single) this.take(`${RES}/sounds/${n}.wav`)
  }
}

export const audio = new AudioManagerImpl()
