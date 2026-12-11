import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { CheckGroup, Pin } from '../types'
import { parseChecklist } from './checklist'

const PANE = 'pins'
const pins = atom({ plugin: 'pin', key: 'pins' } as const, [], { shape: 'pins-1' })

let seq = 0
const newId = () => `p${Date.now().toString(36)}${(seq++).toString(36)}`

const firstLine = (text: string, max: number) => {
  const line = (text.split('\n').find(l => l.trim()) ?? '').replace(/^[#>*\-\s]+/, '').trim()
  return line.length > max ? line.slice(0, max - 1) + '…' : line
}

const progress = (groups: CheckGroup[]) => {
  const all = groups.flatMap(g => g.items)
  return `${all.filter(i => i.done).length}/${all.length}`
}

function toggle(pin: Pin, g: number, n: number): Pin {
  return {
    ...pin,
    groups: pin.groups?.map((group, gi) =>
      gi !== g ? group : { ...group, items: group.items.map((item, ni) => (ni === n ? { ...item, done: !item.done } : item)) },
    ),
  }
}

const USAGE = [
  "/pin          add Claude's last response",
  '/pin checklist  turn the numbered lists in Claude\'s last response into a checklist',
  '/pin <text>   add a note',
  '/pin open     show the pane',
  '/pin clear    remove every pin (closing the pane does too)',
].join('\n')

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'pin',
      description: "Pin Claude's last response (or a note) to the Pins pane",
    })
    if ((await read($, pins)).length > 0) void $.ui.open({ id: PANE, title: 'Pins' })
    return next(e)
  })

  on('command.run', { command: 'pin' }, async ($, e) => {
    const args = e.args.trim()

    if (args === 'help') return { text: USAGE }
    if (args === 'open') {
      await $.ui.open({ id: PANE, title: 'Pins' })
      return { text: 'Pins pane opened.' }
    }
    if (args === 'clear') {
      await update($, pins, () => [], { lasts: 'transcript' })
      return { text: 'Pins cleared.' }
    }

    let text = args
    const asChecklist = args === 'checklist'
    if (!text || asChecklist) {
      const recent = await $.session.messages({ last: 30 })
      const reply = Array.isArray(recent)
        ? [...recent].reverse().find(m => m.role === 'assistant' && m.text?.trim())
        : undefined
      if (!reply) return { text: 'No response from Claude to pin yet.' }
      text = reply.text.trim()
    }

    if (asChecklist) {
      const groups = parseChecklist(text)
      const count = groups.reduce((n, g) => n + g.items.length, 0)
      if (count === 0) return { text: 'No numbered list in the last response.' }
      const pin: Pin = { id: newId(), text: firstLine(text, 60), groups }
      await update($, pins, list => [...list, pin], { lasts: 'transcript' })
      await $.ui.open({ id: PANE, title: 'Pins' })
      return { text: `Pinned a checklist of ${count} item${count === 1 ? '' : 's'}.` }
    }

    const pin: Pin = { id: newId(), text }
    await update($, pins, list => [...list, pin], { lasts: 'transcript' })
    await $.ui.open({ id: PANE, title: 'Pins' })
    return { text: `Pinned: ${firstLine(text, 60)}` }
  })

  // Closing the pane by hand (or with $.ui.close) throws its pins away; a reload does not.
  on('ui.close', async ($, e, next) => {
    if (e.id === PANE && e.origin.kind !== 'unload') {
      await update($, pins, () => [], { lasts: 'transcript' })
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Markdown } = $.ui.resolve(e)
    const list = await read($, pins)

    if (list.length === 0) {
      return <Text dimColor>Nothing pinned. /pin adds Claude's last response; /pin your text adds a note.</Text>
    }

    return (
      <Box flexDirection="column" gap={1}>
        {list.map((pin, i) => (
          <Box key={pin.id} flexDirection="column">
            <Box flexDirection="row" justifyContent="space-between" gap={1}>
              <Text dimColor>{`── ${i + 1}${pin.groups ? ` · checklist ${progress(pin.groups)}` : ''} ──`}</Text>
              <Button
                key={`remove-${pin.id}`}
                label="✕ Remove"
                plain
                dimColor
                onPress={() => update($, pins, l => l.filter(p => p.id !== pin.id), { lasts: 'transcript' })}
              />
            </Box>
            {pin.groups ? (
              <Box flexDirection="column" gap={1}>
                {pin.groups.map((group, g) => (
                  <Box key={`${pin.id}-g${g}`} flexDirection="column">
                    {group.title && <Text bold>{group.title}</Text>}
                    {group.items.map((item, n) => (
                      <Box key={`${pin.id}-g${g}-${n}`} flexDirection="column">
                        <Button
                          key={`check-${pin.id}-${g}-${n}`}
                          label={`${item.done ? 'checked' : 'unchecked'}: ${item.text}`}
                          plain
                          onPress={() => update($, pins, l => l.map(p => (p.id === pin.id ? toggle(p, g, n) : p)), { lasts: 'transcript' })}
                        >
                          {item.done ? '☑ ' : '☐ '}
                          <Text dimColor={item.done} strikethrough={item.done}>{item.text}</Text>
                        </Button>
                        {item.detail && !item.done && (
                          <Box paddingLeft={2}>
                            <Markdown key={`detail-${pin.id}-${g}-${n}`} text={item.detail} dimColor />
                          </Box>
                        )}
                      </Box>
                    ))}
                  </Box>
                ))}
              </Box>
            ) : (
              <Markdown key={`md-${pin.id}`} text={pin.text} />
            )}
          </Box>
        ))}
      </Box>
    )
  })
}
