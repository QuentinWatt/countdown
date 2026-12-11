<template>
  <p v-if="!round" class="missing">That round is not in this game.</p>
  <LettersRound v-else-if="round.type === 'letters'" :round="round" />
  <NumbersRound v-else :round="round" />
</template>

<script setup lang="ts">
import { useGameStore } from '~/stores/game'

const route = useRoute()
const game = useGameStore()

const round = computed(() =>
  game.rounds.find((item) => item.id === route.params.id) ?? null,
)

watch(
  () => route.params.id,
  (id) => {
    game.setCurrentRound(typeof id === 'string' ? id : null)
  },
  { immediate: true },
)
</script>

<style scoped>
.missing {
  min-height: 100vh;
  display: grid;
  place-items: center;
  color: var(--studio-cream);
  padding: 2rem;
}
</style>
