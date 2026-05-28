// 多变体随机播放配置
import { randPick } from '../Random'

const RES = '/res/sounds'

export const SFX_GROUPS = {
  chomp: [`${RES}/chomp0.wav`, `${RES}/chomp1.wav`, `${RES}/chomp2.wav`],
  splat: [`${RES}/splat0.wav`, `${RES}/splat1.wav`, `${RES}/splat2.wav`],
  shieldHit: [`${RES}/shieldHit0.wav`, `${RES}/shieldHit1.wav`],
  groan: [
    `${RES}/groan0.wav`, `${RES}/groan1.wav`, `${RES}/groan2.wav`,
    `${RES}/groan3.wav`, `${RES}/groan4.wav`, `${RES}/groan5.wav`,
  ],
  plant: [`${RES}/plant0.wav`, `${RES}/plant1.wav`],
} as const

export type SfxGroupName = keyof typeof SFX_GROUPS

export function pickGroupSrc(name: SfxGroupName): string {
  return randPick(SFX_GROUPS[name])
}
