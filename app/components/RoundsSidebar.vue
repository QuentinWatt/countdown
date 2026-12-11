<template>
  <aside class="sidebar">
    <NuxtLink to="/" class="brand">Countdown</NuxtLink>
    <NuxtLink to="/rounds" class="hub" :class="{ 'is-active': route.path === '/rounds' }">
      Rounds
    </NuxtLink>
    <p class="label">Score</p>
    <ul class="scores">
      <li v-for="team in game.teams" :key="team.id">
        <span>{{ team.name }}</span>
        <strong>{{ team.score }}</strong>
      </li>
    </ul>
    <p class="label">This game</p>
    <nav class="list" aria-label="Rounds">
      <p v-if="!game.rounds.length" class="empty">No rounds yet.</p>
      <NuxtLink
        v-for="(round, index) in game.rounds"
        :key="round.id"
        :to="`/rounds/${round.id}`"
        class="round-link"
        active-class="is-active"
      >
        <span class="round-index">{{ index + 1 }}</span>
        <span class="round-meta">
          <span class="round-type">{{ round.type }}</span>
          <span class="round-detail">{{ roundSummary(round) }}</span>
        </span>
      </NuxtLink>
    </nav>
    <button type="button" class="new" @click="game.openNewRoundModal()">
      New round
    </button>
  </aside>
</template>

<script setup lang="ts">
import { useGameStore, type GameRound } from '~/stores/game'

const game = useGameStore()
const route = useRoute()

function roundSummary(round: GameRound): string {
  if (!round.completed) {
    return round.type === 'letters'
      ? `${round.letters.length}/9 letters`
      : 'In play'
  }
  const words = round.teamWords
    .map((entry) => entry.word)
    .filter(Boolean)
    .join(' / ')
  const wordBit = words ? ` · ${words}` : ''
  if (round.isDraw) {
    return `Draw · ${round.points} each${wordBit}`
  }
  const winner = game.teams.find((team) => team.id === round.winnerTeamId)
  return `${winner?.name ?? 'Winner'} · ${round.points}${wordBit}`
}
</script>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.25rem 1rem;
  background: linear-gradient(180deg, #10265c 0%, #081433 100%);
  border-right: 1px solid #2a4a96;
  min-height: 100vh;
}

.brand {
  color: var(--studio-gold);
  text-decoration: none;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  font-size: 0.95rem;
}

.hub,
.round-link {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  text-decoration: none;
  color: var(--studio-cream);
  border-radius: 0.55rem;
  padding: 0.55rem 0.65rem;
}

.hub.is-active,
.round-link.is-active {
  background: var(--studio-blue);
  color: var(--studio-white);
}

.label {
  margin: 0.75rem 0 0;
  font-size: 0.68rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--studio-gold);
}

.list {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  flex: 1;
}

.scores {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.scores li {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.35rem 0.45rem;
  border-radius: 0.45rem;
  background: rgba(26, 77, 179, 0.35);
  color: var(--studio-white);
}

.empty {
  margin: 0;
  font-size: 0.85rem;
  color: #9bb3e0;
}

.round-index {
  width: 1.6rem;
  height: 1.6rem;
  display: grid;
  place-items: center;
  border-radius: 999px;
  background: var(--studio-tile);
  font-size: 0.75rem;
  font-weight: 700;
}

.round-meta {
  display: flex;
  flex-direction: column;
}

.round-type {
  text-transform: capitalize;
  font-weight: 700;
}

.round-detail {
  font-size: 0.75rem;
  color: #c9d7f5;
}

.new {
  appearance: none;
  border: none;
  cursor: pointer;
  padding: 0.7rem 0.9rem;
  border-radius: 999px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--studio-navy);
  background: linear-gradient(180deg, #ffe58a, var(--studio-gold) 55%, #c9a22a);
}
</style>
