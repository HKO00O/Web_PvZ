```
我要把 ./SPEC.md 描述的 Qt/QML 植物大战僵尸移植成网页版的"单关卡 demo"，
不是完整复刻。
技术约束（贯穿所有阶段）：
- Phaser 3 + Vite + TypeScript
- 800x600 固定画布，居中显示
- 所有美术/音效/音乐资源已经在 ./res/ 下，禁止生成新资源，
  禁止调用任何 image/video/audio 生成工具
- 文件命名/目录结构按 Phaser 社区惯例：src/scenes、src/entities、src/config
- 不要写测试，不要写 README
- 每个阶段做完后停下来等我确认，不要自作主张往后做
Demo 关卡定义（只做这一关）：
- 5 行 9 列种植网格（同 SPEC §3）
- 起始阳光 150（不是 5000，调整为正常游戏难度）
- 6 张种子卡：向日葵 / 豌豆射手 / 坚果 / 寒冰射手 / 双发射手 / 土豆雷
- 出怪：普通/路障/铁桶 三种，按 SPEC §5.7 的 index 0..9 节奏
- 不做巨潮、不做旗帜僵尸
- 胜利条件：3 分钟内击杀 20 只僵尸；失败：任意僵尸越过最左侧
请先读 SPEC.md，然后告诉我你理解的 demo 范围，等我说"开始"再进入阶段 1。
```

---

```
开始阶段 1：项目骨架。
任务：
1. 起 Vite + Phaser 3 + TypeScript 项目，package.json scripts 至少有 dev/build
2. 把 ./assets 通过 Vite 的 publicDir 挂为静态资源（让 Phaser 用 'assets/...' 直接加载）
3. 配置 Phaser 游戏配置：
   - width: 800, height: 600
   - 背景色 #000
   - scene 列表按顺序：BootScene、MenuScene、GameScene
4. 三个场景骨架：
   - BootScene：加载 assets/scenes/popCapLogo.png 和 titleScreen.png，
     做 2s 淡入 → 2s 淡出 → 切到 titleScreen.png → 显示 loadBar.png（直接用静态图，
     不做真实进度），点击 loadBar 进 MenuScene
   - MenuScene：加载 assets/scenes/mainMenu.png 全屏，
     在右上区域用 startAdventure.png 做按钮（hover 时切到 highlightStartAdventure.png），
     点击进 GameScene
   - GameScene：暂时只用 assets/scenes/daytimeGrass.png 做背景，
     按 SPEC §3 的坐标系映射（草坪 1400×600，但只显示 800×600 中段）
约束：
- 不要做战斗逻辑、不要做种子栏、不要做僵尸
- 资源路径用 Phaser 的 this.load.image('key', 'assets/scenes/xxx.png')
完成后让我跑 npm install && npm run dev 验证三个场景能切换。
```

**验证**：浏览器打开 `http://localhost:5173`，能看到 Logo 淡入淡出 → 标题屏 → 点击进主菜单 → 点击冒险按钮进草坪。

---


## 阶段 2：GameScene 草坪布局 + 阳光资源 + 种子栏

```
开始阶段 2：GameScene 静态布局 + 阳光系统。
任务：
1. GameScene 的草坪开场动画（SPEC §5.4 简化版）：
   - 进场后草坪先向左滑出僵尸阵地（1.5s 等待 + 2s 位移到 -leftMargin-rightMargin）
   - 再回滚到 -leftMargin（再 2s）
   - 然后从屏幕顶部下滑出 seedBank.png（500ms）
   - 完成后触发 Ready/Set/Plant 倒计时（用 startReady/startSet/startPlant 三张图，
     每帧 700ms，伴随 readySetPlant.wav）
2. 5x9 种植网格（SPEC §3 + §5.10）：
   - 用 image.areaY = height*0.145 作为第一行 Y
   - chunkSize = (width*0.06, height*0.16)，约 84x96
   - 网格起始 X = leftMargin + width*0.018
   - 不要画格子线，hover 时给当前格加半透明白色 highlight
3. 阳光系统骨架：
   - 顶部种子栏左侧（SeedBank §5.9）显示阳光数字，初始 150
   - 自然天降阳光：每 6.5s 一次，随机 X 落在草坪范围，
     从 seedBank 高度落到随机 Y（5s 动画），8s 不点击自动消失
   - 用 assets/scenes/sunlight.gif，66×66 缩到合适大小
   - 点击阳光：飞向种子栏左上角（500ms），消失后阳光数 +25，播 points.wav
约束：
- 不要做种子卡（下一阶段做）
- 不要做僵尸
- 暂停状态预留 GameScene.paused 属性，但本阶段不用
完成后让我看：开场动画跑完 → 阳光会自动出现 → 点击能加 25 → 数字会更新。
```

**验证**：开场动画 → 阳光从天而降 → 点击 +25 → 计数器更新。

---

## 阶段 3：种子卡 + 种植 + 铲子

```
开始阶段 3：种子栏 + 种植系统。
任务：
1. 种子栏 6 张卡（SPEC §5.9，从左到右）：
   - 向日葵 sunflowerSeed.png   消耗 50  冷却 7500ms
   - 豌豆射手 peaShooterSeed.png 消耗 100 冷却 7500ms
   - 坚果 wallNutSeed.png        消耗 50  冷却 30000ms
   - 寒冰 snowPeaShooterSeed.png 消耗 175 冷却 7500ms
   - 双发 repeaterSeed.png       消耗 200 冷却 7500ms
   - 土豆雷 potatoMineSeed.png   消耗 25  冷却 30000ms
2. 种子卡视觉（SPEC §5.9 的 curtain/deepCurtain 机制）：
   - 阳光不足时整张卡盖 50% 黑罩
   - 种植后 deepCurtain 高度从 100% 降到 0% 走 cooldownTime 时长
   - 同时重叠 50% 黑罩直到冷却结束
3. 拿卡 + 种植流程：
   - 点击可用卡：播 seedLift.wav，鼠标跟随该植物的预览图（半透明 0.3）
   - hover 网格空时，该格高亮 + 显示植物预览
   - 点击空格：种下植物（扣阳光、播 plant0.wav 或 plant1.wav 随机一个）
   - 鼠标点种子栏外的非格子区域：取消选择
   - 点击已选中的卡：取消选择
4. 铲子（SPEC §5.10）：
   - 种子栏右侧放 shovelBank.png + shovel.png
   - 点击铲子：进入铲除模式，鼠标跟随铲子，再点一次铲子或按 ESC 退出
   - 铲除模式下点格子上的植物：销毁（播 plant 音效），格子归空
5. 数据结构：
   - GameScene 维护 plantGrid: (Plant | null)[5][9]
   - 创建一个 Plant 基类，包含 type/health/x/y/row/col
阶段约束：
- 这个阶段植物只是占位（用对应 PNG 静态图），不做攻击/产光
- 向日葵不产光、豌豆射手不射、土豆雷不爆——下一阶段才做
- 暂时禁用僵尸
完成后让我看：能拿卡、能种 6 种植物、扣阳光、冷却、铲掉。
```

**验证**：6 张卡都能拿起，能种、能铲，阳光扣减正常，冷却走完才能再种。

---


## 阶段 4：僵尸出怪 + 行走 + 啃植物

```
开始阶段 4：僵尸系统。
任务：
1. 僵尸基类（SPEC §5.7）：
   - 属性：type、HP、attackValue=1、speed=0.01 px/ms、row、attacking
   - 行走：在该 row 的 Y 上从右向左匀速移动
   - 攻击：每 600ms 触发一次伤害到正前方植物
   - HP 归零：销毁，播放 diedZombie{0|1|2}.gif（180×136 缩放，最后一帧自动 destroy）
   - 受击：opacity 0.5↔1.0 闪烁 250ms
2. 三种僵尸（demo 不做旗帜）：
   - BasicZombie: HP=10, walkingBasicZombie{0,1}.gif 随机
   - ConeHeadZombie: HP=20, walkingConeHeadZombie{0,1}.gif
   - BucketHeadZombie: HP=30, walkingBucketHeadZombie{0,1}.gif
   - 攻击时切到 attackingXxxZombie.gif
   - 阴影用 shadow.png
3. 出怪机：
   - 第一只在 GameScene 启动后 10 秒出现
   - 之后每 6 秒 出一只
   - 出怪 index 0..9 循环：
     * index === 8 || 9 → BucketHead
     * index === 5,6,7  → ConeHead
     * 其余 → Basic
   - 随机行（0..4），从 image.width - rightMargin 进入
   - 出怪时随机播 groan0..5.wav
4. 啃植物（SPEC §5.5 zombieXChanged）：
   - 僵尸进入植物 [x, x+0.5w] 区间 → 停下 startAttack()
   - 每次攻击触发回调：plant.HP -= 1，植物闪烁，播 chomp0/1/2.wav 随机
   - 植物 HP=0 死亡 → 僵尸恢复行走 stopAttack()
5. 失败条件：
   - 任意僵尸 x + 0.4*width 越过 image.leftMargin → 触发 lose
   - lose: 暂停所有动画 + 显示 zombieWon.png（scale 0→1，1s 动画）+ 播 scream.wav
   - 5s 后回到 MenuScene
阶段约束：
- 植物不会反击（豌豆射手、土豆雷下一阶段才打人）
- 不做小推车（下一阶段做）
完成后让我看：10s 后僵尸出现 → 走到植物前啃 → 植物被啃死 → 僵尸继续走 → 越界失败。
```

**验证**：僵尸按节奏出现，啃植物，植物死亡后继续推进，直到越界触发失败画面。

---


## 阶段 5：植物攻击 + 小推车

```
开始阶段 5：植物战斗逻辑 + 小推车。
任务：
1. 向日葵（SPEC §5.6）：
   - 每 15 秒在脚下生成一颗阳光
   - 阳光从向日葵 (x, y) 生成，下落 (5s 动画) 或者直接显示，8s 不点击消失
   - 视觉提示：向日葵产光时短暂泛黄（300ms 黄色遮罩）
2. 豌豆射手（SPEC §5.6 + initPeaShooter）：
   - 检测同行右侧是否有僵尸（zombieCount > 0）
   - 有僵尸时切到 shootingPeaShooter.gif，无则用 peaShooter.gif
   - 发射条件：射击动画第 13 帧（用 currentframe 事件，gif 12 帧的话用第 N-1 帧）
     如果难判帧，简化为每 1.5s 发射一次（仅当有僵尸时）
   - 发射点：植物 x+width，y+height*0.12
   - 豌豆 pea.png：横向匀速 0.3 px/ms，到右边界自动销毁
   - 命中检测：豌豆 x+width 进入 [zombie.x+0.3w, zombie.x+w] 时
     扣血 1、闪烁、销毁自身、播 splat0/1/2.wav 随机
     铁桶僵尸命中改播 shieldHit0/1.wav
3. 寒冰射手：继承豌豆射手
   - 弹道改 snowPea.png
   - 命中后僵尸调用 decelerate()：速度 ÷2、攻速 ÷2、动画速度 ÷2，10s 后恢复
   - 减速触发时播 frozen.wav
   - 重复命中刷新计时器，不叠加
4. 双发射手：继承豌豆射手
   - 一次发射 2 颗豌豆，第二颗 x 错开一个 peaHeight（约 60px）
   - 视觉用 repeater.gif / shootingRepeater.gif
5. 坚果：仅承伤，HP=65（其它植物 HP 都是 5）
   - 啃食时正常掉血即可，不做表情变化
6. 土豆雷（SPEC §5.6）：
   - 种下后 15s 部署期，期间显示 initializingPotatoMine.png
   - 部署完毕 → 播 risingPotatoMine.gif → 切到 potatoMine.gif，标记 ready=true
   - ready 状态下，僵尸进入植物 [x, x+w] 时立即爆炸
   - 爆炸：销毁该格内所有僵尸（同行内 x 在 [mine.x, mine.x+w] 的）
   - 爆炸视觉：mashedPotato.png 显示 1s 后销毁
   - 屏幕抖动 200ms，播 potatoMine.wav
7. 小推车（SPEC §5.11）：
   - 进游戏时每行最左生成一辆 cart.gif（85×70）
   - 僵尸越过 cart.x + cart.width 时启动
   - 启动后向右匀速 3s 横移到 image.width - rightMargin
   - 途中碰到的同行所有僵尸立即 die()
   - 播 lawnMower.wav，移动结束 destroy
阶段约束：
- 不做巨潮
- 不做胜利条件（下一阶段加）
完成后让我看：种向日葵会产光 → 种豌豆射手能打死僵尸 → 寒冰减速 → 土豆雷炸团 → 推车救场。
```

**验证**：六种植物都能正常工作，能用豌豆射手在前期撑场，土豆雷应付高 HP 僵尸，推车作为最后防线。

---


## 阶段 6：胜利条件 + UI 暂停 + 收尾

```
开始阶段 6：胜利条件 + 暂停菜单。
任务：
1. 胜利条件（demo 自定）：
   - 累计击杀 20 只僵尸 → 触发胜利
   - 胜利显示一个简单文字面板 "VICTORY!" + 击杀数 + "返回主菜单" 按钮
   - 5s 后或点击按钮回到 MenuScene
   - 不做 PopCap 那种花哨胜利动画
2. 击杀计数：
   - 顶部种子栏右侧显示 "击杀: X / 20"
   - 用一个简单 Text 即可，Phaser 默认字体
3. 菜单按钮 + 暂停（SPEC §5.4）：
   - 右上角放 button.png + 文字 "菜单"
   - 点击或按 ESC：进入暂停状态 GameScene.paused = true
   - 弹出 MenuDialog（用 optionsMenuBackground.png 做背景）
   - 两个按钮：button.png 文字"主菜单" / optionsMenuButton.png 文字"返回游戏"
   - 暂停状态下：所有 Tweens、计时器、僵尸/植物动画都停
   - 用一个 GameScene 级的事件总线管理 paused 状态
4. 音效统一：
   - 加 chooseYourSeeds.flac 当 GameScene 加载时背景音乐
   - 战斗开始（Ready/Set/Plant 结束后）切到 grassWalk.flac
   - 主菜单时 crazyDave.flac
   - 失败/胜利后回主菜单切回 crazyDave.flac
   - 用一个简单的 SoundManager 类，loop=true，volume=0.6
5. 已知坑修复：
   - 检查所有 Tween/Timer 是否都响应 paused 状态，不响应的修掉
   - 确保 zombieWon.png 显示时不会再有新僵尸或新阳光生成
   - 失败/胜利返回菜单后再次进入，状态完全干净（没有残留僵尸/阳光/植物）
完成后让我从头通玩一次：能赢、能输、能暂停、能回主菜单再开。
```

**验证**：完整体验一遍——能种、能打赢、能输、能暂停、能重开。

---


## 阶段 7：抛光

```
开始阶段 7：可选抛光。
如果时间允许，做以下任意几项（按你判断的优先级）：
1. 巨潮提示：每 60 秒一次显示 hugeWave.png（缩放动画，3s 后消失），
   伴随 hugeWave.wav + siren.wav，期间出怪间隔 1000ms 持续 20s
2. 站立装饰僵尸：开场动画的僵尸阵地展示阶段，右侧随机生成 9 只 standing 僵尸
3. 主菜单的 risingZombieHand 进场动画
4. Z 轴层级：阴影 < 死亡僵尸 < 植物 < 行走僵尸 < UI < 暂停遮罩
5. 视觉细节：植物 hover 时光标变手型、铲子模式光标变铲子
```