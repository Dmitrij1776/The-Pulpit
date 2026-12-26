import { useLayoutEffect, useRef, useState } from 'react'
import { CornerDownLeft } from 'lucide-react'
import { Schema, type Mark, type Node } from 'prosemirror-model'
import { EditorState, TextSelection } from 'prosemirror-state'
import { EditorView } from 'prosemirror-view'
import { toggleMark } from 'prosemirror-commands'
import 'prosemirror-view/style/prosemirror.css'
import { bulletEdits, insertPassage, type Block, type Run, type TextBlock } from './library.ts'
import { addressPattern, type Scripture } from './references.ts'
import { formats, shortcut, type Format, type SelectionTools } from './Formatting.tsx'

// A block is a single inline document. Newlines are literal characters, so
// reference matching, selections and persisted marks share the same offsets.
const schema = new Schema({
  nodes: { doc: { content: 'text*', whitespace: 'pre' }, text: { inline: true } },
  marks: Object.fromEntries(formats.map(({ type, tag }) =>
    [type, { toDOM: () => [tag, 0], parseDOM: [{ tag }] }])),
})

function toDoc(block: TextBlock) {
  const parts: Node[] = []
  let pos = 0
  for (const { from, to, mask } of block.runs ?? []) {
    if (pos < from) parts.push(schema.text(block.text.slice(pos, from)))
    const marks = formats.filter(f => f.bit & mask).map(f => schema.mark(f.type))
    parts.push(schema.text(block.text.slice(from, to), marks))
    pos = to
  }
  if (pos < block.text.length) parts.push(schema.text(block.text.slice(pos)))
  return schema.node('doc', null, parts)
}

function markMask(marks: readonly Mark[]) {
  return formats.reduce((mask, f) => schema.marks[f.type].isInSet(marks) ? mask | f.bit : mask, 0)
}

function readRuns(doc: Node) {
  const runs: Run[] = []
  doc.forEach((node, from) => {
    if (node.marks.length) runs.push({ from, to: from + node.nodeSize, mask: markMask(node.marks) })
  })
  return runs
}

// beforeinput can arrive before selectionchange, notably after Select All.
function insertPlainText(view: EditorView, value: string) {
  const { tr } = view.state
  const selection = window.getSelection()
  if (selection?.rangeCount) {
    const range = selection.getRangeAt(0)
    if (view.dom.contains(range.commonAncestorContainer)) {
      const start = view.posAtDOM(range.startContainer, range.startOffset)
      const end = view.posAtDOM(range.endContainer, range.endOffset)
      if (start !== tr.selection.from || end !== tr.selection.to) {
        tr.setSelection(TextSelection.create(tr.doc, start, end))
      }
    }
  }
  view.dispatch(tr.insertText(value.replace(/\r\n?/g, '\n')).scrollIntoView())
}

type Props = {
  block: TextBlock
  count: number
  index: number
  scripture: Scripture | null
  replace: (value: Block[], focus?: string, group?: string) => void
  select: (tools: SelectionTools) => void
}

export function RichInput(props: Props) {
  const { block, scripture, count, index } = props
  const host = useRef<HTMLDivElement>(null)
  const editor = useRef<EditorView | null>(null)
  const latest = useRef(props)
  const [caret, setCaret] = useState(-1)
  const [pending, setPending] = useState<{ value: string; end: number } | null>(null)
  const lineStart = block.text.lastIndexOf('\n', caret - 1) + 1
  const match = caret >= 0 && (!block.text[caret] || block.text[caret] === '\n') &&
    scripture?.identify(block.text.slice(lineStart, caret))

  function insert(view: EditorView) {
    const { block, scripture, replace } = latest.current
    const { selection, doc } = view.state
    const value = doc.textContent
    const end = selection.from
    if (!selection.empty || (value[end] && value[end] !== '\n')) return false
    const start = value.lastIndexOf('\n', end - 1) + 1
    const line = value.slice(start, end)
    if (!scripture) {
      if (!addressPattern.test(line.slice(-150)) || !/[а-яa-z]/i.test(line)) return false
      setPending({ value, end })
      return true
    }
    const found = scripture.identify(line)
    if (!found) return false
    if (!found.valid) return true
    const blocks = insertPassage({ ...block, text: value, runs: readRuns(doc) }, start + found.start, end, found.ref)
    replace(blocks, blocks[blocks.length - 1].id)
    return true
  }

  function publish(view: EditorView) {
    const { selection, storedMarks } = view.state
    const { block, select } = latest.current
    setCaret(selection.empty ? selection.from : -1)
    const mask = selection.empty ? markMask(storedMarks ?? selection.$from.marks()) :
      formats.reduce((bits, f) => view.state.doc.rangeHasMark(selection.from, selection.to, schema.marks[f.type])
        ? bits | f.bit : bits, 0)
    select({ id: block.id, mask, toggle })
  }

  function toggle(type: Format) {
    const view = editor.current
    if (!view) return
    view.focus()
    toggleMark(schema.marks[type])(view.state, view.dispatch)
  }

  useLayoutEffect(() => {
    latest.current = props
  })

  useLayoutEffect(() => {
    const enter = (view: EditorView, literal: boolean) => {
      if (literal || !insert(view)) view.dispatch(view.state.tr.insertText('\n').scrollIntoView())
      return true
    }
    const view = new EditorView(host.current!, {
      state: EditorState.create({ doc: toDoc(block) }),
      attributes: { id: 'text-' + block.id, role: 'textbox', 'aria-multiline': 'true', class: 'text-input' },
      dispatchTransaction(tr) {
        const previous = view.state.doc
        if (tr.docChanged) {
          for (const { from, to, value } of bulletEdits(previous.textContent, tr.doc.textContent)) {
            tr.insertText(value, from, to)
          }
        }
        view.updateState(view.state.apply(tr))
        if (tr.docChanged) {
          const doc = view.state.doc
          const { replace, block } = latest.current
          setPending(null)
          replace([{ ...block, text: doc.textContent, runs: readRuns(doc) }], undefined,
            previous.textContent === doc.textContent ? undefined : block.id)
        }
        if (view.hasFocus()) publish(view)
      },
      handleKeyDown(view, event) {
        if (event.isComposing) return false
        if (event.key === 'Enter') return enter(view, event.shiftKey)
        const format = shortcut(event)
        if (!format) return false
        toggle(format)
        return true
      },
      handleDOMEvents: {
        focus(view) { publish(view) },
        blur() { setCaret(-1) },
        beforeinput(view, e) {
          if (!e.cancelable || e.isComposing) return false
          if (e.inputType === 'insertText' && e.data?.includes('\n')) {
            e.preventDefault()
            insertPlainText(view, e.data)
            return true
          }
          const lineBreak = ['insertLineBreak', 'insertParagraph'].includes(e.inputType)
          const format = formats.find(f => 'format' + f.type === e.inputType.toLowerCase().replace('strikethrough', 'strike'))
          if (!lineBreak && !format) return false
          e.preventDefault()
          if (format) toggle(format.type)
          else enter(view, false)
          return true
        },
        paste(view, event) {
          const text = event.clipboardData?.getData('text/plain')
          if (!text) return false
          event.preventDefault()
          insertPlainText(view, text)
          return true
        },
      },
    })
    editor.current = view
    return () => { view.destroy(); editor.current = null }
  }, [block.id])

  useLayoutEffect(() => {
    const view = editor.current!
    view.dom.setAttribute('aria-label', 'Текстовый блок ' + (index + 1))
    // Only replace the document on external changes, such as undo and redo.
    const doc = toDoc(block)
    if (!doc.eq(view.state.doc)) {
      const cursor = Math.min(view.state.selection.from, doc.content.size)
      view.updateState(EditorState.create({ doc, selection: TextSelection.create(doc, cursor) }))
      if (view.hasFocus()) publish(view)
    }
    if (pending && scripture) {
      setPending(null)
      if (pending.value === block.text && pending.end === view.state.selection.from) insert(view)
    }
  }, [block, index, pending, scripture])

  const placeholder = block.heading ? 'Заголовок' : count === 1 ?
    'Начните писать или введите ссылку на стих…' : 'Текст или ссылка на стих…'
  return <>
    <div ref={host} className={'rich-input' + (block.heading ? ' heading' : '')}
      data-placeholder={!block.text ? placeholder : undefined}/>
    {pending && !scripture && <p className="pending" role="status">Ожидаем загрузки Библии…</p>}
    {match && (match.valid ?
      <button className="insert-hint" onMouseDown={e => e.preventDefault()}
        onPointerDown={e => e.preventDefault()} onClick={() => insert(editor.current!)}>
        <CornerDownLeft size={16}/>Вставить {scripture?.label(match.ref)}
      </button> :
      <p className="invalid" role="status">Такого стиха нет. Проверьте главу и номер.</p>)}
  </>
}
