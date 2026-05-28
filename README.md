# OGPvZ — 植物大战僵尸（Web 端无限挑战）

把 [PvZ/plantsVsZombies/](../PvZ/plantsVsZombies/)（Qt/QML 版）忠实移植到浏览器，核心玩法是**单关无限模式**：波次制 + 难度递增 + 每 10 波一次巨潮。

## 技术栈

Vue 3 · TypeScript · Vite · LESS · Pinia · Canvas

## 资源

`public/res` 是指向 `../PvZ/plantsVsZombies/res` 的软链。所有图片、音效、音乐均通过 `/res/...` 直接访问，dev / build 行为一致。

## 启动

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # 类型检查 + 打包
npm run preview      # 预览生产构建
```

## 操作

- 点击种子卡 → 在 5×9 网格内挑格子点击种植
- 点击铲子 → 切换铲除模式 → 点击植物移除
- 点击落下的阳光收集（每个 +25）
- `Esc` 暂停 / 恢复
- 点击右上角"菜单"打开暂停面板（继续 / 重新开始 / 返回封面）

## 玩法节奏

- 起始阳光 5000（与原版 demo 设置一致）
- 自然阳光 6.5s 一颗，向日葵 15s 产一颗
- 第 1..4 波仅普通僵尸；5..9 波加入路障；10 波起加入铁桶
- 每 10 波触发巨潮：出怪间隔 1s、数量翻倍、末尾追加旗帜僵尸
- 僵尸 HP 每波 ×1.05，无上限

## 目录

```
src/
├─ views/        LoadingView, GameView
├─ components/   GameCanvas, SeedBank, SeedCard, ShovelBank, HUD,
│                ReadySetPlant, HugeWaveBanner, PauseMenu, LoseScreen
├─ stores/       gameStore.ts（单一 Pinia store）
├─ game/         纯 TS 游戏逻辑（不依赖 Vue）
│  ├─ GameLoop.ts  GameClock.ts  Config.ts  Grid.ts  Random.ts
│  ├─ entities/   Plant Zombie Pea Sunlight Cart
│  ├─ systems/    Spawn Wave Collision Shooting Planting Sunlight Cart PotatoMine WinLose
│  ├─ render/     Renderer.ts SpriteCache.ts
│  └─ audio/      AudioManager.ts SfxGroups.ts
└─ utils/        preload.ts
```

## 实现说明

- Canvas 负责**所有渲染**：草坪 → 推车 → 植物静帧 → 僵尸（按 y 排序）→ 豌豆 → 阳光。
- DOM 仅承载 HUD、Loading 页、Banner、Modal。
- 游戏内时间走 `GameClock`：暂停时不累加 `gameTime`，所有计时均按 `gameTime` 比较，与原版 `SuspendableTimer` 等价。
- 减速 `decelerate()`：速度 ÷2、攻速 ÷2，10s 后恢复（与原版一致）。
- 失败：僵尸 `x + w < LEFT_MARGIN` 触发，弹出 `zombieWon` 缩放出现 + 尖叫音。
