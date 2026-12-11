<template>
  <section class="setup">
    <p class="eyebrow">Before the clock</p>
    <h1>Name the teams</h1>
    <p class="copy">Two teams. One dictionary. Thirty seconds.</p>
    <form class="form" @submit.prevent="begin">
      <label>
        Team 1
        <input v-model="nameA" type="text" name="team-a" maxlength="40" autocomplete="off" />
      </label>
      <label>
        Team 2
        <input v-model="nameB" type="text" name="team-b" maxlength="40" autocomplete="off" />
      </label>
      <button type="submit" class="begin" :disabled="!canBegin">Begin game</button>
    </form>
  </section>
</template>

<script setup lang="ts">
import { useGameStore } from '~/stores/game'

const game = useGameStore()
const nameA = ref(game.teams[0]?.name ?? '')
const nameB = ref(game.teams[1]?.name ?? '')

const canBegin = computed(
  () => nameA.value.trim().length > 0 && nameB.value.trim().length > 0,
)

async function begin() {
  if (!canBegin.value) {
    return
  }
  game.setTeams(nameA.value, nameB.value)
  await navigateTo('/rounds')
}
</script>

<style scoped>
.setup {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.85rem;
  padding: 2rem 1.25rem;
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
  margin: 0 0 0.5rem;
  color: var(--studio-cream);
}

.form {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  width: min(22rem, 100%);
  text-align: left;
}

label {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.8rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--studio-gold);
}

input {
  appearance: none;
  border: 2px solid #7aa4ff;
  border-radius: 0.55rem;
  background: var(--studio-navy-mid);
  color: var(--studio-white);
  padding: 0.75rem 0.85rem;
  font-size: 1.05rem;
  letter-spacing: 0;
  text-transform: none;
}

.begin {
  margin-top: 0.4rem;
  appearance: none;
  border: none;
  cursor: pointer;
  padding: 0.9rem 1.2rem;
  border-radius: 999px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--studio-navy);
  background: linear-gradient(180deg, #ffe58a, var(--studio-gold) 55%, #c9a22a);
}

.begin:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
