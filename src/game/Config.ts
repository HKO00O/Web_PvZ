// ============================================================
// OGPvZ 全局配置 
// ============================================================

// ─────────────────────────────────────────────
// 视窗 / 草坪坐标
// ─────────────────────────────────────────────

/**
 * 游戏窗口宽度（CSS 像素）。
 * 原版固定 800×600 不可缩放（main.qml 第 10–17 行）。
 * 所有 HUD 元素都基于此宽度做绝对定位。
 */
export const GAME_W = 800

/**
 * 游戏窗口高度（CSS 像素）。原版同样固定 600。
 */
export const GAME_H = 600

/**
 * 草坪图（daytimeGrass.png）的逻辑宽度。
 * 原版表达式 `image.width = height/600 * 1400`（GameScene.qml 第 18–23 行），
 * 在 height=600 时即为 1400。整张草坪比窗口宽 600px，
 * 多出来的左侧是房子区、右侧是僵尸阵地装饰区。
 */
export const GRASS_W = 1400

/**
 * 草坪图高度。与窗口高度相同（不需要纵向滚动）。
 */
export const GRASS_H = 600

/**
 * 草坪左侧"无效区"宽度（房子区）。
 * 原版 `image.leftMargin = width * 0.157`，约 219.8px。
 * 用途：
 *   • 种植区从此处右侧开始
 *   • 推车初始位置（每行最左侧）
 *   • 失败判定线（僵尸 x+w < LEFT_MARGIN 即输）
 */
export const LEFT_MARGIN = GRASS_W * 0.157

/**
 * 草坪右侧"无效区"宽度（僵尸阵地装饰区）。
 * 原版 `image.rightMargin = width - leftMargin - 800`。
 * 用途：
 *   • 豌豆飞行的右边界（pea.endX = GRASS_W - RIGHT_MARGIN）
 *   • 僵尸初始 x 坐标（从右侧装饰区入场）
 *   • 推车终止 x 坐标
 */
export const RIGHT_MARGIN = GRASS_W - LEFT_MARGIN - GAME_W

/**
 * 种植网格起始 Y 坐标。
 * 原版 `image.areaY = height * 0.145`，约 87px。
 * 网格上方留给顶部 HUD（种子栏 + 铲子）。
 */
export const AREA_Y = GAME_H * 0.145

/**
 * 单个种植格子宽度。
 * 原版 `image.chunkSize.width = width * 0.06`，约 84px。
 * 9 列共占 9*84=756px，刚好嵌入草坪可种植区。
 */
export const CHUNK_W = GRASS_W * 0.06

/**
 * 单个种植格子高度。
 * 原版 `image.chunkSize.height = height * 0.16`，约 96px。
 * 5 行共占 5*96=480px。
 */
export const CHUNK_H = GAME_H * 0.16

/**
 * 种植网格行数。原版固定 5 行（common.js 第 6 行 zombieSets 多出第 6 个未使用）。
 */
export const ROWS = 5

/**
 * 种植网格列数。原版固定 9 列（PlantArea.qml 内层 Repeater）。
 */
export const COLS = 9

// ─────────────────────────────────────────────
// 阳光系统
// ─────────────────────────────────────────────

/**
 * 起始阳光数。原版写死 150（SeedBank.qml `Text.text='150'`），
 * 是 demo 调试用的高初值，正常关卡通常是 50。
 */
export const SUN_START = 150

/**
 * 单次收集阳光的增量。原版固定 +25（SeedBank.qml `increase()`）。
 */
export const SUN_PER_PICKUP = 25

/**
 * 阳光在地面停留多久后自动消失（毫秒）。
 * 原版 8000ms（Sunlight.qml `disappearTimer.interval`）。
 * 自然阳光从落地静止开始计时；向日葵阳光从 scale 动画结束开始计时。
 */
export const SUN_LIFETIME_MS = 8000

/**
 * 自然阳光从天而降的间隔（毫秒）。
 * 原版 6500ms（SunlightProducer.qml `interval`）。
 * 巨潮模式下原版不停产；本项目沿用此行为。
 */
export const NATURAL_SUN_INTERVAL_MS = 6500

/**
 * 自然阳光从顶部下落到目标 Y 的动画时长（毫秒）。
 * 原版 5000ms（Sunlight.qml `fallAnimation.duration`）。
 * 注意：向日葵产光不走下落动画，从产出点直接出现。
 */
export const SUN_FALL_MS = 5000

/**
 * 阳光被点击后飞向种子栏的动画时长（毫秒）。
 * 原版 500ms 配合渐隐（Sunlight.qml `collectAnimation`）。
 */
export const SUN_COLLECT_MS = 500

// ─────────────────────────────────────────────
// 植物公共参数
// ─────────────────────────────────────────────

/**
 * 向日葵产光周期（毫秒）。
 * 原版 15000ms（Sunflower.qml `produceTimer.interval`）。
 * 触发后会播一段 1s 黄色矩形渐显动画再发出阳光。
 */
export const SUNFLOWER_PRODUCE_MS = 15000

/**
 * 土豆雷部署完成时长（毫秒）。
 * 原版 15000ms（PotatoMine.qml `readyTimer.interval`）。
 * 期间显示 initializingPotatoMine.png（半埋土）；
 * 时间到后切 risingPotatoMine.gif 升起，再切 potatoMine.gif 待爆。
 * 部署期间被啃只有 5HP，需要前置坚果掩护。
 */
export const POTATO_MINE_READY_MS = 15000

/**
 * 植物受击闪烁时长（毫秒）。
 * 原版 250ms 内 opacity 1→0.5→1（Plant.qml `twinkle()`）。
 */
export const PLANT_TWINKLE_MS = 250

// ─────────────────────────────────────────────
// 弹道（豌豆 / 寒冰豌豆）
// ─────────────────────────────────────────────

/**
 * 豌豆水平移动速度（像素/毫秒）。
 * 原版 0.3（Pea.qml `duration: (endX - x) / 0.3`）。
 * 折算 ≈ 300 px/s，从射手到右边界约 3 秒可达。
 */
export const PEA_SPEED = 0.3

/**
 * 豌豆每次命中的伤害值。
 * 原版固定 1（Pea.qml `attackValue: 1`）。
 * 所以普通僵尸 10HP 需要 10 发，铁桶 30HP 需要 30 发。
 */
export const PEA_ATTACK = 1

/** 普通豌豆贴图渲染宽度（像素）。原版 pea.png 为 25×25。 */
export const PEA_W = 25
/** 普通豌豆贴图渲染高度（像素）。 */
export const PEA_H = 25

/**
 * 寒冰豌豆贴图渲染宽度（像素）。原版 snowPea.png 为 28×28。
 * 比普通豌豆略大，便于视觉区分。
 */
export const SNOWPEA_W = 28
/** 寒冰豌豆贴图渲染高度（像素）。 */
export const SNOWPEA_H = 28

// ─────────────────────────────────────────────
// 僵尸公共参数
// ─────────────────────────────────────────────

/**
 * 僵尸基础移动速度（像素/毫秒，向左）。
 * 原版 0.01（Zombie.qml `speed: 0.01`），即 10 px/s，
 * 从草坪右端走到房子约需 80~100 秒。
 * 实时速度 = ZOMBIE_BASE_SPEED * speedMul（被冰豌豆减速时 speedMul=0.5）。
 */
export const ZOMBIE_BASE_SPEED = 0.01

/**
 * 僵尸啃咬植物的攻击节拍（毫秒）。
 * 原版 600ms（Zombie.qml `attackTimer.interval=600`）。
 * 受减速影响时此值翻倍至 1200ms。
 */
export const ZOMBIE_ATTACK_INTERVAL_MS = 600

/**
 * 僵尸被寒冰减速持续时长（毫秒）。
 * 原版 10000ms（Zombie.qml `frozenTimer.interval=10000`）。
 * 期间速度 ÷2、攻速 ÷2；动画 speed ÷2；连续命中只刷新计时器、不叠加减速。
 */
export const ZOMBIE_FREEZE_DURATION_MS = 10000

// ─────────────────────────────────────────────
// 出怪与波次（原版 ZombieProducer + 本项目 WaveSystem 共用）
// ─────────────────────────────────────────────

/**
 * 普通波出怪间隔（毫秒）。
 * 原版 4000ms（ZombieProducer.qml `interval=4000`）。
 * 单波内每只僵尸之间等这么久。
 */
export const SPAWN_BASE_INTERVAL_MS = 4000

/**
 * 巨潮（hugeWave）期间的出怪间隔（毫秒）。
 * 原版 1000ms（ZombieProducer.qml hugeWave 分支）。
 * 配合数量 ×2，等价于"20 秒内涌出大批僵尸"的视觉效果。
 */
export const HUGE_WAVE_SPAWN_MS = 1000

/**
 * 巨潮持续时长（毫秒）。
 * 原版 20000ms 内强制旗帜领头（ZombieProducer.qml hugeWave 分支）。
 * 本项目 WaveSystem 用来标记巨潮波的整体时长上限。
 */
export const HUGE_WAVE_DURATION_MS = 8000

/**
 * 当前波清空到下一波开始的倒计时（毫秒）。
 * 原版无此概念（无波次结构，连续出怪），本项目新增的"喘息时间"，
 * 显示在 HUD 的 wave-cd 文案。
 */
export const NEXT_WAVE_COUNTDOWN_MS = 2000

// ─────────────────────────────────────────────
// 推车（小推车 / 草坪割草机）
// ─────────────────────────────────────────────

/**
 * 推车被触发后横扫整行的动画时长（毫秒）。
 * 原版 3000ms（Cart.qml `march()` XAnimator）。
 * 期间 xChanged 持续做命中，碰到的同行僵尸立即 die。
 */
export const CART_TRAVEL_MS = 3000

// ─────────────────────────────────────────────
// 启动序列
// ─────────────────────────────────────────────

/**
 * Ready / Set / Plant 三张图每张的展示时长（毫秒）。
 * 原版 700ms（ReadySetPlant.qml 每帧 duration）。
 * 总启动序列 = 700*3 = 2.1s。
 */
export const READY_FRAME_MS = 700

// ─────────────────────────────────────────────
// 失败画面
// ─────────────────────────────────────────────

/**
 * zombieWon 缩放出现的动画时长（毫秒）。
 * 原版无固定常量，缩放搭配 scream 音效呈现，本项目设 600ms 配合 LoseScreen.vue。
 */
export const LOSE_SCALE_MS = 600

// ─────────────────────────────────────────────
// 植物参数表
// ─────────────────────────────────────────────

/**
 * 6 种植物的标识字符串。与种子卡、Plant 实体的 kind 字段一致。
 * 顺序与种子栏从左到右展示顺序无关（展示顺序见 SEED_ORDER）。
 */
export type PlantKind =
  | 'sunflower'         // 向日葵
  | 'peaShooter'        // 豌豆射手
  | 'snowPeaShooter'    // 寒冰射手
  | 'repeater'          // 双发射手
  | 'wallNut'           // 坚果墙
  | 'potatoMine'        // 土豆雷

export interface PlantSpec {
  kind: PlantKind
  /** 生命值（被啃咬扣血至 0 即死）。WallNut 65 是其他植物的 13 倍。 */
  hp: number
  /** 种植消耗的阳光数。 */
  cost: number
  /** 种子卡冷却时长（毫秒），种下后此卡变灰直至冷却完成。 */
  cooldownMs: number
  /** 静态/动画图（idle 状态显示）。 */
  idleSprite: string
  /** 攻击动画（仅射手类有；攻击时切换到此图）。 */
  shootSprite?: string
  /** 种子卡上的图标（约 100×140 的 PNG）。 */
  seedIcon: string
  /** 中文名（用于种子卡 tooltip 等）。 */
  name: string
}

/** 资源根路径（public/res 软链到 PvZ/plantsVsZombies/res）。 */
const RES = '/res'
/** 植物素材子目录。 */
const P = `${RES}/plants`

/**
 * 6 种植物的完整规格。修改 hp/cost/cooldown 即可调整难度，无需改其他文件。
 *
 * | 植物          | HP | 阳光 | 冷却(s) | 行为要点                            |
 * |---------------|----|------|---------|-------------------------------------|
 * | sunflower     |  5 |  50  |   7.5   | 每 15s 产 1 颗阳光                  |
 * | peaShooter    |  5 | 100  |   7.5   | 同行有僵尸时持续发射豌豆            |
 * | snowPeaShooter|  5 | 175  |   7.5   | 命中附带 10s 减速                    |
 * | repeater      |  5 | 200  |   7.5   | 每次发射 2 颗豌豆                    |
 * | wallNut       | 65 |  50  |  30     | 仅承伤；高 HP 用作肉盾               |
 * | potatoMine    |  5 |  25  |  30     | 部署 15s 后待爆，触发清场同行僵尸     |
 */
export const PLANT_SPECS: Record<PlantKind, PlantSpec> = {
  sunflower: {
    kind: 'sunflower', hp: 5, cost: 50, cooldownMs: 7500,
    idleSprite: `${P}/sunflower.gif`, seedIcon: `${P}/sunflowerSeed.png`, name: '向日葵',
  },
  peaShooter: {
    kind: 'peaShooter', hp: 5, cost: 100, cooldownMs: 7500,
    idleSprite: `${P}/peaShooter.gif`, shootSprite: `${P}/shootingPeaShooter.gif`,
    seedIcon: `${P}/peaShooterSeed.png`, name: '豌豆射手',
  },
  snowPeaShooter: {
    kind: 'snowPeaShooter', hp: 5, cost: 175, cooldownMs: 7500,
    idleSprite: `${P}/snowPeaShooter.gif`, shootSprite: `${P}/shootingSnowPeaShooter.gif`,
    seedIcon: `${P}/snowPeaShooterSeed.png`, name: '寒冰射手',
  },
  repeater: {
    kind: 'repeater', hp: 5, cost: 200, cooldownMs: 7500,
    idleSprite: `${P}/repeater.gif`, shootSprite: `${P}/shootingRepeater.gif`,
    seedIcon: `${P}/repeaterSeed.png`, name: '双发射手',
  },
  wallNut: {
    kind: 'wallNut', hp: 65, cost: 50, cooldownMs: 30000,
    idleSprite: `${P}/wallNut.gif`, seedIcon: `${P}/wallNutSeed.png`, name: '坚果墙',
  },
  potatoMine: {
    kind: 'potatoMine', hp: 5, cost: 25, cooldownMs: 30000,
    // 注意：这是部署中（半埋）的静态图。准备就绪后在 Renderer 里切到 SCENE.potatoMine
    idleSprite: `${P}/initializingPotatoMine.png`, seedIcon: `${P}/potatoMineSeed.png`,
    name: '土豆雷',
  },
}

/**
 * 种子栏从左到右的展示顺序。
 * 与原版一致：日光产出 → 攻击 → 防御 → 控制 → 重攻击 → 一次性。
 */
export const SEED_ORDER: PlantKind[] = [
  'sunflower', 'peaShooter', 'wallNut', 'snowPeaShooter', 'repeater', 'potatoMine',
]

// ─────────────────────────────────────────────
// 僵尸参数表
// ─────────────────────────────────────────────

/**
 * 4 种僵尸标识。FlagZombie 仅在巨潮领头出现。
 */
export type ZombieKind =
  | 'basic'   // 普通僵尸
  | 'cone'    // 路障僵尸
  | 'bucket'  // 铁桶僵尸
  | 'flag'    // 旗帜僵尸（巨潮领头）

export interface ZombieSpec {
  kind: ZombieKind
  /** 基础生命值。波次 HP 倍率会以此为基数：actualHp = floor(hp * hpMul)。 */
  hp: number
  /** 啃咬植物的伤害值（每 600ms 一次）。 */
  attack: number
  /** 行走动画 0/1（每只僵尸出生时 50% 概率随机选一个，避免视觉同步）。 */
  walkSprites: [string, string]
  /** 啃咬植物时的攻击动画。 */
  attackSprite: string
  /** 主菜单/草坪开场右侧装饰用的站立图（实际游戏内不参与战斗）。 */
  standSprites: [string, string]
  /** 原始纹理宽度（像素），用于计算渲染时的宽高比。 */
  texW: number
  /** 原始纹理高度（像素）。w 由 h * texW/texH 推导，保持原图比例。 */
  texH: number
}

/** 僵尸素材子目录。 */
const Z = `${RES}/zombies`

/**
 * 4 种僵尸的完整规格。
 *
 * | 僵尸    | HP | 攻击 | 备注                                   |
 * |---------|----|------|----------------------------------------|
 * | basic   | 10 |  1   | 普通僵尸，纹理 94×130                   |
 * | cone    | 20 |  1   | 路障僵尸，纹理 94×148（多顶路障故偏高） |
 * | bucket  | 30 |  1   | 铁桶僵尸，纹理 96×142；命中音 shieldHit |
 * | flag    | 10 |  1   | 旗帜僵尸，纹理 116×150；仅装饰巨潮       |
 *
 * 注：原版路障/铁桶被打掉装备后视觉**不会**变成 basic（仍用原 GIF），
 * 仅 HP 体现差异。本项目沿用此行为。
 */
export const ZOMBIE_SPECS: Record<ZombieKind, ZombieSpec> = {
  basic: {
    kind: 'basic', hp: 10, attack: 1,
    walkSprites: [`${Z}/walkingBasicZombie0.gif`, `${Z}/walkingBasicZombie1.gif`],
    attackSprite: `${Z}/attackingBasicZombie.gif`,
    standSprites: [`${Z}/standingBasicZombie0.gif`, `${Z}/standingBasicZombie1.gif`],
    texW: 94, texH: 130,
  },
  cone: {
    kind: 'cone', hp: 20, attack: 1,
    walkSprites: [`${Z}/walkingConeHeadZombie0.gif`, `${Z}/walkingConeHeadZombie1.gif`],
    attackSprite: `${Z}/attackingConeHeadZombie.gif`,
    standSprites: [`${Z}/standingConeHeadZombie0.gif`, `${Z}/standingConeHeadZombie1.gif`],
    texW: 94, texH: 148,
  },
  bucket: {
    kind: 'bucket', hp: 30, attack: 1,
    walkSprites: [`${Z}/walkingBucketHeadZombie0.gif`, `${Z}/walkingBucketHeadZombie1.gif`],
    attackSprite: `${Z}/attackingBucketHeadZombie.gif`,
    standSprites: [`${Z}/standingBucketHeadZombie0.gif`, `${Z}/standingBucketHeadZombie1.gif`],
    texW: 96, texH: 142,
  },
  flag: {
    kind: 'flag', hp: 10, attack: 1,
    walkSprites: [`${Z}/walkingFlagZombie0.gif`, `${Z}/walkingFlagZombie1.gif`],
    attackSprite: `${Z}/attackingFlagZombie.gif`,
    // FlagZombie 没有 standing 资源，复用基本僵尸（仅装饰用，不会真用到）
    standSprites: [`${Z}/standingBasicZombie0.gif`, `${Z}/standingBasicZombie1.gif`],
    texW: 116, texH: 150,
  },
}

// ─────────────────────────────────────────────
// 资源路径常量（场景图 / UI）
// ─────────────────────────────────────────────

/**
 * 场景与 UI 元素的素材路径集。统一在此暴露，避免散落字符串。
 * 详见 PvZ/plantsVsZombies/DEVELOPMENT_GUIDE.md 第 4.3 节。
 */
export const SCENE = {
  /** 启动闪屏（800×600，2s 淡入 + 2s 淡出）。 */
  popCapLogo: `${RES}/scenes/popCapLogo.png`,
  /** 标题加载页背景（800×600）。 */
  titleScreen: `${RES}/scenes/titleScreen.png`,
  /** 加载进度条（实际是静态图，点击即视为加载完成 → 进入战斗）。 */
  loadBar: `${RES}/scenes/loadBar.png`,
  /** 战斗草坪背景（1400×600，包含房子区 + 僵尸阵地装饰区）。 */
  daytimeGrass: `${RES}/scenes/daytimeGrass.png`,
  /** 顶部种子栏底图（446×87）。 */
  seedBank: `${RES}/scenes/seedBank.png`,
  /** 铲子栏底图（70×72）。 */
  shovelBank: `${RES}/scenes/shovelBank.png`,
  /** 铲子图标（59×63）。 */
  shovel: `${RES}/scenes/shovel.png`,
  /** 通用阴影（73×49）。植物/僵尸脚下都用它。 */
  shadow: `${RES}/scenes/shadow.png`,
  /** 阳光本体（66×66 GIF，本身带闪光动画）。 */
  sunlight: `${RES}/scenes/sunlight.gif`,
  /** 推车（85×70 GIF）。 */
  cart: `${RES}/scenes/cart.gif`,
  /** 启动序列三连图（每张 210×99）。 */
  startReady: `${RES}/scenes/startReady.png`,
  startSet: `${RES}/scenes/startSet.png`,
  startPlant: `${RES}/scenes/startPlant.png`,
  /** 巨潮提示横幅（471×58）。配合 hugeWave.wav + siren.wav。 */
  hugeWave: `${RES}/scenes/hugeWave.png`,
  /** 失败画面 banner（513×380，缩放出现）。 */
  zombieWon: `${RES}/scenes/zombieWon.png`,
  /** 通用按钮底图（291×109，菜单/主菜单复用）。 */
  button: `${RES}/scenes/button.png`,
  /** 暂停弹窗背景（402×476）。 */
  optionsMenuBackground: `${RES}/scenes/optionsMenuBackground.png`,
  /** 暂停弹窗按钮底图（341×79）。 */
  optionsMenuButton: `${RES}/scenes/optionsMenuButton.png`,
  /**
   * 死亡僵尸三种动画（各 180×136 GIF）。
   * 僵尸死亡时随机选一个，最后一帧 destroy。
   */
  diedZombies: [
    `${RES}/zombies/diedZombie0.gif`,
    `${RES}/zombies/diedZombie1.gif`,
    `${RES}/zombies/diedZombie2.gif`,
  ],
  /** 普通豌豆贴图。 */
  pea: `${RES}/plants/pea.png`,
  /** 寒冰豌豆贴图（淡蓝色）。 */
  snowPea: `${RES}/plants/snowPea.png`,
  /** 土豆泥（爆炸残留 1s 后消失）。 */
  mashedPotato: `${RES}/plants/mashedPotato.png`,
  /** 土豆雷从地里升起的动画（部署 15s 末尾播放）。 */
  risingPotatoMine: `${RES}/plants/risingPotatoMine.gif`,
  /** 土豆雷待爆形态。 */
  potatoMine: `${RES}/plants/potatoMine.gif`,
}
