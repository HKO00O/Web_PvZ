<script setup lang="ts">
import { SCENE, SEED_ORDER, type PlantKind } from '@/game/Config'
import { useGameStore } from '@/stores/gameStore'
import { audio } from '@/game/audio/AudioManager'
import SeedCard from './SeedCard.vue'

const store = useGameStore()

function onPick(kind: PlantKind) {
  if (store.selectedSeed === kind) {
    store.selectSeed(null)
  } else {
    audio.play('seedLift')
    store.selectSeed(kind)
  }
}
</script>

<template>
  <div class="seedbank">
    <img class="bg" :src="SCENE.seedBank" alt="" />
    <div class="sun-counter">
      <span class="sun-num">{{ store.sun }}</span>
    </div>
    <div class="cards">
      <SeedCard
        v-for="k in SEED_ORDER"
        :key="k"
        :kind="k"
        @pick="onPick"
      />
    </div>
  </div>
</template>

<style lang="less" scoped>
@import '@/assets/variables.less';

.seedbank {
  position: absolute;
  left: 60px;
  top: 0;
  width: 446px;
  height: 87px;
  pointer-events: auto;
  z-index: @z-hud;

  .bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .sun-counter {
    position: absolute;
    left: 16px;
    bottom: 4px;
    width: 64px;
    height: 22px;
    display: flex;
    justify-content: center;
    align-items: center;
    .sun-num {
      color: #1d1d1d;
      font-weight: 800;
      font-size: 16px;
    }
  }
  .cards {
    position: absolute;
    left: 90px;
    top: 8px;
    display: flex;
    height: 75px;
    align-items: center;
  }
}
</style>
