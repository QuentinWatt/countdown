<template>
  <Teleport to="body">
    <div
      v-if="game.endRoundConfirmOpen"
      class="overlay"
      @click.self="game.closeEndRoundConfirm()"
    >
      <div
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="end-round-title"
      >
        <h2 id="end-round-title">End this round?</h2>
        <p>Are you sure?</p>
        <div class="choices">
          <button type="button" class="choice confirm" @click="confirm">
            Yes, end round
          </button>
          <button type="button" class="choice" @click="game.closeEndRoundConfirm()">
            Cancel
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { useGameStore } from '~/stores/game'

const game = useGameStore()

async function confirm() {
  const round = game.currentRound
  if (round?.type === 'letters') {
    game.ensureTeamWordSlots(round.id)
    game.completeRound({ roundId: round.id })
    await navigateTo('/rounds')
    return
  }
  if (round?.type === 'numbers') {
    game.ensureTeamTotalSlots(round.id)
    game.completeRound({ roundId: round.id })
    await navigateTo('/rounds')
    return
  }
  game.openScoreRoundModal()
}
</script>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(4, 10, 32, 0.72);
  display: grid;
  place-items: center;
  z-index: 50;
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
  font-size: 0.95rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.choice.confirm {
  border-color: var(--studio-gold);
  color: var(--studio-navy);
  background: linear-gradient(180deg, #ffe58a, var(--studio-gold) 55%, #c9a22a);
}

.choice:hover {
  filter: brightness(1.06);
}
</style>
