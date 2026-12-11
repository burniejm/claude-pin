import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'pin',
  component: 'Pane',
  requestId: 'pins',
  props: {
    title: 'Pins',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

const run = (args: string) => ({ command: 'pin', args }) as never

test('each pin has its own Remove button that removes just that pin', async ($, on) => {
  on('command.register', () => ({ value: { command: 'pin' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.messages', () => ({
    value: [{ role: 'assistant', text: '## Release notes\n\n1. Fixed the login bug', toolUses: [] }],
  }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  expect((await $.command.run(run(''))).text).toBe('Pinned: Release notes')
  await $.command.run(run('second note'))

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.findAll({ type: 'Markdown' })).length).toBe(2)

  const first = await ui.find({ type: 'Button', text: 'Remove' })
  await ui.press({ key: first!.key! })

  const left = await ui.findAll({ type: 'Markdown' })
  expect(left.length).toBe(1)
  expect(left[0]?.props.text).toBe('second note')
  await ui.unmount()
})
