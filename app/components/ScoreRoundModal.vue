<template>
  <Teleport to="body">
    <div
      v-if="game.scoreRoundModalOpen && round"
      class="overlay"
      @click.self="game.closeScoreRoundModal()"
    >
      <div
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="score-round-title"
      >
        <h2 id="score-round-title">Who won?</h2>
        <div class="choices">
          <button
            v-for="team in game.teams"
            :key="team.id"
            type="button"
            class="choice"
            :class="{ selected: !isDraw && winnerId === team.id }"
            @click="pickWinner(team.id)"
          >
            {{ team.name }}
          </button>
          <button
            type="button"
            class="choice draw"
            :class="{ selected: isDraw }"
            @click="pickDraw"
          >
            Draw
          </button>
        </div>

        <label v-if="round.type === 'letters'" class="field">
          Best word length
          <input
            v-model.number="wordLength"
            type="number"
            min="1"
            max="9"
            step="1"
          />
          <span class="preview">{{ preview }}</span>
        </label>
        <label v-else class="field">
          Points
          <input v-model.number="points" type="number" min="1" step="1" />
        </label>

        <div class="actions">
          <button type="button" class="submit" :disabled="!canSubmit" @click="submit">
            Award points
          </button>
          <button type="button" class="cancel" @click="game.closeScoreRoundModal()">
            Cancel
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { lettersPoints } from '~/utils/letters'
import { useGameStore } from '~/stores/game'

const game = useGameStore()
const round = computed(() => game.currentRound)
const winnerId = ref<string | null>(null)
const isDraw = ref(false)
const wordLength = ref(5)
const points = ref(10)

const preview = computed(() => {
  const length = Number(wordLength.value)
  if (!Number.isInteger(length) || length < 1 || length > 9) {
    return 'Enter 1–9 letters'
  }
  const awarded = lettersPoints(length)
  if (isDraw.value) {
    return `${length} letters = ${awarded} points each`
  }
  return `${length} letters = ${awarded} points`
})

const canSubmit = computed(() => {
  if (!round.value) {
    return false
  }
  if (!isDraw.value && !winnerId.value) {
    return false
  }
  if (round.value.type === 'letters') {
    const length = Number(wordLength.value)
    return Number.isInteger(length) && length >= 1 && length <= 9
  }
  const value = Number(points.value)
  return Number.isInteger(value) && value >= 1
})

function pickWinner(id: string) {
  isDraw.value = false
  winnerId.value = id
}

function pickDraw() {
  isDraw.value = true
  winnerId.value = null
}

async function submit() {
  const current = round.value
  if (!current || !canSubmit.value) {
    return
  }
  game.completeRound({
    roundId: current.id,
    isDraw: isDraw.value,
    winnerTeamId: winnerId.value,
    wordLength: current.type === 'letters' ? Number(wordLength.value) : undefined,
    points: current.type === 'numbers' ? Number(points.value) : undefined,
  })
  await navigateTo('/rounds')
}

watch(
  () => game.scoreRoundModalOpen,
  (open) => {
    if (open) {
      winnerId.value = null
      isDraw.value = false
      wordLength.value = 5
      points.value = 10
    }
  },
)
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
  margin: 0 0 1rem;
}

.choices {
  display: grid;
  gap: 0.55rem;
}

.choice {
  appearance: none;
  border: 2px solid #7aa4ff;
  background: var(--studio-tile);
  color: var(--studio-white);
  cursor: pointer;
  padding: 0.85rem 0.5rem;
  border-radius: 0.75rem;
  font-weight: 800;
}

.choice.selected {
  border-color: var(--studio-gold);
  background: var(--studio-blue-bright);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin: 1rem 0 0.5rem;
  text-align: left;
  font-size: 0.8rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--studio-gold);
}

input {
  appearance: none;
  border: 2px solid #7aa4ff;
  border-radius: 0.55rem;
  background: var(--studio-navy);
  color: var(--studio-white);
  padding: 0.65rem 0.75rem;
  font-size: 1.1rem;
}

.preview {
  text-transform: none;
  letter-spacing: 0;
  color: var(--studio-cream);
  font-size: 0.9rem;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin-top: 0.85rem;
}

.submit {
  appearance: none;
  border: none;
  cursor: pointer;
  padding: 0.85rem 1rem;
  border-radius: 999px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--studio-navy);
  background: linear-gradient(180deg, #ffe58a, var(--studio-gold) 55%, #c9a22a);
}

.submit:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.cancel {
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
