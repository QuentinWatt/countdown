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
import {
  NUMBER_SLOTS,
  canPickNumberKind,
  createNumberBags,
  drawNumber,
  generateTarget,
  isPlayedTotalValid,
  isValidNumberSelection,
  normalizePlayedTotal,
  numbersDistance,
  numbersPoints,
  parsePlayedTotal,
  type NumberKind,
} from '~/utils/numbers'

export type RoundType = 'letters' | 'numbers'
export type LetterKind = 'vowel' | 'consonant'
export type { NumberKind }
export type SolverStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface Team {
  id: string
  name: string
  score: number
}

export type DictionaryStatus = 'idle' | 'checking' | 'valid' | 'invalid' | 'error'

export interface TeamWord {
  teamId: string
  word: string
  dictionaryStatus: DictionaryStatus
  dictionaryCheckId: number
}

export interface TeamTotal {
  teamId: string
  total: string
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
  numbers: number[]
  smalls: number[]
  larges: number[]
  target: number | null
  timerStarted: boolean
  secondsLeft: number
  solverStatus: SolverStatus
  solverWorking: string
  solverResult: number | null
  solverExact: boolean
  answersRevealed: boolean
  teamTotals: TeamTotal[]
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
              numbers: [],
              ...createNumberBags(),
              target: null,
              timerStarted: false,
              secondsLeft: ROUND_SECONDS,
              solverStatus: 'idle',
              solverWorking: '',
              solverResult: null,
              solverExact: false,
              answersRevealed: false,
              teamTotals: [],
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
    pickNumber(roundId: string, kind: NumberKind) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'numbers') {
        return
      }
      if (round.numbers.length >= NUMBER_SLOTS || round.timerStarted) {
        return
      }
      if (!canPickNumberKind(round.numbers, kind, { smalls: round.smalls, larges: round.larges })) {
        return
      }
      const bag = kind === 'small' ? round.smalls : round.larges
      const value = drawNumber(bag)
      if (value === undefined) {
        return
      }
      round.numbers.push(value)
      if (round.numbers.length === NUMBER_SLOTS && round.target === null) {
        round.target = generateTarget()
      }
    },
    startTimer(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.timerStarted) {
        return
      }
      if (round.type === 'letters' && !isValidLetterSplit(round.letters)) {
        return
      }
      if (round.type === 'numbers' && (!isValidNumberSelection(round.numbers) || round.target === null)) {
        return
      }
      round.timerStarted = true
      if (round.type === 'letters') {
        void this.startLettersSolve(round.id)
      }
      if (round.type === 'numbers') {
        void this.startNumbersSolve(round.id)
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
        for (const entry of round.teamWords) {
          if (entry.word && data.words.includes(entry.word)) {
            entry.dictionaryStatus = 'valid'
          }
        }
      } catch {
        round.solverStatus = 'error'
      }
    },
    async startNumbersSolve(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'numbers' || round.target === null) {
        return
      }
      if (round.solverStatus === 'loading') {
        return
      }
      round.solverStatus = 'loading'
      round.solverWorking = ''
      round.solverResult = null
      round.solverExact = false
      try {
        const data = await $fetch<{
          result: number
          exact: boolean
          working: string
        }>('/api/numbers/solve', {
          method: 'POST',
          timeout: 40_000,
          body: { numbers: round.numbers, target: round.target },
        })
        round.solverResult = data.result
        round.solverExact = data.exact
        round.solverWorking = data.working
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
          round.teamWords.push({
            teamId: team.id,
            word: '',
            dictionaryStatus: 'valid',
            dictionaryCheckId: 0,
          })
        }
      }
      for (const entry of round.teamWords) {
        if (!entry.dictionaryStatus) {
          entry.dictionaryStatus = entry.word ? 'idle' : 'valid'
        }
        if (!entry.dictionaryCheckId) {
          entry.dictionaryCheckId = 0
        }
      }
    },
    ensureTeamTotalSlots(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'numbers') {
        return
      }
      for (const team of this.teams) {
        if (!round.teamTotals.some((entry) => entry.teamId === team.id)) {
          round.teamTotals.push({ teamId: team.id, total: '' })
        }
      }
    },
    setTeamTotal(roundId: string, teamId: string, total: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'numbers') {
        return
      }
      if (round.secondsLeft > 0 || round.answersRevealed || round.completed) {
        return
      }
      if (!this.teams.some((team) => team.id === teamId)) {
        return
      }
      this.ensureTeamTotalSlots(roundId)
      const entry = round.teamTotals.find((item) => item.teamId === teamId)
      if (entry) {
        entry.total = normalizePlayedTotal(total)
      }
    },
    teamTotalsReady(roundId: string): boolean {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'numbers') {
        return false
      }
      return this.teams.every((team) => {
        const entry = round.teamTotals.find((item) => item.teamId === team.id)
        return isPlayedTotalValid(entry?.total ?? '')
      })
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
      if (!entry) {
        return
      }
      const next = normalizePlayedWord(word)
      if (entry.word === next) {
        return
      }
      entry.word = next
      entry.dictionaryCheckId += 1
      if (!next) {
        entry.dictionaryStatus = 'valid'
        return
      }
      if (!isPlayedWordValid(next, round.letters)) {
        entry.dictionaryStatus = 'idle'
        return
      }
      if (round.solverWords.includes(next)) {
        entry.dictionaryStatus = 'valid'
        return
      }
      entry.dictionaryStatus = 'idle'
    },
    async checkTeamWordDictionary(roundId: string, teamId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'letters') {
        return
      }
      if (round.secondsLeft > 0 || round.answersRevealed || round.completed) {
        return
      }
      this.ensureTeamWordSlots(roundId)
      const entry = round.teamWords.find((item) => item.teamId === teamId)
      if (!entry) {
        return
      }
      if (!entry.word) {
        entry.dictionaryStatus = 'valid'
        return
      }
      if (!isPlayedWordValid(entry.word, round.letters)) {
        entry.dictionaryStatus = 'idle'
        return
      }
      if (round.solverWords.includes(entry.word)) {
        entry.dictionaryStatus = 'valid'
        return
      }
      const checkId = entry.dictionaryCheckId + 1
      entry.dictionaryCheckId = checkId
      entry.dictionaryStatus = 'checking'
      const word = entry.word
      try {
        const data = await $fetch<{ word: string; inDictionary: boolean }>(
          '/api/letters/dictionary',
          {
            method: 'POST',
            timeout: 35_000,
            body: { word },
          },
        )
        if (entry.dictionaryCheckId !== checkId || entry.word !== word) {
          return
        }
        entry.dictionaryStatus = data.inDictionary ? 'valid' : 'invalid'
      } catch {
        if (entry.dictionaryCheckId !== checkId || entry.word !== word) {
          return
        }
        entry.dictionaryStatus = 'error'
      }
    },
    teamWordsReady(roundId: string): boolean {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round || round.type !== 'letters') {
        return false
      }
      return this.teams.every((team) => {
        const entry = round.teamWords.find((item) => item.teamId === team.id)
        const word = entry?.word ?? ''
        if (!isPlayedWordValid(word, round.letters)) {
          return false
        }
        if (!word) {
          return true
        }
        return entry?.dictionaryStatus === 'valid'
      })
    },
    revealAnswers(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round) {
        return
      }
      if (round.solverStatus !== 'ready' || round.secondsLeft > 0) {
        return
      }
      if (round.type === 'letters' && !this.teamWordsReady(roundId)) {
        return
      }
      if (round.type === 'numbers' && (!round.solverWorking || !this.teamTotalsReady(roundId))) {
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
      this.ensureTeamTotalSlots(round.id)
    },
    tickTimer(roundId: string) {
      const round = this.rounds.find((item) => item.id === roundId)
      if (!round?.timerStarted || round.secondsLeft <= 0) {
        return
      }
      round.secondsLeft -= 1
      if (round.secondsLeft === 0) {
        this.ensureTeamWordSlots(round.id)
        this.ensureTeamTotalSlots(round.id)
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
          if (entry.word) {
            const live = round.teamWords.find((item) => item.teamId === entry.teamId)
            if (live?.word !== entry.word || live.dictionaryStatus !== 'valid') {
              return
            }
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

        round.teamWords = teamWords.map((entry) => ({
          ...entry,
          dictionaryStatus: 'valid' as const,
          dictionaryCheckId: 0,
        }))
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
        if (round.target === null || !this.teamTotalsReady(round.id)) {
          return
        }
        this.ensureTeamTotalSlots(round.id)
        const target = round.target
        const scored = this.teams.map((team) => {
          const entry = round.teamTotals.find((item) => item.teamId === team.id)
          const total = parsePlayedTotal(entry?.total ?? '')
          const distance = total === null ? Number.POSITIVE_INFINITY : numbersDistance(total, target)
          return { teamId: team.id, total, distance }
        })
        const finite = scored.filter((entry) => Number.isFinite(entry.distance))
        const best = finite.length ? Math.min(...finite.map((entry) => entry.distance)) : Number.POSITIVE_INFINITY
        const points = Number.isFinite(best) ? numbersPoints(best) : 0
        const leaders = points > 0
          ? scored.filter((entry) => entry.distance === best)
          : []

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
      }

      round.completed = true
      this.scoreRoundModalOpen = false
      this.endRoundConfirmOpen = false
      this.currentRoundId = null
    },
  },
})
