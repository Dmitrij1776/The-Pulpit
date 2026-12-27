import { useEffect, useState } from 'react'
import { Pause, Play, RotateCcw, Square } from 'lucide-react'
import { elapsedTime, formatStopwatch, type StopwatchAction, type StopwatchState } from './stopwatch.ts'

export function SermonStopwatch({ state, onAction }: { state: StopwatchState; onAction: (action: StopwatchAction) => void }) {
  const [now, setNow] = useState(Date.now)
  const running = state.phase === 'running'
  const empty = state.phase === 'idle'
  const startLabel = running ? 'Пауза секундомера' : state.phase === 'paused' ? 'Продолжить секундомер' : 'Запустить секундомер'
  useEffect(() => {
    if (!running) return
    const tick = () => setNow(Date.now())
    tick()
    const interval = window.setInterval(tick, 200)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [running, state.startedAt])

  function act(action: StopwatchAction) {
    setNow(Date.now())
    onAction(action)
  }

  return <section className="sermon-stopwatch" aria-label="Секундомер проповеди" data-phase={state.phase} onClick={e => e.stopPropagation()}>
    <span className="stopwatch-display" role="timer" aria-live="off" aria-label="Время проповеди">
      {formatStopwatch(elapsedTime(state, now))}
    </span>
    <button className="stopwatch-control stopwatch-toggle" type="button" title={startLabel} aria-label={startLabel} onClick={() => act(running ? 'pause' : 'start')}>
      {running ? <Pause size={17} fill="currentColor" aria-hidden/> : <Play size={17} fill="currentColor" aria-hidden/>}
    </button>
    <button className="stopwatch-control" type="button" title="Остановить секундомер" aria-label="Остановить секундомер" disabled={empty || state.phase === 'stopped'} onClick={() => act('stop')}>
      <Square size={15} fill="currentColor" aria-hidden/>
    </button>
    <button className="stopwatch-control" type="button" title="Сбросить секундомер" aria-label="Сбросить секундомер" disabled={empty} onClick={() => act('reset')}>
      <RotateCcw size={19} aria-hidden/>
    </button>
  </section>
}
