<template>
  <header class="scoreboard" aria-label="Scores">
    <div
      v-for="(team, index) in game.teams"
      :key="team.id"
      class="team"
      :class="index === 0 ? 'left' : 'right'"
    >
      <span class="name">{{ team.name }}</span>
      <strong class="score">{{ team.score }}</strong>
    </div>
  </header>
</template>

<script setup lang="ts">
import { useGameStore } from '~/stores/game'

const game = useGameStore()
</script>

<style scoped>
.scoreboard {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
  padding: 0.7rem 1.25rem;
  background: linear-gradient(180deg, #163a9c 0%, #10265c 100%);
  border-bottom: 2px solid var(--studio-gold);
}

.team {
  display: flex;
  align-items: baseline;
  gap: 0.85rem;
  min-width: 0;
}

.team.left {
  justify-content: flex-start;
}

.team.right {
  justify-content: flex-end;
  text-align: right;
}

.team.right .name {
  order: 2;
}

.name {
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-size: clamp(0.85rem, 2vw, 1.15rem);
  font-weight: 800;
  color: var(--studio-gold);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.score {
  font-size: clamp(1.6rem, 4vw, 2.4rem);
  font-weight: 800;
  line-height: 1;
  color: var(--studio-white);
  font-variant-numeric: tabular-nums;
}
</style>
