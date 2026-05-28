<script setup lang="ts">
import { computed } from 'vue'
import { PLANT_SPECS, type PlantKind } from '@/game/Config'
import { useGameStore } from '@/stores/gameStore'

const props = defineProps<{ kind: PlantKind }>()
const emit = defineEmits<{ pick: [PlantKind] }>()

const store = useGameStore()
const spec = computed(() => PLANT_SPECS[props.kind])
const cdProgress = computed(() => store.seedCooldowns[props.kind])
const onCd = computed(() => cdProgress.value < 1)
const noSun = computed(() => store.sun < spec.value.cost)
const selected = computed(() => store.selectedSeed === props.kind)
const disabled = computed(() => onCd.value || noSun.value)

function onClick() {
  if (disabled.value) return
  emit('pick', props.kind)
}
</script>

<template>
  <div class="seed" :class="{ selected, disabled }" @click="onClick">
    <img class="icon" :src="spec.seedIcon" alt="" />
    <div class="cost">{{ spec.cost }}</div>
    <!-- 冷却灰罩：从满高度→0（与原版 deepCurtain 一致） -->
    <div
      v-if="onCd"
      class="cooldown"
      :style="{ height: ((1 - cdProgress) * 100) + '%' }"
    ></div>
    <!-- 阳光不足时的常态半透灰罩 -->
    <div v-else-if="noSun" class="curtain"></div>
  </div>
</template>

<style lang="less" scoped>
@import '@/assets/variables.less';

.seed {
  position: relative;
  width: 50px;
  height: 70px;
  margin: 0 2px;
  border-radius: 4px;
  overflow: hidden;
  cursor: pointer;
  background: #5a3a17;
  border: 2px solid #cba26d;
  box-shadow: inset 0 -2px 0 #00000033;
  transition: transform 0.15s;

  .icon {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .cost {
    position: absolute;
    bottom: 1px;
    right: 4px;
    color: #fff;
    text-shadow: 0 0 2px #000, 0 0 4px #000;
    font-size: 13px;
    font-weight: 700;
    z-index: 2;
  }
  .cooldown,
  .curtain {
    position: absolute;
    left: 0;
    right: 0;
    background: rgba(0, 0, 0, 0.55);
    pointer-events: none;
    z-index: 1;
  }
  .cooldown {
    top: 0;
  }
  .curtain {
    inset: 0;
    background: rgba(0, 0, 0, 0.45);
  }

  &.selected {
    transform: translateY(-3px);
    border-color: #ffd84a;
    box-shadow: 0 0 6px #ffd84a;
  }
  &.disabled {
    cursor: not-allowed;
  }
}
</style>
