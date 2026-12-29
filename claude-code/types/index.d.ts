export type PlanLateral = { text: string; marca: string }

declare module 'claude-code' {
  interface PluginState {
    'plan-lateral': {
      text: Shaped<string>
      marca: Shaped<string>
      sesion: Shaped<string>
      comments: Shaped<Record<string, string>>
      editing: Shaped<number>
      cursor: Shaped<number>
    }
  }
}
