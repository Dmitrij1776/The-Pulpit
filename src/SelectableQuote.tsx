import { useLayoutEffect, useRef } from 'react'
import { Quotation } from './Reading.tsx'
import { formats, shortcut, type SelectionTools } from './Formatting.tsx'
import { toggleRuns, type Translation, type VerseBlock } from './library.ts'
import type { Edition, Scripture } from './references.ts'

type Props = {
  block: VerseBlock
  active: boolean
  scripture: Scripture | null
  translation: Translation
  select: (value: SelectionTools | null) => void
  replace: (value: VerseBlock[]) => void
}

function restoreRange(root: HTMLElement, from: number, to: number) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  let offset = 0
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    if (offset <= from && from < offset + node.length) range.setStart(node, from - offset)
    if (offset < to && to <= offset + node.length) {
      range.setEnd(node, to - offset)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      break
    }
    offset += node.length
  }
}

export function SelectableQuote({ active, block, scripture, translation, select, replace }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const restore = useRef<{ paragraph: HTMLElement; from: number; to: number } | null>(null)
  const latest = useRef(replace)
  useLayoutEffect(() => { latest.current = replace })
  useLayoutEffect(() => {
    if (!active) return
    const saved = restore.current
    if (saved) {
      restore.current = null
      restoreRange(saved.paragraph, saved.from, saved.to)
    }
    let tools: SelectionTools | null = null
    function onSelection() {
      tools = null
      const selection = window.getSelection()
      if (!selection?.rangeCount || selection.isCollapsed) return select(null)
      const range = selection.getRangeAt(0)
      const paragraph = Array.from(root.current!.querySelectorAll('p')).find(p => p.contains(range.commonAncestorContainer))
      if (!paragraph) return select(null)
      const lang = paragraph.dataset.edition as Edition
      const prefix = document.createRange()
      prefix.selectNodeContents(paragraph)
      prefix.setEnd(range.startContainer, range.startOffset)
      const from = prefix.toString().length
      const to = from + range.toString().length
      if (from === to) return select(null)
      const runs = block.emphasis?.[lang] ?? []
      const mask = runs.reduce((value, run) => run.from < to && run.to > from ? value | run.mask : value, 0)
      tools = {
        id: block.id, mask,
        toggle(type) {
          const bit = formats.find(f => f.type === type)!.bit
          restore.current = { paragraph, from, to }
          const emphasis = { ...block.emphasis, [lang]: toggleRuns(runs, from, to, bit) }
          latest.current([{ ...block, emphasis }])
        },
      }
      select(tools)
    }
    function onKey(event: KeyboardEvent) {
      const format = shortcut(event)
      if (!format || !tools || event.defaultPrevented || document.querySelector('dialog[open]')) return
      event.preventDefault()
      tools.toggle(format)
    }
    onSelection()
    document.addEventListener('selectionchange', onSelection)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('selectionchange', onSelection)
      document.removeEventListener('keydown', onKey)
    }
  }, [active, block, translation, select])
  return <div ref={root}><Quotation block={block} scripture={scripture} translation={translation}/></div>
}
