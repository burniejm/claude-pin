import type { CheckGroup } from '../types'

const NUMBERED = /^(\s*)\d+[.)]\s+(.*)$/
const plain = (s: string) => s.replace(/\*\*|__/g, '').trim()
const heading = (s: string) => plain(s.replace(/^#+\s*/, '')).replace(/:$/, '')

/**
 * Turns the top-level numbered lists in markdown into checklist groups, each
 * titled by the line just above it. Lines indented under an item (sub-bullets,
 * wrapped text) become its detail. Code fences are skipped.
 */
export function parseChecklist(markdown: string): CheckGroup[] {
  const lines = markdown.split('\n')
  let inFence = false
  const numbered: { at: number; indent: number }[] = []
  lines.forEach((line, at) => {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence
    const m = !inFence && NUMBERED.exec(line)
    if (m) numbered.push({ at, indent: m[1]!.length })
  })
  if (numbered.length === 0) return []
  const top = Math.min(...numbered.map(n => n.indent))

  const groups: CheckGroup[] = []
  let group: CheckGroup | undefined
  let item: { text: string; detail: string[]; indent: number; done: boolean } | undefined
  let lastText = ''
  inFence = false

  const closeItem = () => {
    if (item && group) {
      const detail = item.detail.join('\n').replace(/^\n+|\s+$/g, '')
      group.items.push({ text: item.text, detail, done: false })
    }
    item = undefined
  }
  const closeGroup = () => {
    closeItem()
    if (group && group.items.length) groups.push(group)
    group = undefined
  }

  for (const line of lines) {
    const fence = /^\s*(```|~~~)/.test(line)
    const m = !inFence && !fence ? NUMBERED.exec(line) : null
    const indent = line.length - line.trimStart().length

    if (m && m[1]!.length <= top + 1) {
      closeItem()
      if (!group) group = { title: lastText, items: [] }
      item = { text: plain(m[2]!), detail: [], indent: m[1]!.length, done: false }
    } else if (item && (line.trim() === '' || indent > item.indent || inFence || fence)) {
      // Part of the current item: dedent by the item's content column.
      item.detail.push(line.slice(Math.min(indent, item.indent + 3)))
    } else if (line.trim() !== '') {
      closeGroup()
      lastText = heading(line)
    }
    if (fence) inFence = !inFence
  }
  closeGroup()
  return groups
}
