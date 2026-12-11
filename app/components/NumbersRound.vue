<script setup lang="ts">
import { useGameStore, type NumbersRound } from '~/stores/game'

defineProps<{
  round: NumbersRound
}>()

const game = useGameStore()
</script>

<template>
  <section class="board">
    <p class="eyebrow">Numbers round</p>
    <h1>Numbers</h1>
    <p class="copy">Number tiles and the target come next. This round is stored in the sidebar.</p>
    <button
      v-if="!round.completed"
      type="button"
      class="end-round"
      @click="game.openEndRoundConfirm()"
    >
      End round
    </button>
  </section>
</template>

<style scoped>
.board {
  min-height: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 2rem;
  text-align: center;
}

.eyebrow {
  margin: 0;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  font-size: 0.75rem;
  color: var(--studio-gold);
}

h1 {
  margin: 0;
}

.copy {
  margin: 0;
  max-width: 28rem;
  color: var(--studio-cream);
}

.end-round {
  margin-top: 0.5rem;
  appearance: none;
  border: 2px solid var(--studio-gold);
  background: transparent;
  color: var(--studio-cream);
  cursor: pointer;
  padding: 0.85rem 1.4rem;
  border-radius: 999px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.end-round:hover {
  background: rgba(232, 197, 71, 0.12);
}
</style>
