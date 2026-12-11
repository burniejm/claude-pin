import { expect, test } from 'claude-code/testing'

import { parseChecklist } from '../hooks/checklist'

const REVIEW = `Overall: the release is close.

Before launch (most urgent first)

1. Fix the login bug. Two options:
   - Retry the token refresh once.
   - Or send the user back to sign in.
2. **Update the docs.** The install steps changed.

3. Tag the release.

After launch

1. Write the announcement.
2. Collect feedback.

\`\`\`
1. not a list item, inside a fence
\`\`\`

Want me to start on these?`

test('numbered lists become titled groups, sub-bullets become detail, fences skipped', () => {
  const groups = parseChecklist(REVIEW)
  expect(groups.map(g => g.title)).toEqual(['Before launch (most urgent first)', 'After launch'])
  expect(groups[0]!.items.map(i => i.text)).toEqual([
    'Fix the login bug. Two options:',
    'Update the docs. The install steps changed.',
    'Tag the release.',
  ])
  expect(groups[0]!.items[0]!.detail).toBe('- Retry the token refresh once.\n- Or send the user back to sign in.')
  expect(groups[1]!.items.length).toBe(2)
  expect(parseChecklist('no list here\n- just bullets')).toEqual([])
})

const PANE = {
  plugin: 'pin',
  component: 'Pane',
  requestId: 'pins',
  props: { title: 'Pins', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

test('/pin checklist pins checkable items; pressing one ticks it', async ($, on) => {
  on('command.register', () => ({ value: { command: 'pin' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.messages', () => ({ value: [{ role: 'assistant', text: REVIEW, toolUses: [] }] }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ran = await $.command.run({ command: 'pin', args: 'checklist' } as never)
  expect(ran.text).toBe('Pinned a checklist of 5 items.')

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /checklist 0\/5/ }))).toBeTruthy()
  const first = await ui.find({ type: 'Button', text: /Fix the login bug/ })
  await ui.press({ key: first!.key! })
  expect((await ui.find({ type: 'Text', text: /checklist 1\/5/ }))).toBeTruthy()
  await ui.unmount()
})

test('/pin checklist with no numbered list says so', async ($, on) => {
  on('session.messages', () => ({ value: [{ role: 'assistant', text: 'just prose', toolUses: [] }] }))
  const ran = await $.command.run({ command: 'pin', args: 'checklist' } as never)
  expect(ran.text).toBe('No numbered list in the last response.')
})
