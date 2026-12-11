export type CheckItem = { text: string; detail: string; done: boolean }
export type CheckGroup = { title: string; items: CheckItem[] }
// A plain pin has `text` alone; a checklist pin adds `groups` (and `text` is its title).
export type Pin = { id: string; text: string; groups?: CheckGroup[] }

declare module 'claude-code' {
  interface PluginState {
    pin: { pins: Shaped<Pin[]> }
  }
}
