import {
  LETTER_SLOTS,
  ROUND_SECONDS,
  createLetterBags,
  drawLetter,
  lettersPoints,
} from '~/utils/letters'

export type RoundType = 'letters' | 'numbers'
export type LetterKind = 'vowel' | 'consonant'
export type SolverStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface Team {
  id: string
  name: string
  score: number
}

interface RoundResult {
  winnerTeamId: string | null
  isDraw: boolean
  wordLength: number | null
  points: number
  completed: boolean
}

const emptyResult = (): RoundResult => ({
  winnerTeamId: null,
  isDraw: false,
  wordLength: null,
  points: 0,
  completed: false,
})

export interface LettersRound extends RoundResult {
  id: string
  type: 'letters'
  startedAt: number
  letters: string[]
  vowels: string[]
  consonants: string[]
  timerStarted: boolean
  secondsLeft: number
  solverStatus: SolverStatus
  solverWords: string[]
  answersRevealed: boolean
}

export interface NumbersRound extends RoundResult {
  id: string
  type: 'numbers'
  startedAt: number
  timerStarted: boolean
  secondsLeft: number
}

export type GameRound = LettersRound | NumbersRound

export interface CompleteRoundPayload {
  roundId: string
  isDraw: boolean
  winnerTeamId: string | null
  wordLength?: number
  points?: number
}

export const useGameStore = defineStore('game', {
  state: () => ({
    teams: [] as Team[],
    rounds: [] as GameRound[],
    currentRoundId: null as string | null,
    newRoundModalOpen: false,
    endRoundConfirmOpen: false,
    scoreRoundModalOpen: false,
  }),
  getters: {
    teamsReady: (state) =>
      state.teams.length === 2 && state.teams.every((team) => team.name.trim().length > 0),
    currentRound: (state): GameRound | null =>
      state.rounds.find((round) => round.id === state.currentRoundId) ?? null,
    roundCount: (state) => state.rounds.length,
    currentLettersRound(): LettersRound | null {
      const round = this.currentRound
      return round?.type === 'letters' ? round : null
    },
  },
  actions: {
    setTeams(nameA: string, nameB: string) {
      this.teams = [
        { id: crypto.randomUUID(), name: nameA.trim(), score: 0 },
        { id: crypto.randomUUID(), name: nameB.trim(), score: 0 },
      ]
    },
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
    openScoreRoundModal() {
      this.endRoundConfirmOpen = false
      this.scoreRoundModalOpen = true
    },
    closeScoreRoundModal() {
      this.scoreRoundModalOpen = false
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
              solverStatus: 'idle',
              solverWords: [],
              answersRevealed: false,
              ...emptyResult(),
            }
          : {
              id,
              type,
              startedAt,
              timerStarted: false,
              secondsLeft: ROUND_SECONDS,
              ...emptyResult(),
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
      if (round.type === 'letters') {
        void this.startLettersSolve(round.id)
      }
    },
    async startLettersSolve(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'letters') {
        return
      }
      if (round.solverStatus === 'loading') {
        return
      }
      round.solverStatus = 'loading'
      round.solverWords = []
      try {
        const data = await $fetch<{ words: string[] }>('/api/letters/solve', {
          method: 'POST',
          body: { letters: round.letters },
        })
        round.solverWords = data.words
        round.solverStatus = 'ready'
      } catch {
        round.solverStatus = 'error'
      }
    },
    revealAnswers(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'letters') {
        return
      }
      if (round.solverStatus !== 'ready' || round.secondsLeft > 0) {
        return
      }
      round.answersRevealed = true
    },
    expireTimer(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round?.timerStarted) {
        return
      }
      round.secondsLeft = 0
    },
    tickTimer(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round?.timerStarted || round.secondsLeft <= 0) {
        return
      }
      round.secondsLeft -= 1
    },
    completeRound(payload: CompleteRoundPayload) {
      const round = this.rounds.find((item) => item.id === payload.roundId)
      if (!round || round.completed) {
        return
      }

      const points =
        round.type === 'letters'
          ? lettersPoints(payload.wordLength ?? 0)
          : Math.max(0, Math.floor(payload.points ?? 0))

      if (round.type === 'letters') {
        const length = payload.wordLength ?? 0
        if (length < 1 || length > LETTER_SLOTS) {
          return
        }
        round.wordLength = length
      } else if (points < 1) {
        return
      }

      if (payload.isDraw) {
        round.isDraw = true
        round.winnerTeamId = null
        for (const team of this.teams) {
          team.score += points
        }
      } else {
        const winner = this.teams.find((team) => team.id === payload.winnerTeamId)
        if (!winner) {
          return
        }
        round.isDraw = false
        round.winnerTeamId = winner.id
        winner.score += points
      }

      round.points = points
      round.completed = true
      this.scoreRoundModalOpen = false
      this.endRoundConfirmOpen = false
      this.currentRoundId = null
    },
  },
})
