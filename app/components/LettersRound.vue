<template>
  <section class="board" :data-solver="round.solverStatus" :data-seconds="round.secondsLeft">
    <div class="play">
      <header class="header">
        <p class="eyebrow">Letters round</p>
        <h1>Pick nine letters</h1>
      </header>

      <ol class="tiles" aria-label="Selected letters">
        <li v-for="index in LETTER_SLOTS" :key="index" class="tile">
          {{ round.letters[index - 1] || '' }}
        </li>
      </ol>

      <p class="count">{{ round.letters.length }} / {{ LETTER_SLOTS }} · {{ splitLabel }}</p>
      <p class="rule">{{ LETTER_SPLIT_RULE }}</p>

      <div class="picks">
        <button
          type="button"
          class="pick"
          :disabled="!canPickVowel"
          @click="game.pickLetter(round.id, 'vowel')"
        >
          Vowel
        </button>
        <button
          type="button"
          class="pick"
          :disabled="!canPickConsonant"
          @click="game.pickLetter(round.id, 'consonant')"
        >
          Consonant
        </button>
      </div>

      <p v-if="!round.timerStarted && round.letters.length < LETTER_SLOTS" class="hint">
        Select 9 letters before the timer can begin.
      </p>
      <p v-else-if="!round.timerStarted && !canStartTimer" class="hint">
        That mix of vowels and consonants isn’t allowed. Follow the rule above.
      </p>
      <p v-else-if="round.secondsLeft === 0 && round.solverStatus === 'error'" class="hint">
        Couldn’t fetch answers.
      </p>

      <div
        v-if="round.secondsLeft === 0 && round.timerStarted"
        class="team-words"
        aria-label="Team words"
      >
        <label
          v-for="(team, index) in game.teams"
          :key="team.id"
          class="team-word"
          :class="[
            index === 0 ? 'left' : 'right',
            { invalid: wordError(team.id) },
          ]"
        >
          <span class="team-name">{{ team.name }}</span>
          <input
            :value="teamWord(team.id)"
            type="text"
            maxlength="9"
            autocomplete="off"
            :disabled="round.answersRevealed || round.completed"
            :aria-invalid="wordError(team.id) ? 'true' : 'false'"
            :aria-describedby="`word-preview-${team.id}`"
            @input="onTeamWordInput(team.id, $event)"
            @blur="onTeamWordBlur(team.id)"
          />
          <span
            :id="`word-preview-${team.id}`"
            class="word-preview"
            @click="retryDictionary(team.id)"
          >{{ wordPreview(team.id) }}</span>
        </label>
      </div>

      <div v-if="round.answersRevealed" class="answers" aria-label="Longest words">
        <p class="answers-label">Longest words</p>
        <ol>
          <li v-for="word in revealedWords" :key="word" class="answer-word">
            <span v-for="(letter, index) in word" :key="`${word}-${index}`" class="tile">{{ letter }}</span>
          </li>
        </ol>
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
        @click="startClock"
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
        :disabled="!canShowAnswers"
        @click="game.revealAnswers(round.id)"
      >
        {{ round.solverStatus === 'ready' ? 'Show answers' : 'Looking up words…' }}
      </button>
      <button
        v-else-if="round.secondsLeft === 0 && round.solverStatus === 'error'"
        type="button"
        class="try-again"
        @click="game.startLettersSolve(round.id)"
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
  LETTER_SLOTS,
  LETTER_SPLIT_RULE,
  canPickKind,
  countLetterSplit,
  isPlayedWordValid,
  isValidLetterSplit,
  lettersPoints,
} from '~/utils/letters'
import { useGameStore, type LettersRound } from '~/stores/game'

const props = defineProps<{
  round: LettersRound
}>()

const game = useGameStore()
let ticker: ReturnType<typeof setInterval> | null = null

const picking = computed(
  () => props.round.letters.length < LETTER_SLOTS && !props.round.timerStarted,
)

const canPickVowel = computed(
  () =>
    picking.value
    && props.round.vowels.length > 0
    && canPickKind(props.round.letters, 'vowel'),
)

const canPickConsonant = computed(
  () =>
    picking.value
    && props.round.consonants.length > 0
    && canPickKind(props.round.letters, 'consonant'),
)

const canStartTimer = computed(
  () => !props.round.timerStarted && isValidLetterSplit(props.round.letters),
)

const splitLabel = computed(() => {
  const { vowels, consonants } = countLetterSplit(props.round.letters)
  return `${vowels}V / ${consonants}C`
})

const clockHint = computed(() =>
  canStartTimer.value
    ? 'Start the 30 second clock'
    : 'Pick 9 letters as 3V/6C, 4V/5C, or 5V/4C',
)

const revealedWords = computed(() => props.round.solverWords.slice(0, 2))

function teamWord(teamId: string) {
  return props.round.teamWords.find((entry) => entry.teamId === teamId)?.word ?? ''
}

const canShowAnswers = computed(() => {
  if (props.round.solverStatus !== 'ready') {
    return false
  }
  return game.teamWordsReady(props.round.id)
})

function teamWordEntry(teamId: string) {
  return props.round.teamWords.find((entry) => entry.teamId === teamId)
}

function wordError(teamId: string) {
  const word = teamWord(teamId)
  if (!isPlayedWordValid(word, props.round.letters)) {
    return 'Use only the tiles on the board'
  }
  if (teamWordEntry(teamId)?.dictionaryStatus === 'invalid') {
    return 'Not in the dictionary'
  }
  return ''
}

function wordPreview(teamId: string) {
  const error = wordError(teamId)
  if (error) {
    return error
  }
  const word = teamWord(teamId)
  if (!word) {
    return 'No word · 0 points'
  }
  const status = teamWordEntry(teamId)?.dictionaryStatus
  if (status === 'checking' || status === 'idle') {
    return 'Checking dictionary…'
  }
  if (status === 'error') {
    return 'Couldn’t check the dictionary'
  }
  const awarded = lettersPoints(word.length)
  return `${word.length} letters · ${awarded} point${awarded === 1 ? '' : 's'}`
}

const dictionaryTimers: Record<string, ReturnType<typeof setTimeout>> = {}

function queueDictionaryCheck(teamId: string, immediate = false) {
  const existing = dictionaryTimers[teamId]
  if (existing) {
    clearTimeout(existing)
  }
  const run = () => {
    delete dictionaryTimers[teamId]
    void game.checkTeamWordDictionary(props.round.id, teamId)
  }
  if (immediate) {
    run()
    return
  }
  dictionaryTimers[teamId] = setTimeout(run, 450)
}

function onTeamWordInput(teamId: string, event: Event) {
  const input = event.target as HTMLInputElement
  game.setTeamWord(props.round.id, teamId, input.value)
  input.value = teamWord(teamId)
  const word = teamWord(teamId)
  if (!word || !isPlayedWordValid(word, props.round.letters)) {
    const existing = dictionaryTimers[teamId]
    if (existing) {
      clearTimeout(existing)
      delete dictionaryTimers[teamId]
    }
    return
  }
  queueDictionaryCheck(teamId)
}

function onTeamWordBlur(teamId: string) {
  queueDictionaryCheck(teamId, true)
}

function retryDictionary(teamId: string) {
  if (teamWordEntry(teamId)?.dictionaryStatus === 'error') {
    queueDictionaryCheck(teamId, true)
  }
}

const canEndRound = computed(
  () =>
    !props.round.completed
    && props.round.timerStarted
    && props.round.secondsLeft === 0
    && (props.round.answersRevealed || props.round.solverStatus === 'error')
    && game.teamWordsReady(props.round.id),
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

function startClock() {
  game.startTimer(props.round.id)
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

onUnmounted(() => {
  clearTicker()
  for (const teamId of Object.keys(dictionaryTimers)) {
    const timer = dictionaryTimers[teamId]
    if (timer) {
      clearTimeout(timer)
    }
    delete dictionaryTimers[teamId]
  }
})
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
  width: 3.1rem;
  height: 3.6rem;
  display: grid;
  place-items: center;
  background: linear-gradient(180deg, var(--studio-blue-bright), var(--studio-tile));
  border: 2px solid #7aa4ff;
  border-radius: 0.35rem;
  box-shadow: 0 6px 0 #081433;
  font-size: 1.7rem;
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

.show-answers {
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

.answers {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.answers-label {
  margin: 0;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  font-size: 0.75rem;
  color: var(--studio-gold);
}

.answers ol {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.answer-word {
  display: flex;
  justify-content: center;
  gap: 0.3rem;
}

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

.team-words {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  width: min(40rem, 100%);
}

.team-word {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.team-word.left {
  text-align: left;
}

.team-word.right {
  text-align: right;
}

.team-name {
  letter-spacing: 0.1em;
  text-transform: uppercase;
  font-size: 0.75rem;
  font-weight: 800;
  color: var(--studio-gold);
}

.team-word input {
  appearance: none;
  border: 2px solid #7aa4ff;
  border-radius: 0.55rem;
  background: var(--studio-navy);
  color: var(--studio-white);
  padding: 0.65rem 0.75rem;
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.team-word.invalid input,
.team-word input[aria-invalid='true'] {
  border-color: #ff8a8a;
}

.team-word input:disabled {
  opacity: 0.75;
  cursor: not-allowed;
}

.word-preview {
  min-height: 1.2em;
  color: var(--studio-cream);
  font-size: 0.85rem;
}

.team-word.invalid .word-preview {
  color: #ff8a8a;
}
</style>
