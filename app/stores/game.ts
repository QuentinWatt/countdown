import {
  LETTER_SLOTS,
  ROUND_SECONDS,
  createLetterBags,
  drawLetter,
} from '~/utils/letters'

export type RoundType = 'letters' | 'numbers'
export type LetterKind = 'vowel' | 'consonant'

export interface LettersRound {
  id: string
  type: 'letters'
  startedAt: number
  letters: string[]
  vowels: string[]
  consonants: string[]
  timerStarted: boolean
  secondsLeft: number
}

export interface NumbersRound {
  id: string
  type: 'numbers'
  startedAt: number
  timerStarted: boolean
  secondsLeft: number
}

export type GameRound = LettersRound | NumbersRound

export const useGameStore = defineStore('game', {
  state: () => ({
    rounds: [] as GameRound[],
    currentRoundId: null as string | null,
    newRoundModalOpen: false,
    endRoundConfirmOpen: false,
  }),
  getters: {
    currentRound: (state): GameRound | null =>
      state.rounds.find((round) => round.id === state.currentRoundId) ?? null,
    roundCount: (state) => state.rounds.length,
    currentLettersRound(): LettersRound | null {
      const round = this.currentRound
      return round?.type === 'letters' ? round : null
    },
  },
  actions: {
    setCurrentRound(id: string | null) {
      this.currentRoundId = id
    },
    openNewRoundModal() {
      this.newRoundModalOpen = true
    },
    closeNewRoundModal() {
      this.newRoundModalOpen = false
    },
    openEndRoundConfirm() {
      this.endRoundConfirmOpen = true
    },
    closeEndRoundConfirm() {
      this.endRoundConfirmOpen = false
    },
    endRound() {
      this.currentRoundId = null
      this.endRoundConfirmOpen = false
    },
    createRound(type: RoundType): GameRound {
      const id = crypto.randomUUID()
      const startedAt = Date.now()
      const round: GameRound =
        type === 'letters'
          ? {
              id,
              type,
              startedAt,
              letters: [],
              ...createLetterBags(),
              timerStarted: false,
              secondsLeft: ROUND_SECONDS,
            }
          : {
              id,
              type,
              startedAt,
              timerStarted: false,
              secondsLeft: ROUND_SECONDS,
            }
      this.rounds.push(round)
      this.currentRoundId = id
      this.newRoundModalOpen = false
      return round
    },
    pickLetter(roundId: string, kind: LetterKind) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'letters') {
        return
      }
      if (round.letters.length >= LETTER_SLOTS || round.timerStarted) {
        return
      }
      const bag = kind === 'vowel' ? round.vowels : round.consonants
      const letter = drawLetter(bag)
      if (!letter) {
        return
      }
      round.letters.push(letter)
    },
    startTimer(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.timerStarted) {
        return
      }
      if (round.type === 'letters' && round.letters.length < LETTER_SLOTS) {
        return
      }
      round.timerStarted = true
    },
    tickTimer(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round?.timerStarted || round.secondsLeft <= 0) {
        return
      }
      round.secondsLeft -= 1
    },
  },
})
