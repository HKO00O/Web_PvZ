<script setup lang="ts">
import { useGameStore } from '@/stores/gameStore'
import LoadingView from '@/views/LoadingView.vue'
import GameView from '@/views/GameView.vue'

const store = useGameStore()
</script>

<template>
  <div class="stage-frame">
    <div class="stage">
      <LoadingView v-if="store.screen === 'loading'" />
      <GameView v-else />
    </div>
  </div>
</template>
