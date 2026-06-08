# OGPvZ 接力开发文档（AI Handoff）

> 给下一位接手的 AI / 开发者。读完这份就能直接动手，不必通读全部源码。
> 配套阅读：[README.md](README.md)（玩家视角概述）、[SPEC.md](SPEC.md)（**原版 Qt/QML** 逻辑参考，不是本项目代码）、[src/game/Config.ts](src/game/Config.ts)（所有可调参数，注释极详）。

---

## 0. 一句话定位

把原版 Qt/QML 的《植物大战僵尸》Demo 移植到浏览器，玩法改成**单关无限挑战**：波次递增、每 10 波一次巨潮。
技术栈 **Vue 3 + TypeScript + Vite + Pinia + Canvas/DOM 混合渲染**。窗口固定 800×600。

当前状态：**可运行、可通过 `npm run build`、玩法闭环完整**（启动序列 → 种植 → 出怪 → 推车兜底 → 失败画面 → 重开）。

---

## 1. 快速上手

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # vue-tsc 类型检查 + vite 打包，提交前必须过
npm run preview  # 预览生产构建
```

- 资源在 [public/res/](public/res/)，通过 `/res/...` 绝对路径访问。dev / build 行为一致。
- DEV 模式下 HUD 左侧有调试面板（time / wave / zombies / plants / carts / suns），见 [HUD.vue](src/components/HUD.vue)。

### ⚠️ 文档与现实的已知偏差（请以代码为准）
1. **[README.md](README.md) 说 `public/res` 是软链** → 实际现在是**真实目录**（`ls -la public/res` 可见真实文件）。移植/拷贝项目时直接带上即可，无需重建软链。
2. **[mem.md](mem.md) 内容完全过时**（写着 Cocos Creator / 1280×720 / 纯 Graphics 绘制）——**与本项目无关，忽略它**。本项目是 Vue+Canvas，800×600，用真实图片资源。
3. **[SPEC.md](SPEC.md) 描述的是原版 Qt/QML 工程**，文件路径（`.qml`/`common.js`）指向的是被移植的源工程，不是本仓库。它适合用来核对"原版行为应该是什么"，但不要照着它找本项目的文件。
4. [README.md](README.md) 的部分参数已过时（如它写"起始阳光 5000"、"出怪 6.5s"），**真实参数一律以 [Config.ts](src/game/Config.ts) 为准**（见下方 §6）。

---

## 2. 架构总览：Vue 负责 UI，纯 TS 负责游戏

关键设计原则：**游戏逻辑（`src/game/`）完全不依赖 Vue**，只靠一组 hooks 回调和 Pinia store 交换状态。这让逻辑可独立测试、可替换渲染层。

```
┌─────────────────────────────────────────────────────────┐
│  Vue 层 (响应式 UI / DOM)                                  │
│  App.vue → LoadingView | GameView                         │
│    GameView: GameCanvas + HUD + 各种 overlay 组件          │
│  Pinia: gameStore.ts (屏幕/阳光/选种/冷却/波次状态)         │
└───────────────┬─────────────────────────────────────────┘
                │ hooks 回调 (GameLoop ↔ store)
                │ 读: getSelectedSeed/isPaused/isSeedReady...
                │ 写: onSunCollected/onPlanted/onWaveStart...
┌───────────────▼─────────────────────────────────────────┐
│  游戏逻辑层 (纯 TS, src/game/)                             │
│  GameLoop.ts ── rAF 主循环 ── GameClock(暂停感知时间)      │
│    每帧: update(systems) → render                         │
│    World = { plants, zombies, peas, carts,                │
│              sunlightState, spawnState, waveState }       │
│  systems/  ── 无状态/半状态函数，操作 World                 │
│  entities/ ── 纯数据结构 + create/tick 函数（无 class 行为）│
│  render/   ── Renderer(Canvas静态) + GifLayer(DOM动画)     │
│  audio/    ── AudioManager 单例                            │
└─────────────────────────────────────────────────────────┘
```

### 数据流的两个方向
- **Vue → 逻辑**：`GameCanvas.vue` 构造 `GameLoop` 时传入 `GameHooks`（[GameLoop.ts:41](src/game/GameLoop.ts#L41)）。逻辑层通过这些 getter 读 store（如"当前选了哪个种子""是否暂停"）。
- **逻辑 → Vue**：同一组 hooks 里的 `onXxx` 回调写 store（如收集阳光 `+25`、波次变更）。store 变更触发 Vue 重新渲染 HUD/banner。

> 没有用事件总线，没有 watch。就是回调函数。改交互时先看 [GameCanvas.vue:20-48](src/components/GameCanvas.vue#L20-L48) 这块 hooks 定义。

---

## 3. 渲染：为什么是 Canvas + DOM 混合

这是整个项目**最需要理解的设计**，否则改渲染会踩坑。

资源大量是 **GIF 动画**（僵尸走路、向日葵摇头、阳光闪烁、推车滚动）。Canvas 的 `drawImage(gif)` 只能画 GIF 的**首帧静帧**，动画不会播。所以：

| 内容 | 渲染方式 | 文件 |
|------|----------|------|
| 草坪背景、网格、种植预览框 | Canvas | [Renderer.ts](src/game/render/Renderer.ts) |
| 植物阴影、血条、豌豆、土豆泥 PNG | Canvas（本来就是静态图） | Renderer |
| **植物/僵尸/阳光/推车的 GIF 动画** | **DOM `<img>` 层** | [GifLayer.ts](src/game/render/GifLayer.ts) |
| HUD、Loading、Banner、暂停弹窗、失败画面 | Vue 组件（DOM） | `src/components/` |

`GifLayer` 在 canvas 父容器内挂一个 `position:absolute` 的 `<div>`（`z-index:5`），每帧 **reconcile**：按 `entity.id` 复用 `<img>` 元素，只改 `transform/width/height/zIndex`，**不重设 `src`**（重设会让 GIF 从头播）。元素离场时 `remove()`。

### 暂停/失败时的特殊处理（重要陷阱）
GIF 是浏览器原生播放的，**JS 无法暂停 GIF 动画**。所以暂停或失败时：
- `GifLayer.setVisible(false)` 隐藏整个 DOM 层；
- 改用 `Renderer.drawXxxStatic()` 把每个实体的**当前帧静帧**画到 Canvas 上（[GameLoop.ts:285-305](src/game/GameLoop.ts#L285-L305)）。
- 这样 PauseMenu 的半透明蒙层能正确盖住"凝固"的画面，而不是盖在一群还在动的 GIF 上。

> 如果你新增一种带动画的实体，记得**两边都要加**：`GifLayer` 的 reconcile + `Renderer` 的 `drawXxxStatic`。

### 坐标系
- **草坪坐标系**：原点在草坪左上，x ∈ [0, 1400]，y ∈ [0, 600]。所有实体的 `x/y` 都是草坪坐标。
- **屏幕坐标 = 草坪坐标 + offsetX**。正常战斗中 `offsetX = -LEFT_MARGIN`（≈ -219.8），即把左侧房子区移出屏幕。
- 相机抖动（土豆雷爆炸）叠加 `shakeX/shakeY`。
- 鼠标点击：屏幕坐标 → `screenToCell()` 反算行列（[Grid.ts:23](src/game/Grid.ts#L23)）。

---

## 4. 主循环与时间

[GameLoop.ts](src/game/GameLoop.ts) 的 `start()` 用 `requestAnimationFrame` 驱动：

```
tick(now):
  clock.setPaused(hooks.isPaused())
  dt = clock.tick(now)        // 暂停时 dt=0，gameTime 不累加
  update(dt)                  // 跑所有 system
  render()                    // Canvas + GifLayer
```

[GameClock.ts](src/game/GameClock.ts)：维护 `gameTime`（暂停时冻结）和 `realTime`（不冻结）。**所有游戏逻辑的时间判断都用 `gameTime` 比较**（等价于原版的 `SuspendableTimer`）。冷却进度等 UI 动画用 `realTime` 也行。

`update(dt)` 的 system 调用顺序（有依赖关系，别随意调换）见 [GameLoop.ts:228-271](src/game/GameLoop.ts#L228-L271)：
1. `updateWaveSystem` 波次推进 → `updateSpawnSystem` 出怪
2. 土豆雷计时/触发 → 清理死亡植物
3. `updateShooters` 射击 → `updatePeas` 豌豆位移+命中 → 清理豌豆
4. `updateZombies` 僵尸位移+啃咬 → `updateCarts` 推车拦截 → 清理推车/僵尸
5. `updateSunlightSystem` 阳光
6. `checkLose` 失败检测

### 启动序列（关键时序，新手最容易困惑）
1. LoadingView 点击进入 → `store.setScreen('playing')`
2. `GameView` 渲染 `GameCanvas`（构造 `GameLoop` 并 `loop.start()`）+ `ReadySetPlant` overlay
3. **`GameLoop.start()` 不会自己开第 1 波**，要等 `kickoff()`
4. `ReadySetPlant` 播完 Ready/Set/Plant（3×700ms）后 `emit('done')` → `GameView.onRspDone()` → `canvasRef.kickoff()` → `loop.kickoff()` → `startWave(1)`

---

## 5. World 与各 System 速查

`GameWorld`（[GameLoop.ts:30](src/game/GameLoop.ts#L30)）持有所有可变状态：`plants / plantGrid / zombies / peas / carts / sunlightState / spawnState / waveState`。

| System | 文件 | 职责要点 |
|--------|------|----------|
| Wave | [WaveSystem.ts](src/game/systems/WaveSystem.ts) | 波次定义/推进。`buildWave(index)` 算出 total/组成/HP倍率/巨潮。波清空+场上无活僵尸 → 2s 倒计时 → 下一波 |
| Spawn | [SpawnSystem.ts](src/game/systems/SpawnSystem.ts) | 实际出怪。被 Wave 接管（`manualMode`），按 `queue` + `batchSize` 每节拍放一批，分散到随机行。应用 HP 倍率 |
| Shooting | [ShootingSystem.ts](src/game/systems/ShootingSystem.ts) | 射手类植物本行有僵尸时每 1400ms 发豌豆（repeater 一次 2 颗）。用 `WeakMap` 记录每株上次发射时刻 |
| Collision | [CollisionSystem.ts](src/game/systems/CollisionSystem.ts) | 僵尸位移+啃咬调度（600ms/口）；豌豆命中扣血；寒冰豌豆触发减速 |
| PotatoMine | [PotatoMineSystem.ts](src/game/systems/PotatoMineSystem.ts) | 就绪后同行僵尸靠近 → 爆炸清场（半径 2×CHUNK_W 内同行僵尸 die）+ 屏幕抖动 |
| Cart | [CartSystem.ts](src/game/systems/CartSystem.ts) | 僵尸越过推车 → 启动 → 3s 横扫，碾死同行僵尸（兜底） |
| Sunlight | [SunlightSystem.ts](src/game/systems/SunlightSystem.ts) | 自然阳光每 6.5s 一颗 + 向日葵每 15s 一颗；点击命中检测 |
| Planting | [PlantingSystem.ts](src/game/systems/PlantingSystem.ts) | `tryPlant`/`tryShovel`/网格管理。返回 `{ok, reason}` |
| WinLose | [WinLoseSystem.ts](src/game/systems/WinLoseSystem.ts) | `checkLose`：任一活僵尸 `x+w < LEFT_MARGIN` |

### Entities（纯数据 + 函数，无 OOP 行为）
[Plant.ts](src/game/entities/Plant.ts) / [Zombie.ts](src/game/entities/Zombie.ts) / [Pea.ts](src/game/entities/Pea.ts) / [Sunlight.ts](src/game/entities/Sunlight.ts) / [Cart.ts](src/game/entities/Cart.ts)。
每个都是 `interface + createXxx() + 若干 tick/take/update 纯函数`。实体不持有渲染逻辑，只是状态机字段（`state`、各种 `xxxUntil`/`xxxAt` 时间戳、`removed/dead` 标记）。

清理约定：实体死亡先打 `removed`/`dead` 标记，由各 `cleanupXxx()` 在帧末 `splice` 出数组。植物的 `plantGrid` 与 `plants[]` 双向同步在 [PlantingSystem.ts:70](src/game/systems/PlantingSystem.ts#L70)。

---

## 6. 关键参数速查（全部在 [Config.ts](src/game/Config.ts)，改难度只动这里）

| 项 | 值 | 常量 |
|----|----|----|
| 窗口 | 800×600 | `GAME_W/GAME_H` |
| 草坪 | 1400×600 | `GRASS_W/GRASS_H` |
| 网格 | 5 行 × 9 列 | `ROWS/COLS` |
| 起始阳光 | **150** | `SUN_START` |
| 收集阳光 | +25/个 | `SUN_PER_PICKUP` |
| 自然阳光间隔 | 6500ms | `NATURAL_SUN_INTERVAL_MS` |
| 向日葵产光 | 15000ms | `SUNFLOWER_PRODUCE_MS` |
| 豌豆速度 / 伤害 | 0.3 px/ms / 1 | `PEA_SPEED/PEA_ATTACK` |
| 射手发射间隔 | 1400ms | `SHOOT_INTERVAL_MS`（在 ShootingSystem.ts） |
| 僵尸基础速度 | 0.01 px/ms | `ZOMBIE_BASE_SPEED` |
| 僵尸啃咬节拍 | 600ms | `ZOMBIE_ATTACK_INTERVAL_MS` |
| 寒冰减速时长 | 10000ms（速度÷2、攻速÷2） | `ZOMBIE_FREEZE_DURATION_MS` |
| 普通波出怪间隔 | 4000ms | `SPAWN_BASE_INTERVAL_MS` |
| 巨潮出怪间隔 | 1000ms | `HUGE_WAVE_SPAWN_MS` |
| 巨潮时长 | 8000ms | `HUGE_WAVE_DURATION_MS` |
| 下一波倒计时 | 2000ms | `NEXT_WAVE_COUNTDOWN_MS` |
| 土豆雷部署 | 15000ms | `POTATO_MINE_READY_MS` |
| 推车横扫 | 3000ms | `CART_TRAVEL_MS` |

### 植物参数（`PLANT_SPECS`）
| 植物 | HP | 阳光 | 冷却 | 行为 |
|------|----|----|------|------|
| sunflower 向日葵 | 5 | 50 | 7.5s | 每 15s 产 1 阳光 |
| peaShooter 豌豆射手 | 5 | 100 | 7.5s | 同行有僵尸时持续射 |
| snowPeaShooter 寒冰射手 | 5 | 175 | 7.5s | 命中附带 10s 减速 |
| repeater 双发射手 | 5 | 200 | 7.5s | 每次射 2 颗 |
| wallNut 坚果墙 | 65 | 50 | 30s | 纯肉盾 |
| potatoMine 土豆雷 | 5 | 25 | 30s | 部署 15s 后触爆清场 |

### 僵尸参数（`ZOMBIE_SPECS`）
| 僵尸 | HP | 攻击 | 备注 |
|------|----|----|------|
| basic 普通 | 10 | 1 | |
| cone 路障 | 20 | 1 | |
| bucket 铁桶 | 30 | 1 | 命中音 shieldHit |
| flag 旗帜 | 10 | 1 | 仅巨潮领头装饰 |

### 波次曲线（`buildWave`，[WaveSystem.ts:54](src/game/systems/WaveSystem.ts#L54)）
- N≤2：热身，total = 7+N，主要 basic
- N≤5：total = 14+2N，加入 bucket
- N≤9：total = 21+2N，重装比例升高
- N≥10：total = 28+2N，cone/bucket 占大头
- 每波 `batchSize = min(2 + (N-1)/2, 5)`（巨潮翻倍封顶 10）
- HP 倍率 = `1.05^(N-1)`，无上限
- 每 10 波（N%10==0）= 巨潮：total×2、间隔 1s、末尾追加 1 个 flag、播 hugeWave+siren、显示横幅

---

## 7. 音频（[AudioManager.ts](src/game/audio/AudioManager.ts)）

- 单例 `audio`。`play(name)` 播 `/res/sounds/{name}.wav`；`playGroup(g)` 从一组变体随机挑一个（[SfxGroups.ts](src/game/audio/SfxGroups.ts)：chomp/splat/shieldHit/groan/plant）。
- 每个音效有 3 个克隆轮询池，支持重叠播放。
- BGM 必须在**用户手势**里 `startBgm()` 才能解锁浏览器 autoplay（在 LoadingView 点击"进入"时调用）。
- 暂停游戏时 `pauseBgm()`，恢复 `resumeBgm()`。

---

## 8. 常见改动指引

**新增一种植物**
1. [Config.ts](src/game/Config.ts)：`PlantKind` 加类型 + `PLANT_SPECS` 加规格 + `SEED_ORDER` 加入展示顺序 + 在 `gameStore.ts` 的 `seedCooldowns`/`lastPlantedAt` 初值里补一项（否则 TS 报错）。
2. 行为：射手类在 [ShootingSystem.ts](src/game/systems/ShootingSystem.ts) 加分支；特殊机制新建/扩展对应 system。
3. 渲染：若有攻击动画填 `shootSprite`；`GifLayer.pickPlantSprite` 和 `Renderer.drawPlantsStatic` 会自动用 spec。特殊形态（如土豆雷的多阶段贴图）要在这两处加分支。

**新增一种僵尸**
1. [Config.ts](src/game/Config.ts)：`ZombieKind` + `ZOMBIE_SPECS`（含 `texW/texH` 用于宽高比）。
2. 出怪：[WaveSystem.ts](src/game/systems/WaveSystem.ts) 的 `composition` 权重 + `buildQueue`；或 [SpawnSystem.ts](src/game/systems/SpawnSystem.ts) 的 `defaultKind`。
3. 渲染自动走 `GifLayer.pickZombieSprite` / `Renderer.drawZombiesStatic`。

**调难度**：只改 [Config.ts](src/game/Config.ts) 参数表 + [WaveSystem.ts](src/game/systems/WaveSystem.ts) 的 `buildWave` 曲线。

**新增带动画的实体类型**：务必同时实现 `GifLayer` reconcile + `Renderer.drawXxxStatic`（见 §3 陷阱）。

**暂停兼容**：任何新计时逻辑都用 `clock.gameTime` 比较，不要用 `performance.now()` / `Date.now()`，否则暂停时会继续走。

---

## 9. 没做 / 可改进（潜在工作方向）

- **没有单元测试 / 测试框架**。逻辑层是纯 TS、非常适合补 vitest。若要加测试，这是高价值起点。
- 选种界面省略，进战斗直接给固定 6 张卡（与原版 Demo 一致）。
- `flag` 旗帜僵尸 HP 与 basic 相同（10），仅作巨潮视觉标志。
- 路障/铁桶被打掉装备后视觉**不变**（仍用原 GIF），只有 HP 体现差异（沿用原版行为）。
- 窗口固定 800×600，不可缩放。改尺寸需重算草坪比例常量（`GRASS_W = height/600*1400` 等，见 Config 注释）。
- `mem.md` 建议直接删掉或改写（内容是错的，见 §1）。
- 移动端未适配（鼠标事件 only）。

---

## 10. 文件地图（按重要性）

```
src/
├─ game/
│  ├─ Config.ts        ★★★ 所有参数 + 植物/僵尸/资源规格（注释最全，先读它）
│  ├─ GameLoop.ts      ★★★ 主循环 + World + GameHooks（逻辑入口）
│  ├─ GameClock.ts     ★★  暂停感知时间轴
│  ├─ Grid.ts          ★   行列↔像素、屏幕↔草坪坐标
│  ├─ Random.ts            randInt/randPick/weightedPick/nextId
│  ├─ entities/        ★★  纯数据 + create/tick 函数
│  ├─ systems/         ★★★ 游戏规则（每个 system 一个文件）
│  ├─ render/
│  │  ├─ Renderer.ts   ★★  Canvas 静态绘制 + 暂停快照
│  │  ├─ GifLayer.ts   ★★★ DOM <img> GIF 动画层（核心设计）
│  │  └─ SpriteCache.ts    URL→Image 缓存
│  └─ audio/           ★   AudioManager 单例 + 音效分组
├─ stores/gameStore.ts ★★★ Pinia 单一 store（UI↔逻辑桥）
├─ views/
│  ├─ LoadingView.vue  ★   预加载 + Logo + 点击进入（解锁 BGM）
│  └─ GameView.vue     ★★  战斗页编排（canvas + overlays + Esc 暂停）
├─ components/
│  ├─ GameCanvas.vue   ★★★ 构造 GameLoop、定义 hooks、推进冷却进度
│  ├─ HUD.vue / SeedBank.vue / SeedCard.vue / ShovelBank.vue   顶部交互
│  ├─ ReadySetPlant.vue ★  启动序列，播完 emit done → kickoff
│  ├─ HugeWaveBanner.vue / PauseMenu.vue / LoseScreen.vue      overlays
│  └─ ...
└─ utils/preload.ts    ★   图片+音频预加载与进度
```

---

## 11. 提交前检查清单

- [ ] `npm run build` 通过（vue-tsc 严格类型检查会拦下大部分错误）
- [ ] 新增带动画实体：GifLayer + Renderer 两处都改了
- [ ] 新增计时逻辑：用了 `gameTime` 而非真实时间
- [ ] 新增植物种类：`gameStore` 的 `seedCooldowns` 初值补齐
- [ ] dev 跑一局，确认启动序列、出怪、失败、重开都正常
