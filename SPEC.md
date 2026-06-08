# 植物大战僵尸（Qt/QML 版）开发说明文档

本文档归纳了 [PvZ/plantsVsZombies](.) 项目的资源结构、核心代码逻辑与关键参数，供二次开发与移植参考。

## 1. 项目概览

- **技术栈**：Qt 6.8+ Quick / QML / QtMultimedia / C++ 入口
- **构建**：CMake ≥ 3.30 + Ninja，详见 [CMakeLists.txt](CMakeLists.txt) 与 [README.md](README.md)
- **入口**：[src/main.cpp](src/main.cpp) 加载 [src/main.qml](src/main.qml)；C++ 仅做窗口初始化，全部游戏逻辑在 QML/JS 中实现
- **窗口尺寸**：固定 800 × 600（不可缩放，见 [src/main.qml](src/main.qml) 第 10–17 行）
- **场景流转**：`LoadScreen → MainMenu → GameScene`，由 `Loader.sourceComponent` 切换（[src/main.qml](src/main.qml) 第 19–57 行）
- **背景音乐**：`MediaPlayer` 单例循环播放，主菜单 `crazyDave.flac` / 选种 `chooseYourSeeds.flac` / 战斗 `grassWalk.flac`

## 2. 目录结构

```
plantsVsZombies/
├── CMakeLists.txt
├── README.md
├── res/                      // 全部资源（图片/音效/音乐）
│   ├── plants/               // 植物图（PNG 静态 + GIF 动画 + 种子卡）
│   ├── zombies/              // 僵尸图（行走/攻击/站立/死亡）
│   ├── scenes/               // 场景/UI 图片
│   ├── sounds/               // WAV 音效
│   ├── music/                // FLAC 背景音乐
│   └── favicon.ico
└── src/
    ├── main.cpp / main.qml   // 入口
    ├── js/common.js          // 全局游戏逻辑（种植/出怪/碰撞/死亡）
    ├── plants/               // 植物 QML 组件
    ├── zombies/              // 僵尸 QML 组件
    └── scenes/               // 场景与 UI QML 组件
```

## 3. 坐标系与场景布局

游戏区域是一张 1400 × 600 的横向滚动草坪图 [res/scenes/daytimeGrass.png](res/scenes/daytimeGrass.png)，初始向左滚动展示僵尸阵地，再回滚到种植区。关键比例值都基于 `image`（即草坪图片）尺寸定义在 [src/scenes/GameScene.qml](src/scenes/GameScene.qml) 第 18–23 行：

| 量 | 表达式 | 含义 |
| --- | --- | --- |
| `image.width` | `height / 600 * 1400` | 草坪宽度（=1400 当 height=600） |
| `image.areaY` | `height * 0.145` | 种植网格起始 Y |
| `image.chunkSize` | `(width*0.06, height*0.16)` | 单格尺寸（约 84 × 96） |
| `image.leftMargin` | `width * 0.157` | 草坪左侧无效区（房子区） |
| `image.rightMargin` | `width - leftMargin - 800` | 草坪右侧无效区 |

种植网格是 **5 行 × 9 列**，由 [src/scenes/PlantArea.qml](src/scenes/PlantArea.qml) 中两层 `Repeater` 生成。`PlantArea.plantArrays` 是 `5 × 9` 的二维数组，存放当前格子上的植物实例（空格为 `null`）。
僵尸按行管理：[src/js/common.js](src/js/common.js) 第 6 行的 `zombieSets` 是 5 个 `Set`（多出来的第 6 个未使用）。

## 4. 资源清单

### 4.1 植物图片 [res/plants/](res/plants/)

| 文件 | 像素 | 用途 |
| --- | --- | --- |
| `sunflower.png/.gif` | 75×75 | 向日葵 静态/动画 |
| `sunflowerSeed.png` | 100×140 | 种子卡 |
| `peaShooter.png/.gif` | 72×72 | 豌豆射手 静态/休止动画 |
| `shootingPeaShooter.gif` | 76×76 | 豌豆射手 攻击动画（13 帧时触发发射） |
| `peaShooterSeed.png` | 100×140 | 种子卡 |
| `snowPeaShooter.png/.gif` | 75×75 | 寒冰射手 |
| `shootingSnowPeaShooter.gif` | 78×78 | 攻击动画 |
| `snowPeaShooterSeed.png` | 100×140 | 种子卡 |
| `repeater.png/.gif` | 75×75 | 双发射手 |
| `shootingRepeater.gif` | 81×81 | 攻击动画（一次射 2 颗豌豆） |
| `repeaterSeed.png` | 100×140 | 种子卡 |
| `wallNut.png/.gif` | 73×73 | 坚果墙 |
| `wallNutSeed.png` | 100×140 | 种子卡 |
| `initializingPotatoMine.png` | 93×93 | 土豆雷 部署中 |
| `risingPotatoMine.gif` | 93×93 | 土豆雷 露出动画 |
| `potatoMine.png/.gif` | 93×93 | 土豆雷 待爆 |
| `potatoMineSeed.png` | 100×140 | 种子卡 |
| `pea.png` | 25×25 | 普通豌豆 |
| `snowPea.png` | 28×28 | 寒冰豌豆 |
| `mashedPotato.png` | 132×93 | 土豆泥（爆炸残留 1 秒后消失） |

### 4.2 僵尸图片 [res/zombies/](res/zombies/)

每种僵尸有 0/1 两个变体（行走/站立时 `Math.round(Math.random())` 随机一张），死亡共用 0/1/2 三个动画。

| 文件 | 像素 | 用途 |
| --- | --- | --- |
| `walkingBasicZombie{0,1}.gif` | 94×130 | 普通僵尸 行走 |
| `attackingBasicZombie.gif` | 94×130 | 普通僵尸 攻击 |
| `standingBasicZombie{0,1}.gif` | 84×126 | 主菜单背景僵尸 |
| `walkingConeHeadZombie{0,1}.gif` | 94×148 | 路障僵尸 行走 |
| `attackingConeHeadZombie.gif` | 94×148 | 路障僵尸 攻击 |
| `standingConeHeadZombie{0,1}.gif` | 82×148 | 站立 |
| `walkingBucketHeadZombie{0,1}.gif` | 96×142 | 铁桶僵尸 行走 |
| `attackingBucketHeadZombie.gif` | 96×142 | 铁桶僵尸 攻击 |
| `standingBucketHeadZombie{0,1}.gif` | 84×140 | 站立 |
| `walkingFlagZombie{0,1}.gif` | 116×150 | 旗帜僵尸（巨潮领头） |
| `attackingFlagZombie.gif` | 116×150 | 攻击 |
| `diedZombie{0,1,2}.gif` | 180×136 | 死亡动画（最后一帧 destroy） |

### 4.3 场景 / UI 图片 [res/scenes/](res/scenes/)

| 文件 | 像素 | 用途 |
| --- | --- | --- |
| `popCapLogo.png` | 800×600 | 启动闪屏（淡入淡出 2s） |
| `titleScreen.png` | 800×600 | 标题加载页 |
| `loadBar.png` | 332×94 | 加载进度（点击进入主菜单） |
| `mainMenu.png` | 800×600 | 主菜单背景 |
| `startAdventure.png` / `highlightStartAdventure.png` | 331×142 | "冒险模式" 普通/高亮 |
| `quit.png` / `highlightQuit.png` | 43×23 | "退出"按钮 |
| `risingZombieHand.gif` | 230×315 | 进入游戏前抬手动画 |
| `daytimeGrass.png` | 1400×600 | 战斗草坪背景 |
| `seedBank.png` | 446×87 | 顶部种子栏底图 |
| `shovelBank.png` | 70×72 | 铲子栏底图 |
| `shovel.png` | 59×63 | 铲子 |
| `shadow.png` | 73×49 | 通用阴影 |
| `sunlight.gif` | 66×66 | 阳光 |
| `cart.gif` | 85×70 | 小推车 |
| `startReady.png` / `startSet.png` / `startPlant.png` | 210×99 | 倒计时 Ready/Set/Plant |
| `hugeWave.png` | 471×58 | "一大波僵尸来袭" |
| `zombieWon.png` | 513×380 | 失败画面 |
| `button.png` | 291×109 | 通用按钮（菜单/主菜单） |
| `optionsMenuBackground.png` | 402×476 | 暂停弹窗背景 |
| `optionsMenuButton.png` | 341×79 | 暂停弹窗按钮 |
| `favicon.ico` | — | 窗口图标 |

### 4.4 音效 [res/sounds/](res/sounds/) （全部 WAV）

| 文件 | 触发位置 |
| --- | --- |
| `awooga.wav` | 每 10 个出怪周期触发一次（[ZombieProducer.qml](src/scenes/ZombieProducer.qml)） |
| `bleep.wav` | 主菜单按钮悬停 |
| `buzzer.wav` | 阳光不足点击种子卡 |
| `chomp0/1/2.wav` | 僵尸啃咬植物（随机一个） |
| `evilLaugh.wav` | 主菜单进入游戏抬手 |
| `frozen.wav` | 僵尸被寒冰减速 |
| `groan0…5.wav` | 出怪时随机播放 |
| `gulp.wav` | 僵尸吞下植物 |
| `hugeWave.wav` + `siren.wav` | 巨潮提示，配 `hugeWave.png` |
| `lawnMower.wav` | 小推车启动 |
| `loseSound.wav` | 僵尸进屋瞬间 |
| `pause.wav` | 点击菜单按钮 |
| `plant0/1.wav` | 种植/铲除 |
| `points.wav` | 阳光被收集 |
| `potatoMine.wav` | 土豆雷爆炸 |
| `readySetPlant.wav` | 战斗倒计时 |
| `scream.wav` | 失败画面尖叫 |
| `seedLift.wav` | 拿起种子卡 |
| `shieldHit0/1.wav` | 豌豆击中铁桶 |
| `shovel.wav` | 点击铲子栏 |
| `splat0/1/2.wav` | 豌豆击中普通僵尸 |

### 4.5 音乐 [res/music/](res/music/)

| 文件 | 场景 |
| --- | --- |
| `crazyDave.flac` | 主菜单 |
| `chooseYourSeeds.flac` | 进入战斗前的选种过场（本项目省略选种界面，直接给固定卡组） |
| `grassWalk.flac` | 战斗中循环 |

## 5. 核心代码逻辑

### 5.1 场景切换（[src/main.qml](src/main.qml)）

`Loader` + `Component` 三个组件互切：
```
LoadScreen.onLoaded → MainMenu
MainMenu.onAdventured → GameScene
GameScene.onBackToMainMenu → MainMenu
```
音乐切换在每次 `sourceComponent` 变更的回调里同步触发。

### 5.2 加载页（[src/scenes/LoadScreen.qml](src/scenes/LoadScreen.qml)）

- 显示 PopCap Logo 2s 淡入 → 2s 淡出
- 切换到 `titleScreen.png` 后，显示 `LoadBar` 进度条（**实际是一张静态图**，点击即视为加载完成）

### 5.3 主菜单（[src/scenes/MainMenu.qml](src/scenes/MainMenu.qml)）

按钮 hover 切换图（普通/highlight），点击 `StartAdventure` 后播放 `risingZombieHand.gif` + `evilLaugh.wav`，动画结束发 `rose` → 进入 `GameScene`。

### 5.4 游戏主场景（[src/scenes/GameScene.qml](src/scenes/GameScene.qml)）

启动序列：
1. `Image(草坪)` 加载完成 → `produceStandingZombies()` 在右侧生成 9 个站立僵尸装饰，再 `initCart()` 在每行最左生成小推车
2. `timer 1.5s → moveAnimator` 把草坪向左拖到 `-leftMargin-rightMargin`（露出僵尸阵地）
3. `moveAnimator` 再播一次到 `-leftMargin`（回到种植区）→ 触发 `seedBank.emerge()` 顶部种子栏 Y 动画下滑
4. 推车 5 个依次 emerge（最后一个的 `emerged` 由 `seedBank.emerged` 触发）
5. 推车 0 的 emerged 触发 `readySetPlant.start()` → 播放 Ready/Set/Plant
6. `ReadySetPlant.finished` 启用菜单/铲子/操作 + 启动 `sunlightProducer` 与 `zombieProducer`，发出 `started` 信号

`item.paused` 是全局暂停标志：菜单弹窗时为 `true`，所有动画/计时器都通过 `Qt.binding` 读它来同步暂停/恢复。

### 5.5 全局逻辑模块（[src/js/common.js](src/js/common.js)）

JS 模块通过 `import "../js/common.js" as Common` 在 `GameScene` 内引用，函数共享 GameScene 上的 `image` / `seedBank` / `plantArea` 等 id（QML 文件作用域共享）。重要函数：

| 函数 | 作用 |
| --- | --- |
| `produceStandingZombies()` | 主菜单/草坪开场右侧装饰僵尸（9 只，随机普通/路障/铁桶比例 4:3:2） |
| `initCart()` | 5 行小推车，第 4 行的推车依赖 `seedBank.emerged` 出现 |
| `produceSunlight(begin, endY, natural)` | 创建阳光；`natural=true` 表示天降，`false` 表示向日葵产出 |
| `plant(property, subPlantArea)` | 种植入口：根据 `seedBank.plantingSeed.plantComponent` 异步实例化植物，并按类型挂事件 |
| `initPeaShooter`/`initPea` | 豌豆射手向当前行 zombieSet 发射豌豆并做命中检测 |
| `initPotatoMine` | 爆炸事件：清除接触僵尸、生成 `MashedPotato`、`judderAnimator` 抖屏、播放 `potatoMine` 音效 |
| `produceZombie(component)` | 出怪：随机行号 0-4，挂 `xChanged`/`died`/`froze` 事件，加入 `zombieSets[row]` |
| `zombieXChanged(z, row, idx)` | 每帧检测：撞到植物→开始啃 / 撞到推车→推车启动 / 越过左边界→输 |
| `zombieDied` | 维护 `plant.zombieCount`，生成 `DiedZombie` 残尸 |

### 5.6 植物体系（[src/plants/](src/plants/)）

#### 类型枚举 [PlantType.qml](src/plants/PlantType.qml)
`Sunflower, PeaShooter, WallNut, SnowPeaShooter, Repeater, PotatoMine`

#### 公共基类 [Plant.qml](src/plants/Plant.qml)
- 必填属性：`lifeValue`（HP）、`shadowPosition/shadowHeight`、`type`、`shoveling`
- 信号：`died`、`shovelled`、`currentFrameChanged(currentFrame, frameCount)`
- 受铲：`shoveling=true` 时透明度 0.8
- HP 归零自动 `die()`；`twinkle()` 闪烁 250 ms 表示受击

#### 各植物参数

| 植物 | HP | 阳光消耗 | 冷却 (ms) | 行为要点 |
| --- | --- | --- | --- | --- |
| `Sunflower` | 5 | 50 | 7500 | `SuspendableTimer` 15s 触发一次 → 黄色矩形 1s 渐显 → 发出 `sunlightProduced` |
| `PeaShooter` | 5 | 100 | 7500 | `zombieCount > 0` 时换 `shootingPeaShooter.gif`；动画第 13 帧发射豌豆 |
| `SnowPeaShooter` | 5 | 175 | 7500 | 继承 PeaShooter，弹道是 `SnowPea`，命中触发 `zombie.decelerate()` |
| `Repeater` | 5 | 200 | 7500 | 继承 PeaShooter，每次发射 2 颗豌豆（`x` 错开 `peaHeight`） |
| `WallNut` | 65 | 50 | 30000 | 仅承伤；`zombieCount > 0` 时连同 `paused` 都不暂停（确保被啃时阴影/状态保持） |
| `PotatoMine` | 5 | 25 | 30000 | 部署 15 s（`initializingPotatoMine.png`）→ `risingPotatoMine.gif` 升起 → `potatoMine.gif` 待爆；`ready=true` 后被靠近僵尸触发 `explode()`，伤害圆心格内全部僵尸 |

#### 豌豆 [Pea.qml](src/plants/Pea.qml) / [SnowPea.qml](src/plants/SnowPea.qml)
- `attackValue = 1`
- 通过 `NumberAnimation` 横向匀速移动到 `image.width - rightMargin`，速度 `0.3 px/ms`
- `xChanged` 内做命中：进入僵尸 `[x+0.3w, x+w]` 区间扣血、`twinkle()`、销毁自身；铁桶播 `shieldHit*`，否则播 `splat*`

### 5.7 僵尸体系（[src/zombies/](src/zombies/)）

#### 类型枚举 [ZombieType.qml](src/zombies/ZombieType.qml)
`BasicZombie, ConeHeadZombie, BucketHeadZombie, FlagZombie`

#### 基类 [Zombie.qml](src/zombies/Zombie.qml)
- 必填：`attackValue`、`lifeValue`、`type`
- 默认 `speed = 0.01`（px/ms）
- 移动：`NumberAnimation` 把 `x` 推到 0，`duration = x / speed`；`paused || attacking` 时暂停
- 攻击：`SuspendableTimer interval=600ms` 重复触发 `attacked` 信号，外部连接的回调对植物扣血
- 减速 `decelerate()`：速度 ÷2、攻速 ÷2、动画 speed ÷2，10 s 后恢复（重复触发会刷新计时器）
- HP ≤0 → `die()`（销毁实例并发 `died`），由 `common.js` 的 `zombieDied` 接力放置 `DiedZombie`
- `width = height / textureH * textureW` 保持原图宽高比

#### 各僵尸参数

| 僵尸 | HP | 攻击 | 备注 |
| --- | --- | --- | --- |
| `BasicZombie` | 10 | 1 | `width = height / 130 * 94` |
| `ConeHeadZombie` | 20 | 1 | `width = height / 148 * 94`，路障被打没后变 BasicZombie 视觉（仍是同一实例） |
| `BucketHeadZombie` | 30 | 1 | `width = height / 142 * 96`，命中音是 `shieldHit` |
| `FlagZombie` | 10 (基类) | 1 | 巨潮领头，宽 116 |
| 站立装饰 `StandingXxxZombie` | — | — | 仅 `Shadow + AnimatedImage`，无逻辑 |
| `DiedZombie` | — | — | 随机 0/1/2 三种动画，最后一帧 destroy |

#### 出怪规律（[ZombieProducer.qml](src/scenes/ZombieProducer.qml)）

- 默认 `interval = 6000 ms`，`repeat = true`
- 内层 `SuspendableTimer 60000 ms`：第 60 s 触发巨潮 → 把外层间隔降到 1000 ms 并设置 `hugeWave=true`，持续 20 s 后恢复
- 外层每次触发用 `index`（0…9）决定怪：
  - `index === 8 || 9` → 铁桶
  - `index === 5..7` → 路障
  - 其余 → 普通
  - `hugeWave=true` 时强制旗帜僵尸（巨潮领头）
- `index === 0` 时播 `awooga.wav`，每次都随机播一段 `groan*`

### 5.8 阳光体系

- 自动天降：[SunlightProducer.qml](src/scenes/SunlightProducer.qml) 每 6.5 s 触发一次（位置随机在草坪 X 区域、Y 在 `seedBank.height ~ height`）
- 向日葵：每 15 s 一次，从向日葵脚下生成
- 阳光本体 [Sunlight.qml](src/scenes/Sunlight.qml)：
  - 自然产出：5 s Y 动画下落 → 8 s 不收集自动消失
  - 向日葵产出：scale 0.5 → 1（300 ms）后开始 8 s 倒计时
  - 点击：飞向 `(seedBank.x+8, -6)`，`opacityAnimation` 渐隐后销毁；触发 `seedBank.increaseSunlight()`（每个 +25）

### 5.9 种子栏（[SeedBank.qml](src/scenes/SeedBank.qml)）

- 初始阳光 **5000**（写死在 `Text.text='5000'`，便于调试）
- 7 个 `Seed` 横排：向日葵/豌豆射手/坚果/寒冰/双发/土豆雷（实际 6 张卡）
- 每张卡通过 `plantComponent` 异步加载对应 Plant；选中后种子卡变高亮，预览跟随鼠标
- 冷却使用上层 50% 黑罩（`curtain`）+ 种植后下层 80% 黑罩 `deepCurtain` 高度从满到 0 的 `cooldownTime` 动画
- 阳光不足时 `curtain` 一直可见

### 5.10 种植 / 铲除（[PlantArea.qml](src/scenes/PlantArea.qml)）

- 5×9 `MouseArea` 网格，hover 显示 `PreviewPlant` 半透明预览
- 点击：
  - `previewPlant.visible` 时 → 触发 `planted(rect, mouseArea)` 信号 → `Common.plant(...)`
  - `column.shoveling` 且该格有植物 → 调用 `plant.shovel()` 销毁
- 落地坐标：`x = column.x + col*w`、`y = column.y + row*h`，植物宽高 `width*0.9`、`height*0.9`

### 5.11 小推车（[Cart.qml](src/scenes/Cart.qml)）

- 行内最左侧待命，僵尸越过 `cart.x + cart.width` 时 `march(endPositionX)` 启动
- 3 s 横移，途中 `xChanged` 检测同行所有僵尸：进入推车区域立即调用 `zombie.die()`
- 移动结束后 destroy

### 5.12 失败 / 巨潮提示

- 失败：`zombie.x + zombie.width < image.leftMargin` 时调 `image.lose()`：暂停、隐藏 UI、停巨潮、`moveAnimator.to=0` 复位草坪、`loseSound` → `zombieWon` 缩放出现 → `scream.wav` → 回主菜单
- 巨潮：`HugeWave.qml` 把 `hugeWave.png` 从 scale=3 缩到 1（动画时长默认）→ 3 s 后隐藏；同时播 `hugeWave.wav` → `siren.wav`

### 5.13 通用工具

- [SuspendableTimer.qml](src/scenes/SuspendableTimer.qml)：可暂停 Timer，记录 `elapsed = interval - (now - startTime)`，恢复时按剩余时间重启。**全局暂停依赖此组件**，非 `SuspendableTimer` 的动画则通过 `paused: Qt.binding(() => item.paused)` 实现暂停。
- [Shadow.qml](src/scenes/Shadow.qml)：所有植物/僵尸/豌豆共用，宽高比固定 `73:49`
- [SoundEffects.qml](src/scenes/SoundEffects.qml)：聚合多组重复音效（chomp/splat/shieldHit），随机挑一个播；`stopChomp()` 用于停止啃咬声

## 6. 关键时序常量速查

| 项 | 值 | 位置 |
| --- | --- | --- |
| 主豌豆速度 | 0.3 px/ms | [Pea.qml](src/plants/Pea.qml) `duration: (end-x)/0.3` |
| 僵尸速度（基础） | 0.01 px/ms | [Zombie.qml](src/zombies/Zombie.qml) `speed: 0.01` |
| 僵尸攻速 | 600 ms / 次 | [Zombie.qml](src/zombies/Zombie.qml) `attackTimer.interval` |
| 减速持续 | 10000 ms | [Zombie.qml](src/zombies/Zombie.qml) `frozenTimer` |
| 自然阳光间隔 | 6500 ms | [SunlightProducer.qml](src/scenes/SunlightProducer.qml) |
| 阳光自动消失 | 8000 ms | [Sunlight.qml](src/scenes/Sunlight.qml) |
| 阳光收取价值 | 25 | [SeedBank.qml](src/scenes/SeedBank.qml) `increase()` |
| 出怪间隔 | 6000 ms（巨潮 1000 ms） | [ZombieProducer.qml](src/scenes/ZombieProducer.qml) |
| 巨潮触发 | 60 s 后，持续 20 s | [ZombieProducer.qml](src/scenes/ZombieProducer.qml) |
| 向日葵产光 | 15000 ms | [Sunflower.qml](src/plants/Sunflower.qml) |
| 土豆雷部署 | 15000 ms | [PotatoMine.qml](src/plants/PotatoMine.qml) |
| Ready/Set/Plant 单帧 | 700 ms | [ReadySetPlant.qml](src/scenes/ReadySetPlant.qml) |

## 7. 二次开发要点

1. **新增植物**
   - 在 [PlantType.qml](src/plants/PlantType.qml) 加枚举
   - 新建 `XXX.qml` 继承 `Plant`，设置 `lifeValue/source/shadowPosition/type`
   - 在 [SeedBank.qml](src/scenes/SeedBank.qml) 加一张 `Seed`，配置 `plantComponent / sunlightConsumption / cooldownTime`
   - 若有自定义攻击逻辑，在 [common.js](src/js/common.js) 的 `plant()` `switch(plant.type)` 中分支挂事件

2. **新增僵尸**
   - 在 [ZombieType.qml](src/zombies/ZombieType.qml) 加枚举
   - 新建 `XXX.qml` 继承 `Zombie`，设置 `lifeValue/attackValue/source/width/type`
   - 在 [ZombieProducer.qml](src/scenes/ZombieProducer.qml) 注册 `Component`，并修改 `onTriggered` 出怪规律

3. **改关卡难度**
   - 修改起始阳光：[SeedBank.qml](src/scenes/SeedBank.qml) `Text.text='5000'`
   - 出怪节奏：[ZombieProducer.qml](src/scenes/ZombieProducer.qml) 的 `interval` 与巨潮内层 timer
   - 速度/血量：见各 Zombie/Plant 文件常量

4. **添加资源**
   - CMake 用 `file(GLOB_RECURSE RESOURCES res/*)` 收集，**新增图片/音效拖进对应目录即可重新生成**
   - QML 中固定使用 `'../../res/...' ` 相对路径；当前 `main.qml` 用 `'../res/...'`（少一级）

5. **暂停集成**
   - 自定义计时器请用 [SuspendableTimer.qml](src/scenes/SuspendableTimer.qml) 而不是 `Timer`
   - 自定义动画用 `paused: Qt.binding(() => item.paused)` 绑定到全局 `paused`

## 8. 已知细节 / 注意事项

- 选种界面没有实现：进入战斗直接发固定 6 张卡
- 阳光起始 5000、首关固定布局，均为 demo 设置
- `zombieSets` 数组定义了 6 个，但实际只用前 5 个（行 0–4）
- 路障/铁桶被打掉外层装备后视觉**不会**变成 Basic（仍用原 GIF），仅 HP 体现差异
- 草坪开场动画依赖 `image.width / image.rightMargin` 的精确比例，改 800×600 以外尺寸需重算 `image.width = height / 600 * 1400`
- 旗帜僵尸 HP 继承 BasicZombie（10），并不比普通僵尸更强；它仅作为巨潮序章的视觉标志

---

> 作者向资源/逻辑做了归纳，原工程见 [README.md](README.md)。如要移植到 Web/其他引擎，建议把 [common.js](src/js/common.js) 中的事件链先用纯函数模型重写，再分别接入对应渲染层。
