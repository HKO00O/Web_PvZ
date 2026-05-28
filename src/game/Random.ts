export function randInt(min: number, maxInclusive: number): number {
  return Math.floor(Math.random() * (maxInclusive - min + 1)) + min
}

export function randPick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

// 根据权重表挑一个 key
export function weightedPick<K extends string>(weights: Record<K, number>): K {
  let total = 0
  for (const k in weights) total += weights[k]
  let r = Math.random() * total
  for (const k in weights) {
    r -= weights[k]
    if (r <= 0) return k
  }
  return Object.keys(weights)[0] as K
}

// 唯一 ID 生成
let _id = 0
export function nextId(): number {
  return ++_id
}
