<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useGameStore } from '@/stores/gameStore'
import { SCENE } from '@/game/Config'
import { preloadAll } from '@/utils/preload'
import { audio } from '@/game/audio/AudioManager'

const store = useGameStore()
const phase = ref<'logo-fadein' | 'logo-fadeout' | 'title'>('logo-fadein')
const progress = ref(0)
const ready = ref(false)

onMounted(async () => {
  // 2s 淡入 → 2s 淡出
  setTimeout(() => { phase.value = 'logo-fadeout' }, 2000)
  setTimeout(() => { phase.value = 'title' }, 4000)

  // 与动画并行启动预加载
  await preloadAll(p => {
    progress.value = Math.round((p.loaded / p.total) * 100)
  })
  audio.warmup()
  // 至少要等到 title 阶段，才允许点击进入
  ready.value = true
})

function onClickLoadBar() {
  if (!ready.value) return
  // 用户手势：在此处启动 BGM 解锁 autoplay
  audio.startBgm('grassWalk')
  audio.play('readySetPlant')
  store.setScreen('playing')
}
</script>

<template>
  <div class="loading">
    <transition name="fade">
      <img
        v-if="phase === 'logo-fadein' || phase === 'logo-fadeout'"
        class="full"
        :class="{ fadein: phase === 'logo-fadein', fadeout: phase === 'logo-fadeout' }"
        :src="SCENE.popCapLogo"
        alt="logo"
      />
    </transition>
    <template v-if="phase === 'title'">
      <img class="full" :src="SCENE.titleScreen" alt="title" />
      <div class="loadbar-wrap" @click="onClickLoadBar">
        <img :src="SCENE.loadBar" alt="loadbar" />
        <div class="progress" :style="{ width: progress + '%' }"></div>
        <div class="hint" v-if="ready">点击进入</div>
        <div class="hint dim" v-else>{{ progress }}%</div>
      </div>
    </template>
  </div>
</template>

<style lang="less" scoped>
@import '@/assets/variables.less';

.loading {
  position: relative;
  width: @game-w;
  height: @game-h;
  background: #000;
  overflow: hidden;
}

.full {
  position: absolute;
  inset: 0;
  width: @game-w;
  height: @game-h;
  object-fit: cover;
}

.fadein { animation: fadein 2s ease forwards; }
.fadeout { animation: fadeout 2s ease forwards; }
@keyframes fadein { from { opacity: 0 } to { opacity: 1 } }
@keyframes fadeout { from { opacity: 1 } to { opacity: 0 } }

.loadbar-wrap {
  position: absolute;
  left: 50%;
  bottom: 80px;
  width: 332px;
  height: 94px;
  transform: translateX(-50%);
  cursor: pointer;

  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .progress {
    position: absolute;
    left: 26px;
    top: 36px;
    height: 22px;
    background: linear-gradient(180deg, #ff6a00, #ffaa00);
    border-radius: 6px;
    transition: width 0.2s linear;
    max-width: calc(100% - 50px);
  }
  .hint {
    position: absolute;
    left: 0;
    right: 0;
    bottom: -28px;
    text-align: center;
    color: @text-light;
    text-shadow: @text-shadow;
    font-weight: 700;
    letter-spacing: 2px;
  }
  .hint.dim { opacity: 0.7 }
}
</style>
