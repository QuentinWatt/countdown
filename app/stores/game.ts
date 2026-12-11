import {
  LETTER_SLOTS,
  ROUND_SECONDS,
  createLetterBags,
  drawLetter,
  lettersPoints,
  canPickKind,
  canFormWord,
  isPlayedWordValid,
  isValidLetterSplit,
  normalizePlayedWord,
} from '~/utils/letters'

export type RoundType = 'letters' | 'numbers'
export type LetterKind = 'vowel' | 'consonant'
export type SolverStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface Team {
  id: string
  name: string
  score: number
}

export interface TeamWord {
  teamId: string
  word: string
}

interface RoundResult {
  winnerTeamId: string | null
  isDraw: boolean
  wordLength: number | null
  points: number
  completed: boolean
  teamWords: TeamWord[]
}

const emptyResult = (): RoundResult => ({
  winnerTeamId: null,
  isDraw: false,
  wordLength: null,
  points: 0,
  completed: false,
  teamWords: [],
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
  isDraw?: boolean
  winnerTeamId?: string | null
  wordLength?: number
  points?: number
  teamWords?: TeamWord[]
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
      if (!canPickKind(round.letters, kind)) {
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
      if (round.type === 'letters' && !isValidLetterSplit(round.letters)) {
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
          timeout: 120_000,
          body: { letters: round.letters },
        })
        round.solverWords = data.words
        round.solverStatus = 'ready'
      } catch {
        round.solverStatus = 'error'
      }
    },
    ensureTeamWordSlots(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round) {
        return
      }
      for (const team of this.teams) {
        if (!round.teamWords.some((entry) => entry.teamId === team.id)) {
          round.teamWords.push({ teamId: team.id, word: '' })
        }
      }
    },
    setTeamWord(roundId: string, teamId: string, word: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'letters') {
        return
      }
      if (round.secondsLeft > 0 || round.answersRevealed || round.completed) {
        return
      }
      if (!this.teams.some((team) => team.id === teamId)) {
        return
      }
      this.ensureTeamWordSlots(roundId)
      const entry = round.teamWords.find((item) => item.teamId === teamId)
      if (entry) {
        entry.word = normalizePlayedWord(word)
      }
    },
    teamWordsReady(roundId: string): boolean {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'letters') {
        return false
      }
      return this.teams.every((team) => {
        const entry = round.teamWords.find((item) => item.teamId === team.id)
        return isPlayedWordValid(entry?.word ?? '', round.letters)
      })
    },
    revealAnswers(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'letters') {
        return
      }
      if (round.solverStatus !== 'ready' || round.secondsLeft > 0) {
        return
      }
      if (!this.teamWordsReady(roundId)) {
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
      this.ensureTeamWordSlots(round.id)
    },
    tickTimer(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round?.timerStarted || round.secondsLeft <= 0) {
        return
      }
      round.secondsLeft -= 1
      if (round.secondsLeft === 0) {
        this.ensureTeamWordSlots(round.id)
      }
    },
    completeRound(payload: CompleteRoundPayload) {
      const round = this.rounds.find((item) => item.id === payload.roundId)
      if (!round || round.completed) {
        return
      }

      if (round.type === 'letters') {
        const tiles = round.letters
        const teamWords = (payload.teamWords ?? round.teamWords).map((entry) => ({
          teamId: entry.teamId,
          word: normalizePlayedWord(entry.word),
        }))
        if (teamWords.length !== this.teams.length) {
          return
        }
        for (const entry of teamWords) {
          if (!this.teams.some((team) => team.id === entry.teamId)) {
            return
          }
          if (entry.word && (!canFormWord(entry.word, tiles) || entry.word.length > LETTER_SLOTS)) {
            return
          }
        }

        const scored = teamWords.map((entry) => ({
          ...entry,
          length: entry.word.length,
          points: entry.word ? lettersPoints(entry.word.length) : 0,
        }))
        const best = Math.max(0, ...scored.map((entry) => entry.length))
        const leaders = scored.filter((entry) => entry.length === best && best > 0)
        const points = best > 0 ? lettersPoints(best) : 0

        round.teamWords = teamWords
        round.wordLength = best || null
        round.points = points
        if (leaders.length !== 1) {
          round.isDraw = true
          round.winnerTeamId = null
          if (points > 0) {
            for (const leader of leaders) {
              const team = this.teams.find((item) => item.id === leader.teamId)
              if (team) {
                team.score += points
              }
            }
          }
        } else {
          const winner = this.teams.find((item) => item.id === leaders[0]?.teamId)
          if (!winner) {
            return
          }
          round.isDraw = false
          round.winnerTeamId = winner.id
          winner.score += points
        }
      } else {
        const points = Math.max(0, Math.floor(payload.points ?? 0))
        if (points < 1) {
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
      }

      round.completed = true
      this.scoreRoundModalOpen = false
      this.endRoundConfirmOpen = false
      this.currentRoundId = null
    },
  },
})
