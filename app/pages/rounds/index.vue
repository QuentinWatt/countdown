<template>
  <section class="hub">
    <p class="eyebrow">Studio floor</p>
    <h1>Ready for the next round?</h1>
    <p class="copy">
      Start a letters or numbers round. Past rounds stay in the sidebar so you can jump back.
    </p>
    <button type="button" class="start-round" @click="game.openNewRoundModal()">
      Start a new round
    </button>
  </section>
</template>

<script setup lang="ts">
import { useGameStore } from '~/stores/game'

const game = useGameStore()
</script>

<style scoped>
.hub {
  min-height: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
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
  font-size: clamp(1.8rem, 4vw, 2.6rem);
}

.copy {
  margin: 0;
  max-width: 28rem;
  color: var(--studio-cream);
}

.start-round {
  margin-top: 0.4rem;
  appearance: none;
  border: none;
  cursor: pointer;
  padding: 0.9rem 2.2rem;
  border-radius: 999px;
  font-size: 1.05rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--studio-navy);
  background: linear-gradient(180deg, #ffe58a, var(--studio-gold) 55%, #c9a22a);
}
</style>
