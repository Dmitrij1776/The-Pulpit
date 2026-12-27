export type StopwatchState = {
  phase: 'idle' | 'running' | 'paused' | 'stopped'
  elapsedMs: number
  startedAt: number | null
}

export type StopwatchAction = 'start' | 'pause' | 'stop' | 'reset'

export function initialStopwatch(): StopwatchState {
  return { phase: 'idle', elapsedMs: 0, startedAt: null }
}

export function elapsedTime(state: StopwatchState, now: number): number {
  return state.elapsedMs + (state.startedAt === null ? 0 : Math.max(0, now - state.startedAt))
}

export function changeStopwatch(state: StopwatchState, action: StopwatchAction, now: number): StopwatchState {
  if (action === 'reset') return initialStopwatch()
  if (action === 'start' && state.phase !== 'running') {
    return { phase: 'running', elapsedMs: state.phase === 'paused' ? state.elapsedMs : 0, startedAt: now }
  }
  if (action === 'pause' && state.phase === 'running') {
    return { phase: 'paused', elapsedMs: elapsedTime(state, now), startedAt: null }
  }
  if (action === 'stop' && (state.phase === 'running' || state.phase === 'paused')) {
    return { phase: 'stopped', elapsedMs: elapsedTime(state, now), startedAt: null }
  }
  return state
}

export function formatStopwatch(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(seconds / 60) % 60
  const hours = Math.floor(seconds / 3600)
  const pair = (n: number) => String(n).padStart(2, '0')
  return (hours ? pair(hours) + ':' : '') + pair(minutes) + ':' + pair(seconds % 60)
}
