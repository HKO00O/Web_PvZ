<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { SCENE, READY_FRAME_MS } from '@/game/Config'
import { audio } from '@/game/audio/AudioManager'

const emit = defineEmits<{ done: [] }>()
const step = ref<0 | 1 | 2 | 3>(1)

onMounted(() => {
  audio.play('readySetPlant')
  setTimeout(() => { step.value = 2 }, READY_FRAME_MS)
  setTimeout(() => { step.value = 3 }, READY_FRAME_MS * 2)
  setTimeout(() => {
    step.value = 0
    emit('done')
  }, READY_FRAME_MS * 3)
})

const SRC = [SCENE.startReady, SCENE.startSet, SCENE.startPlant]
</script>

<template>
  <div v-if="step > 0" class="rsp">
    <img :key="step" :src="SRC[step - 1]" alt="" />
  </div>
</template>

<style lang="less" scoped>
@import '@/assets/variables.less';

.rsp {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: @z-banner;
  pointer-events: none;
  img {
    width: 210px;
    height: 99px;
    animation: rsp 0.7s ease forwards;
  }
}
@keyframes rsp {
  0% { transform: scale(0.4); opacity: 0; }
  20% { transform: scale(1.1); opacity: 1; }
  60% { transform: scale(1); opacity: 1; }
  100% { transform: scale(1.05); opacity: 0; }
}
</style>
