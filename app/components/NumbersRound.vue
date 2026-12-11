<template>
  <section class="board" :data-seconds="round.secondsLeft">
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
  isValidNumberSelection,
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

const canEndRound = computed(
  () =>
    !props.round.completed
    && props.round.timerStarted
    && props.round.secondsLeft === 0,
)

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
</style>
