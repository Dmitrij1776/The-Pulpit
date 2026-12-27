import { useEffect, useState, type RefObject } from 'react'
import { readingProgress } from './reading-progress.ts'

export function SermonProgress({ article }: { article: RefObject<HTMLElement | null> }) {
  const [progress, setProgress] = useState<number | null>(null)
  useEffect(() => {
    const content = article.current
    if (!content) return
    let frame = 0
    const measure = () => {
      frame = 0
      const viewport = window.visualViewport
      const scrollTop = window.scrollY + (viewport?.offsetTop ?? 0)
      const contentBottom = content.getBoundingClientRect().bottom + window.scrollY
      setProgress(readingProgress(scrollTop, contentBottom, viewport?.height ?? window.innerHeight))
    }
    const update = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    const observer = new ResizeObserver(update)
    observer.observe(content)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    window.visualViewport?.addEventListener('resize', update)
    window.visualViewport?.addEventListener('scroll', update)
    update()
    return () => {
      if (frame) cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      window.visualViewport?.removeEventListener('resize', update)
      window.visualViewport?.removeEventListener('scroll', update)
    }
  }, [article])
  if (progress === null) return null
  return <div className="sermon-progress" role="progressbar" aria-label="Прогресс чтения проповеди" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
    <div className="sermon-progress-fill" style={{ transform: `scaleY(${progress / 100})` }}/>
  </div>
}
