<template>
  <Teleport to="body">
    <div
      v-if="game.newRoundModalOpen"
      class="overlay"
      @click.self="game.closeNewRoundModal()"
    >
      <div
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-round-title"
        @keydown.esc="game.closeNewRoundModal()"
      >
        <h2 id="new-round-title">Start a new round</h2>
        <p>Letters or numbers?</p>
        <div class="choices">
          <button type="button" class="choice" @click="choose('letters')">
            Letters
          </button>
          <button type="button" class="choice" @click="choose('numbers')">
            Numbers
          </button>
        </div>
        <button type="button" class="cancel" @click="game.closeNewRoundModal()">
          Cancel
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { useGameStore, type RoundType } from '~/stores/game'

const game = useGameStore()

async function choose(type: RoundType) {
  const round = game.createRound(type)
  await navigateTo(`/rounds/${round.id}`)
}
</script>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(4, 10, 32, 0.72);
  display: grid;
  place-items: center;
  z-index: 40;
  padding: 1rem;
}

.dialog {
  width: min(28rem, 100%);
  background: linear-gradient(180deg, var(--studio-blue) 0%, var(--studio-navy-mid) 100%);
  border: 2px solid #7aa4ff;
  border-radius: 1rem;
  padding: 1.6rem 1.4rem 1.2rem;
  text-align: center;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}

h2 {
  margin: 0 0 0.4rem;
}

p {
  margin: 0 0 1.2rem;
  color: var(--studio-cream);
}

.choices {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.choice {
  appearance: none;
  border: 2px solid #7aa4ff;
  background: var(--studio-tile);
  color: var(--studio-white);
  cursor: pointer;
  padding: 1.1rem 0.5rem;
  border-radius: 0.75rem;
  font-size: 1.1rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.choice:hover {
  background: var(--studio-blue-bright);
}

.cancel {
  margin-top: 1rem;
  appearance: none;
  border: none;
  background: transparent;
  color: var(--studio-cream);
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 0.8rem;
}
</style>
