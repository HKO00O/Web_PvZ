<script setup lang="ts">
import { onMounted } from 'vue'
import { SCENE } from '@/game/Config'
import { audio } from '@/game/audio/AudioManager'

const emit = defineEmits<{ restart: [] }>()

onMounted(() => {
  setTimeout(() => audio.play('scream'), 250)
})

function onRestart() {
  emit('restart')
}
</script>

<template>
  <div class="lose-overlay">
    <img class="zombie-won" :src="SCENE.zombieWon" alt="" />
    <button class="retry" @click="onRestart">再来一局</button>
  </div>
</template>

<style lang="less" scoped>
@import '@/assets/variables.less';

.lose-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: @z-modal;
  animation: fadein 0.6s ease;
}
.zombie-won {
  width: 513px;
  height: 380px;
  animation: pop 0.6s cubic-bezier(.3,1.6,.5,1);
}
.retry {
  margin-top: 20px;
  padding: 8px 22px;
  background: #5a3a17;
  color: #fff;
  border: 2px solid #cba26d;
  border-radius: 6px;
  font-weight: 700;
  font-size: 16px;
  cursor: pointer;
  text-shadow: @text-shadow;

  &:hover {
    background: #6b471c;
  }
}
@keyframes pop {
  from { transform: scale(0.2); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}
@keyframes fadein {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>
