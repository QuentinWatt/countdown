<template>
  <section class="board" :data-solver="round.solverStatus" :data-seconds="round.secondsLeft">
    <div class="play">
      <header class="header">
        <p class="eyebrow">Numbers round</p>
        <h1>Pick six numbers</h1>
      </header>

      <p v-if="round.target !== null" class="target" aria-label="Target">
        <span class="target-label">Target</span>
        <span class="target-value">{{ round.target }}</span>
      </p>

      <ol class="tiles" aria-label="Selected numbers">
        <li v-for="index in NUMBER_SLOTS" :key="index" class="tile">
          {{ round.numbers[index - 1] ?? '' }}
        </li>
      </ol>

      <p class="count">{{ round.numbers.length }} / {{ NUMBER_SLOTS }} · {{ splitLabel }}</p>
      <p class="rule">{{ NUMBER_SPLIT_RULE }}</p>

      <div v-if="!round.timerStarted" class="picks">
        <button
          type="button"
          class="pick"
          :disabled="!canPickSmall"
          @click="game.pickNumber(round.id, 'small')"
        >
          Small
        </button>
        <button
          type="button"
          class="pick"
          :disabled="!canPickLarge"
          @click="game.pickNumber(round.id, 'large')"
        >
          Large
        </button>
      </div>

      <p v-if="!round.timerStarted && round.numbers.length < NUMBER_SLOTS" class="hint">
        Select 6 numbers before the timer can begin.
      </p>
      <p v-else-if="!round.timerStarted && !canStartTimer" class="hint">
        Need six numbers and a target before the clock can start.
      </p>
      <p v-else-if="round.secondsLeft === 0 && round.solverStatus === 'error'" class="hint">
        Couldn’t fetch a solution.
      </p>

      <div
        v-if="round.secondsLeft === 0 && round.timerStarted"
        class="team-totals"
        aria-label="Team totals"
      >
        <label
          v-for="(team, index) in game.teams"
          :key="team.id"
          class="team-total"
          :class="[
            index === 0 ? 'left' : 'right',
            { invalid: totalError(team.id) },
          ]"
        >
          <span class="team-name">{{ team.name }}</span>
          <input
            :value="teamTotal(team.id)"
            type="text"
            inputmode="numeric"
            maxlength="6"
            autocomplete="off"
            :disabled="round.answersRevealed || round.completed"
            :aria-invalid="totalError(team.id) ? 'true' : 'false'"
            :aria-describedby="`total-preview-${team.id}`"
            @input="onTeamTotalInput(team.id, $event)"
          />
          <span :id="`total-preview-${team.id}`" class="total-preview">{{ totalPreview(team.id) }}</span>
        </label>
      </div>

      <div v-if="round.answersRevealed" class="solution" aria-label="Solution">
        <p class="solution-label">
          {{ round.solverExact ? 'Exact solution' : 'Closest solution' }}
          <template v-if="round.solverResult !== null"> · {{ round.solverResult }}</template>
        </p>
        <pre class="solution-working">{{ round.solverWorking }}</pre>
      </div>
    </div>

    <div class="clock-row">
      <div class="clock" :class="{ ticking: round.timerStarted }">
        {{ round.secondsLeft }}
      </div>
      <button
        v-if="!round.timerStarted"
        type="button"
        class="start-clock"
        :disabled="!canStartTimer"
        :title="clockHint"
        @click="game.startTimer(round.id)"
      >
        Start the clock
      </button>
      <button
        v-else-if="round.secondsLeft > 0"
        type="button"
        class="skip-timer"
        @click="game.expireTimer(round.id)"
      >
        Skip timer
      </button>
      <button
        v-else-if="round.secondsLeft === 0 && !round.answersRevealed && round.solverStatus !== 'error'"
        type="button"
        class="show-answers"
        :disabled="!canShowSolution"
        @click="game.revealAnswers(round.id)"
      >
        {{ round.solverStatus === 'ready' ? 'Show solution' : 'Looking up solution…' }}
      </button>
      <button
        v-else-if="round.secondsLeft === 0 && round.solverStatus === 'error'"
        type="button"
        class="try-again"
        @click="game.startNumbersSolve(round.id)"
      >
        Try again
      </button>
      <button
        v-if="canEndRound"
        type="button"
        class="end-round"
        @click="game.openEndRoundConfirm()"
      >
        End round
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  NUMBER_SLOTS,
  NUMBER_SPLIT_RULE,
  canPickNumberKind,
  countLarge,
  isPlayedTotalValid,
  isValidNumberSelection,
  numbersDistance,
  numbersPoints,
  parsePlayedTotal,
} from '~/utils/numbers'
import { useGameStore, type NumbersRound } from '~/stores/game'

const props = defineProps<{
  round: NumbersRound
}>()

const game = useGameStore()
let ticker: ReturnType<typeof setInterval> | null = null

const picking = computed(
  () => props.round.numbers.length < NUMBER_SLOTS && !props.round.timerStarted,
)

const bags = computed(() => ({
  smalls: props.round.smalls,
  larges: props.round.larges,
}))

const canPickSmall = computed(
  () => picking.value && canPickNumberKind(props.round.numbers, 'small', bags.value),
)

const canPickLarge = computed(
  () => picking.value && canPickNumberKind(props.round.numbers, 'large', bags.value),
)

const canStartTimer = computed(
  () =>
    !props.round.timerStarted
    && isValidNumberSelection(props.round.numbers)
    && props.round.target !== null,
)

const splitLabel = computed(() => {
  const larges = countLarge(props.round.numbers)
  const smalls = props.round.numbers.length - larges
  return `${smalls} small / ${larges} large`
})

const clockHint = computed(() =>
  canStartTimer.value
    ? 'Start the 30 second clock'
    : 'Pick 6 numbers, then start the clock',
)

const canShowSolution = computed(
  () =>
    props.round.solverStatus === 'ready'
    && Boolean(props.round.solverWorking)
    && game.teamTotalsReady(props.round.id),
)

const canEndRound = computed(
  () =>
    !props.round.completed
    && props.round.timerStarted
    && props.round.secondsLeft === 0
    && (props.round.answersRevealed || props.round.solverStatus === 'error')
    && game.teamTotalsReady(props.round.id),
)

function teamTotal(teamId: string) {
  return props.round.teamTotals.find((entry) => entry.teamId === teamId)?.total ?? ''
}

function totalError(teamId: string) {
  return isPlayedTotalValid(teamTotal(teamId)) ? '' : 'Enter a whole number'
}

function scoredTotals() {
  const target = props.round.target
  if (target === null) {
    return []
  }
  return game.teams.map((team) => {
    const total = parsePlayedTotal(teamTotal(team.id))
    const distance = total === null ? Number.POSITIVE_INFINITY : numbersDistance(total, target)
    return { teamId: team.id, total, distance }
  })
}

function totalPreview(teamId: string) {
  const error = totalError(teamId)
  if (error) {
    return error
  }
  const total = parsePlayedTotal(teamTotal(teamId))
  if (total === null) {
    return 'No total · 0 points'
  }
  if (props.round.target === null) {
    return String(total)
  }
  const distance = numbersDistance(total, props.round.target)
  const band = numbersPoints(distance)
  const scored = scoredTotals()
  const finite = scored.filter((entry) => Number.isFinite(entry.distance))
  const best = finite.length ? Math.min(...finite.map((entry) => entry.distance)) : Number.POSITIVE_INFINITY
  const points = Number.isFinite(best) ? numbersPoints(best) : 0
  const isClosest = points > 0 && distance === best
  const bandLabel = distance === 0 ? 'Exact' : `${distance} away`
  if (isClosest) {
    return `${bandLabel} · ${points} points`
  }
  if (band > 0) {
    return `${bandLabel} · 0 (not closest)`
  }
  return `${bandLabel} · 0 points`
}

function onTeamTotalInput(teamId: string, event: Event) {
  const input = event.target as HTMLInputElement
  game.setTeamTotal(props.round.id, teamId, input.value)
  input.value = teamTotal(teamId)
}

function clearTicker() {
  if (ticker) {
    clearInterval(ticker)
    ticker = null
  }
}

function startTicker() {
  clearTicker()
  ticker = setInterval(() => {
    game.tickTimer(props.round.id)
    if (props.round.secondsLeft <= 0) {
      clearTicker()
    }
  }, 1000)
}

watch(
  () => [props.round.id, props.round.timerStarted, props.round.secondsLeft] as const,
  ([, started, seconds]) => {
    if (started && seconds > 0 && !ticker) {
      startTicker()
    }
    if (!started || seconds <= 0) {
      clearTicker()
    }
  },
  { immediate: true },
)

onUnmounted(clearTicker)
</script>

<style scoped>
.board {
  min-height: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: space-between;
  gap: 1.1rem;
  padding: 1.5rem 1.25rem 1.25rem;
  text-align: center;
}

.play {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.1rem;
}

.header {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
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
  font-size: clamp(1.6rem, 4vw, 2.4rem);
}

.target {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  margin: 0;
}

.target-label {
  letter-spacing: 0.16em;
  text-transform: uppercase;
  font-size: 0.75rem;
  color: var(--studio-gold);
}

.target-value {
  min-width: 6.5rem;
  padding: 0.55rem 1rem;
  background: linear-gradient(180deg, #ffe58a, var(--studio-gold) 55%, #c9a22a);
  color: var(--studio-navy);
  border-radius: 0.45rem;
  box-shadow: 0 6px 0 #7a5d12;
  font-size: 2.2rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.tiles {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.45rem;
  margin: 0.5rem 0 0;
  padding: 0;
}

.tile {
  min-width: 3.4rem;
  height: 3.6rem;
  padding: 0 0.35rem;
  display: grid;
  place-items: center;
  background: linear-gradient(180deg, var(--studio-blue-bright), var(--studio-tile));
  border: 2px solid #7aa4ff;
  border-radius: 0.35rem;
  box-shadow: 0 6px 0 #081433;
  font-size: 1.45rem;
  font-weight: 700;
}

.count {
  margin: 0;
  color: var(--studio-cream);
}

.rule {
  margin: 0;
  max-width: 36rem;
  color: var(--studio-cream);
  font-size: 0.9rem;
  line-height: 1.4;
}

.picks {
  display: flex;
  gap: 0.75rem;
}

.pick,
.start-clock {
  appearance: none;
  border: 2px solid #7aa4ff;
  background: var(--studio-blue);
  color: var(--studio-white);
  cursor: pointer;
  padding: 0.85rem 1.4rem;
  border-radius: 999px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.pick:disabled,
.start-clock:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.pick:not(:disabled):hover,
.start-clock:not(:disabled):hover {
  background: var(--studio-blue-bright);
}

.clock-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  flex-shrink: 0;
  padding-top: 0.5rem;
}

.clock {
  width: 4.5rem;
  height: 4.5rem;
  border-radius: 50%;
  border: 6px solid #6b7fa8;
  display: grid;
  place-items: center;
  font-size: 1.4rem;
  font-weight: 800;
  color: #9bb3e0;
}

.clock.ticking {
  border-color: var(--studio-gold);
  color: var(--studio-cream);
}

.start-clock {
  border-color: var(--studio-gold);
  color: var(--studio-navy);
  background: linear-gradient(180deg, #ffe58a, var(--studio-gold) 55%, #c9a22a);
}

.start-clock:disabled {
  background: #4a5c86;
  border-color: #6b7fa8;
  color: #c9d7f5;
}

.show-answers,
.try-again {
  appearance: none;
  border: 2px solid var(--studio-gold);
  color: var(--studio-navy);
  cursor: pointer;
  padding: 0.85rem 1.4rem;
  border-radius: 999px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  background: linear-gradient(180deg, #ffe58a, var(--studio-gold) 55%, #c9a22a);
}

.show-answers:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.solution {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  width: min(36rem, 100%);
  text-align: left;
}

.solution-label {
  margin: 0;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  font-size: 0.75rem;
  color: var(--studio-gold);
  text-align: center;
}

.solution-working {
  margin: 0;
  padding: 0.9rem 1rem;
  background: #081433;
  border: 2px solid #7aa4ff;
  border-radius: 0.55rem;
  color: var(--studio-cream);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.95rem;
  line-height: 1.45;
  white-space: pre-wrap;
  overflow-x: auto;
}

.skip-timer,
.end-round {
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

.skip-timer:hover,
.end-round:hover {
  background: rgba(232, 197, 71, 0.12);
}

.hint {
  margin: 0;
  color: var(--studio-cream);
  font-size: 0.9rem;
}

.team-totals {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  width: min(40rem, 100%);
}

.team-total {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.team-total.left {
  text-align: left;
}

.team-total.right {
  text-align: right;
}

.team-name {
  letter-spacing: 0.1em;
  text-transform: uppercase;
  font-size: 0.75rem;
  font-weight: 800;
  color: var(--studio-gold);
}

.team-total input {
  appearance: none;
  border: 2px solid #7aa4ff;
  border-radius: 0.55rem;
  background: var(--studio-navy);
  color: var(--studio-white);
  padding: 0.65rem 0.75rem;
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.team-total.invalid input,
.team-total input[aria-invalid='true'] {
  border-color: #ff8a8a;
}

.team-total input:disabled {
  opacity: 0.75;
  cursor: not-allowed;
}

.total-preview {
  min-height: 1.2em;
  color: var(--studio-cream);
  font-size: 0.85rem;
}

.team-total.invalid .total-preview {
  color: #ff8a8a;
}
</style>
