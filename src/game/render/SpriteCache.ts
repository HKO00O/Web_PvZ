// 图片缓存：按 URL 共享 HTMLImageElement，避免重复请求。
// Canvas 的静态图（草坪、阳光 sprite、豌豆等）从这里取已加载的 Image 实例。

const _cache = new Map<string, HTMLImageElement>()

export function getImage(url: string): HTMLImageElement {
  let img = _cache.get(url)
  if (!img) {
    img = new Image()
    img.src = url
    _cache.set(url, img)
  }
  return img
}

export function preloadImages(urls: string[]): Promise<void> {
  return new Promise(resolve => {
    let pending = urls.length
    if (pending === 0) return resolve()
    const done = () => {
      if (--pending === 0) resolve()
    }
    for (const url of urls) {
      const img = getImage(url)
      if (img.complete && img.naturalWidth > 0) {
        done()
      } else {
        img.addEventListener('load', done, { once: true })
        img.addEventListener('error', done, { once: true })
      }
    }
  })
}
