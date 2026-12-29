import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'
import { textos } from './textos'
import type { Textos } from './textos'

const PANE = 'plan-lateral'
// One file per session, so a session never shows or overwrites another one's plan.
async function archivoDe($: any, sesion: string) {
  const propia = await $.env.get('CLAUDE_CONFIG_DIR')
  const home = (await $.env.get('HOME')) || (await $.env.get('USERPROFILE'))
  if (!propia && !home) throw new Error('no home folder')
  return `${(propia || `${home}/.claude`).replace(/\\/g, '/')}/plan-lateral/${sesion}.md`
}
const text = atom({ plugin: 'plan-lateral', key: 'text' } as const, '', { shape: 'text-1' })
// File and date of what the panel shows; empty when there is no file.
const marca = atom({ plugin: 'plan-lateral', key: 'marca' } as const, '', { shape: 'marca-1' })
// Session already checked: a plan that was there before loads without opening the panel.
const sesion = atom({ plugin: 'plan-lateral', key: 'sesion' } as const, '', { shape: 'sesion-1' })
const comments = atom({ plugin: 'plan-lateral', key: 'comments' } as const, {} as Record<string, string>, { shape: 'comments-1' })
const editing = atom({ plugin: 'plan-lateral', key: 'editing' } as const, -1, { shape: 'editing-1' })
const cursor = atom({ plugin: 'plan-lateral', key: 'cursor' } as const, -1, { shape: 'cursor-1' })

const lineasDe = (t: string) => t.split('\n')
// Where the cursor stops: each line with text and, last, "Start" (index = number of lines).
const paradas = (t: string) => {
  const ls = lineasDe(t)
  return [...ls.map((l, i) => (l.trim() === '' ? -1 : i)).filter(i => i >= 0), ls.length]
}

// Removes a session's plan; answers whether there was one.
async function borrar($: any, sesion: string) {
  const archivo = await archivoDe($, sesion)
  if (!(await $.fs.exists(archivo))) return false
  const { size } = await $.fs.stat(archivo)
  await $.fs.remove(archivo)
  return size > 0
}

const titulo = (t: string) => lineasDe(t).find(l => l.trim() !== '')?.trim() ?? ''

// Where a line went after an edit: the nearest one with the same text, or -1.
const ubicar = (antes: string[], ahora: string[], i: number) => {
  const iguales = ahora.map((l, k) => (l === antes[i] ? k : -1)).filter(k => k >= 0)
  return iguales.sort((a, b) => Math.abs(a - i) - Math.abs(b - i))[0] ?? -1
}

// Within one plan, comments and cursor follow their line; a corrected line drops its comment.
async function mostrar($: any, body: string, nueva: string) {
  const previo = await read($, text)
  const mismo = body !== '' && titulo(previo) === titulo(body)
  const antes = lineasDe(previo)
  const ahora = lineasDe(body)
  const ps = paradas(body)
  const actual = await read($, cursor)
  let destino = body === '' ? -1 : (ps[0] ?? -1)
  if (mismo && actual === antes.length) destino = ahora.length
  else if (mismo && actual >= 0) {
    const k = ubicar(antes, ahora, actual)
    destino = k >= 0 ? k : (ps.find(x => x >= actual) ?? ahora.length)
  }
  await update($, comments, (c: Record<string, string>) => {
    const n: Record<string, string> = {}
    if (mismo)
      for (const [i, v] of Object.entries(c)) {
        const k = ubicar(antes, ahora, Number(i))
        if (k >= 0) n[String(k)] = v
      }
    return n
  })
  await update($, text, () => body)
  await update($, marca, () => nueva)
  await update($, editing, () => -1)
  await update($, cursor, () => destino)
}

async function revisar($: any) {
  const id = await $.session.id()
  const vista = (await read($, sesion)) === id
  // No redraw while a comment is being typed: the edit shows once it is sent.
  if (vista && (await read($, editing)) >= 0) return
  const archivo = await archivoDe($, id)
  const hay = await $.fs.exists(archivo)
  const nueva = hay ? `${archivo}:${(await $.fs.stat(archivo)).mtimeMs}` : ''
  if (nueva !== (await read($, marca))) {
    const leido = hay ? ((await $.fs.read(archivo)) as string) : ''
    const body = leido.trim() === '' ? '' : leido
    const previo = await read($, text)
    await mostrar($, body, nueva)
    // Opens by itself only for a new plan; edits do not reopen a panel you closed.
    if (body === '' && previo !== '') await $.ui.close({ id: PANE })
    else if (vista && body !== '' && titulo(previo) !== titulo(body)) await abrir($)
  }
  if (!vista) await update($, sesion, () => id)
}

const abrir = ($: any) => $.ui.open({ id: PANE, title: 'Plan', focus: true })

// `autoFocus` only counts when the panel takes the keyboard; if it has it, ask for the field's focus.
async function editar($: any, i: number) {
  await update($, editing, () => i)
  void $.ui.focus({ requestId: PANE, key: `c${i}` }).catch(() => undefined)
}

// `wait: false`: joins the running turn instead of waiting for Claude to finish.
async function comentar($: any, t: Textos, i: number, linea: string, v: string) {
  const nota = v.trim()
  const previa = (await read($, comments))[String(i)]
  await update($, comments, (c: Record<string, string>) => {
    const n = { ...c }
    if (nota === '') delete n[String(i)]
    else n[String(i)] = nota
    return n
  })
  await update($, editing, () => -1)
  // When the field goes, the keyboard may return to the chat: take it back to keep commenting.
  await abrir($)
  if (nota === (previa ?? '')) return
  const msg = nota === '' ? t.descarta(linea.trim()) : t.comenta(linea.trim(), nota)
  void $.prompt.submit({ text: msg, asUser: true, wait: false }).then(
    (r: any) => (r?.drop ? $.ui.toast(`${t.noEnviado}: ${r.drop}`) : undefined),
    () => $.ui.toast(t.noEnviado),
  )
}

async function arrancar($: any, t: Textos) {
  if ((await read($, text)) === '') return
  await update($, comments, () => ({}))
  await update($, editing, () => -1)
  void $.prompt.submit({ text: t.empeza, asUser: true })
}

async function mover($: any, e: any, next: any, paso: 1 | -1) {
  if ((await read($, editing)) >= 0) return next(e)
  const body = await read($, text)
  if (body === '') return next(e)
  const ps = paradas(body)
  const actual = await read($, cursor)
  const k = Math.max(0, Math.min(ps.length - 1, ps.indexOf(actual) + paso))
  await update($, cursor, () => ps[k] ?? -1)
  return {}
}

export const register: Register = (on, options) => {
  const t = textos(options.language)
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'plan-lateral',
      description: t.comando,
      argumentHint: 'open | close | clear',
      immediate: true,
    })
    $.clock.every(1500, async () => {
      try {
        await revisar($)
      } catch {
        // the file changed while being read: the next tick tries again
      }
    })
    return next(e)
  })

  // `/clear` ends the conversation and goes on under another id: its plan goes with it.
  // Any other exit keeps the plan, in case the session is resumed; only an empty file is removed.
  on('session.end', async ($, e, next) => {
    const archivo = await archivoDe($, e.sessionId)
    if (e.reason === 'clear') {
      await borrar($, e.sessionId)
      await $.ui.close({ id: PANE })
    }
    else if ((await $.fs.exists(archivo)) && (await $.fs.stat(archivo)).size === 0) await $.fs.remove(archivo)
    return next(e)
  })

  on('command.run', { command: 'plan-lateral' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (/^(close|cerr)/.test(arg)) {
      await update($, editing, () => -1)
      await $.ui.close({ id: PANE })
      return { text: t.cerrado }
    }
    if (/^(clear|limpi)/.test(arg)) {
      const habia = await borrar($, await $.session.id())
      await mostrar($, '', '')
      await $.ui.close({ id: PANE })
      return { text: habia ? t.vaciado : t.yaVacio }
    }
    if (arg !== '' && !/^(open|abr)/.test(arg)) return { text: t.opciones }
    await abrir($)
    return { text: t.abierto }
  })

  on('prompt.compose', async ($, e, next) => {
    const r = await next(e)
    return { ...r, sections: [...r.sections, { id: 'plan-lateral:aviso', text: t.aviso(await archivoDe($, await $.session.id())), scope: 'session' as const }] }
  })

  on('ui.key', { component: 'Pane', requestId: PANE, key: 'down' }, async ($, e, next) => mover($, e, next, 1))
  on('ui.key', { component: 'Pane', requestId: PANE, key: 'up' }, async ($, e, next) => mover($, e, next, -1))
  on('ui.key', { component: 'Pane', requestId: PANE, key: 'return' }, async ($, e, next) => {
    if ((await read($, editing)) >= 0) return next(e)
    const body = await read($, text)
    if (body === '') return next(e)
    const ls = lineasDe(body)
    const actual = await read($, cursor)
    if (actual === ls.length) await arrancar($, t)
    else if (actual >= 0) await editar($, actual)
    return {}
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Input } = $.ui.resolve(e)
    const body = await read($, text)
    const notas = await read($, comments)
    const editando = await read($, editing)
    const actual = await read($, cursor)
    if (body === '') return <Text dimColor>{t.sinPlan}</Text>
    const ls = lineasDe(body)

    return (
      <Box flexDirection="column">
        {ls.map((linea, i) => {
          if (linea.trim() === '') return <Text> </Text>
          const aca = actual === i
          const nota = notas[String(i)]
          return (
            <Box flexDirection="column">
              <Button
                key={`l${i}`}
                plain
                onPress={async () => {
                  // one click picks the line; another on the picked one (double click) opens the comment
                  if ((await read($, cursor)) === i) await editar($, i)
                  else await update($, cursor, () => i)
                }}
              >
                <Text bold={aca || linea.startsWith('#')} color={aca ? 'suggestion' : undefined}>
                  {aca ? '▸ ' : '  '}
                  {linea}
                </Text>
              </Button>
              {nota ? <Text color="warning">     💬 {nota}</Text> : null}
              {editando === i ? (
                <Input
                  key={`c${i}`}
                  label={t.campo}
                  placeholder={t.ayudaCampo}
                  value={nota ?? ''}
                  submitLabel={t.enviar}
                  autoFocus
                  onSubmit={v => comentar($, t, i, linea, v)}
                />
              ) : null}
            </Box>
          )
        })}
        <Text> </Text>
        <Button key="start" plain onPress={() => arrancar($, t)}>
          <Text bold color={actual === ls.length ? 'suggestion' : undefined}>
            {actual === ls.length ? '▸ ' : '  '}▶ {t.empezar}
          </Text>
        </Button>
        <Text dimColor>  {t.pie(Object.keys(notas).length)}</Text>
      </Box>
    )
  })
}
