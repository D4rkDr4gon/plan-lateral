import { expect, mock, test } from 'claude-code/testing'

const DIR = '/home/ana/.claude/plan-lateral'
const es = { options: { language: 'es' } }
const PANE = {
  plugin: 'plan-lateral',
  component: 'Pane',
  requestId: 'plan-lateral',
  surface: 'terminal',
  props: { title: 'Plan', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const

// Archivos en memoria y un id de sesión que la prueba cambia, como hace `/clear`.
function mundo(on: any, env: Record<string, string> = { HOME: '/home/ana' }) {
  const m = { id: 'a', archivos: new Map<string, string>(), abierto: 0, cerrado: 0, enviados: [] as any[], clock: mock.clock(on) }
  mock.env(on, env)
  on('session.id', () => ({ value: m.id }))
  on('fs.exists', (_: any, e: any) => ({ value: m.archivos.has(e.path) }))
  on('fs.stat', (_: any, e: any) => ({
    value: { kind: 'file', size: m.archivos.get(e.path)!.length, mtimeMs: m.archivos.get(e.path)!.length, isLink: false, version: 1 },
  }))
  on('fs.read', (_: any, e: any) => ({ value: m.archivos.get(e.path) }))
  on('fs.remove', (_: any, e: any) => { m.archivos.delete(e.path); return { value: undefined } })
  on('command.register', () => ({ value: { command: 'plan-lateral' } }))
  on('ui.open', () => { m.abierto++; return { value: { isPlaced: true } } })
  on('ui.close', () => { m.cerrado++; return { value: undefined } })
  on('prompt.submit', (_: any, e: any) => { m.enviados.push(e); return { text: e.text } })
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('session.end', (_: any, e: any) => ({ sessionId: e.sessionId }))
  return m
}
// Arranca sin plan y después lo escribe, como al definir uno.
async function definir($: any, m: any, plan: string) {
  await $.session.start(inicio)
  await m.clock.advance(1500)
  m.archivos.set(`${DIR}/a.md`, plan)
  await m.clock.advance(1500)
}
const inicio = { cwd: '/', surface: 'terminal', isInteractive: true } as const
const fin = (reason: string) => ({ reason, sessionId: 'a', resume: { id: 'a' } }) as any
const ve = async ($: any, t: RegExp) => {
  const ui = await $.ui.mount(PANE)
  const n = await ui.find({ type: 'Text', text: t })
  await ui.unmount()
  return n !== undefined
}

test('/clear borra el plan de esta sesión y no el de otra', es, async ($, on) => {
  const m = mundo(on)
  m.archivos.set(`${DIR}/b.md`, '# Plan de B')
  await definir($, m, '# Plan A')
  expect(await ve($, /Plan A/)).toBe(true)
  await $.session.end(fin('clear'))
  m.id = 'c'
  await m.clock.advance(1500)
  expect([...m.archivos.keys()]).toEqual([`${DIR}/b.md`])
  expect(await ve($, /Todavía no hay plan/)).toBe(true)
  expect(m.abierto).toBe(1)
})

test('al salir queda el plan a medias y se quita el vacío', es, async ($, on) => {
  const m = mundo(on)
  m.archivos.set(`${DIR}/a.md`, '# Plan A')
  await $.session.end(fin('other'))
  expect(m.archivos.size).toBe(1)
  m.archivos.set(`${DIR}/a.md`, '')
  await $.session.end(fin('other'))
  expect(m.archivos.size).toBe(0)
})

test('vaciar el archivo limpia el panel sin reabrirlo', es, async ($, on) => {
  const m = mundo(on)
  await definir($, m, '# Plan A')
  m.archivos.set(`${DIR}/a.md`, '')
  await m.clock.advance(1500)
  expect(await ve($, /Todavía no hay plan/)).toBe(true)
  expect(m.abierto).toBe(1)
})

test('/plan-lateral limpiar vacía; sin argumento abre', es, async ($, on) => {
  const m = mundo(on)
  await definir($, m, '# Plan A')
  await $.command.run({ command: 'plan-lateral', args: '' } as any)
  expect(m.archivos.size).toBe(1)
  expect((await $.command.run({ command: 'plan-lateral', args: 'limpialo' } as any)).text).toBe('Plan lateral vaciado.')
  expect(m.archivos.size).toBe(0)
  expect(await ve($, /Todavía no hay plan/)).toBe(true)
  expect((await $.command.run({ command: 'plan-lateral', args: 'limpiar' } as any)).text).toBe('El plan lateral ya estaba vacío.')
})

test('un plan que ya estaba no abre el panel; open y close sí responden', es, async ($, on) => {
  const m = mundo(on)
  m.archivos.set(`${DIR}/a.md`, '# Plan A')
  await $.session.start(inicio)
  await m.clock.advance(3000)
  expect(m.abierto).toBe(0)
  expect(await ve($, /Plan A/)).toBe(true)
  await $.command.run({ command: 'plan-lateral', args: 'open' } as any)
  expect(m.abierto).toBe(1)
  await $.command.run({ command: 'plan-lateral', args: 'close' } as any)
  expect(m.cerrado).toBe(1)
  // una corrección del mismo plan no lo reabre; un plan nuevo sí
  m.archivos.set(`${DIR}/a.md`, '# Plan A\n- más')
  await m.clock.advance(1500)
  expect(m.abierto).toBe(1)
  m.archivos.set(`${DIR}/a.md`, '# Otro plan')
  await m.clock.advance(1500)
  expect(m.abierto).toBe(2)
})

test('cada comentario se envía al dar Enter y sobrevive a las correcciones', es, async ($, on) => {
  const m = mundo(on)
  await definir($, m, '# Plan A\n- uno\n- dos')
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'l1' })
  await ui.press({ key: 'l1' })
  await ui.input({ key: 'c1', text: 'cambiá esto' })
  expect(m.enviados.length).toBe(1)
  expect(m.enviados[0].text).toBe('Comentario al plan, en la línea «- uno»: cambiá esto')
  expect(m.enviados[0].wait).toBe(false)
  expect(m.abierto).toBe(2) // el foco vuelve al panel
  // segundo comentario abierto mientras Claude corrige: no se pierde y la corrección espera
  await ui.press({ key: 'l2' })
  await ui.press({ key: 'l2' })
  m.archivos.set(`${DIR}/a.md`, '# Plan A\n- agregada\n- uno corregida\n- dos')
  await m.clock.advance(3000)
  expect(await ui.find({ key: 'c2' })).toBeDefined()
  await ui.input({ key: 'c2', text: 'y esto' })
  expect(m.enviados[1].text).toBe('Comentario al plan, en la línea «- dos»: y esto')
  await m.clock.advance(1500)
  expect(await ui.find({ type: 'Text', text: /uno corregida/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /y esto/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /cambiá esto/ })).toBeUndefined()
  await ui.unmount()
})

test('English is the default, and CLAUDE_CONFIG_DIR moves the folder', async ($, on) => {
  const m = mundo(on, { HOME: '/home/ana', CLAUDE_CONFIG_DIR: '/data/claude' })
  await $.session.start(inicio)
  await m.clock.advance(1500)
  m.archivos.set('/data/claude/plan-lateral/a.md', '# Plan A\n- one')
  await m.clock.advance(1500)
  expect(await ve($, /Start the plan/)).toBe(true)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'l1' })
  await ui.press({ key: 'l1' })
  await ui.input({ key: 'c1', text: 'change it' })
  expect(m.enviados[0].text).toBe('Comment on the plan, at the line "- one": change it')
  await ui.unmount()
  await $.command.run({ command: 'plan-lateral', args: 'clear' } as any)
  expect(m.archivos.size).toBe(0)
})
