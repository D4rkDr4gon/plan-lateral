// Everything the panel says and sends, in each language.
const en = {
  aviso: (archivo: string) =>
    [
      'When the user asks for a work plan: read what you need and write the plan with the Write tool to',
      archivo,
      '(a title and about 25 short lines of Markdown, no tables, one idea per line). It opens by itself in a side panel where the user moves through the lines with the mouse or the arrows, comments with a double click or Enter (each comment reaches you at once, even while you work) and starts it from "Start the plan".',
      'Do not repeat it in the chat: answer in one sentence and change nothing else until the user tells you to start or does so from the panel.',
      'Do not use ExitPlanMode for this. A different title counts as a new plan: it opens the panel and drops the earlier comments.',
      'The user wrote the "Comment on the plan" messages in the panel. Handle each one as it arrives: fix only those lines with Edit, without changing the title or rewriting the rest, and answer in one sentence. Several may arrive in a row. A comment is not permission to start the plan.',
      `When you finish and verify the last step of the plan, empty the file with Bash (: > "${archivo}") and say so in one sentence. If anything is pending, blocked or unconfirmed, do not empty it.`,
    ].join(' '),
  comenta: (linea: string, nota: string) => `Comment on the plan, at the line "${linea}": ${nota}`,
  descarta: (linea: string) => `Comment on the plan, at the line "${linea}": disregard my earlier comment.`,
  noEnviado: 'The comment was not sent',
  empeza: 'Start the plan in the side panel, with the corrections I commented.',
  comando: 'Side panel with the work plan',
  cerrado: 'Plan panel closed; the plan is still saved.',
  vaciado: 'Plan cleared.',
  yaVacio: 'There was no plan to clear.',
  opciones: 'Options: /plan-lateral open, close or clear.',
  abierto: 'Plan panel open: click or ↑/↓ pick a line, double click or Enter comments; the last row is "Start the plan".',
  sinPlan: 'No plan yet. Ask for one and it shows up here.',
  campo: 'comment',
  ayudaCampo: 'type and press Enter to send (empty discards it)',
  enviar: 'send',
  empezar: 'Start the plan',
  pie: (n: number) => `click or ↑/↓ pick · double click or Enter comments · ${n} comment(s)`,
}

export type Textos = typeof en

const es: Textos = {
  aviso: archivo =>
    [
      'Cuando el usuario pida un plan de trabajo: leé lo que necesites y escribí el plan con la herramienta Write en',
      archivo,
      '(un título y unas 25 líneas cortas de Markdown, sin tablas, una idea por línea). Se abre solo en un panel lateral donde el usuario recorre las líneas con el mouse o las flechas, comenta con doble clic o Enter (cada comentario te llega al instante, aunque estés trabajando) y arranca desde «Empezar el plan».',
      'No lo repitas en el chat: respondé en una sola frase y no cambies nada más hasta que el usuario diga que arranques o lo haga desde el panel.',
      'No uses ExitPlanMode para esto. Un título distinto cuenta como plan nuevo: abre el panel y descarta los comentarios anteriores.',
      'Los mensajes «Comentario al plan» los escribió el usuario en el panel. Atendé cada uno apenas llega: corregí solo esas líneas con Edit, sin cambiar el título ni reescribir el resto, y respondé en una frase. Pueden llegar varios seguidos. Un comentario no es permiso para arrancar el plan.',
      `Cuando termines y verifiques la última etapa del plan, vacialo con Bash (: > "${archivo}") y avisá en una frase. Si queda algo pendiente, bloqueado o sin confirmar, no lo vacíes.`,
    ].join(' '),
  comenta: (linea, nota) => `Comentario al plan, en la línea «${linea}»: ${nota}`,
  descarta: linea => `Comentario al plan, en la línea «${linea}»: descartá lo que te había comentado.`,
  noEnviado: 'El comentario no se envió',
  empeza: 'Empezá el plan que está en el panel lateral, con las correcciones que te comenté.',
  comando: 'Panel lateral con el plan de trabajo',
  cerrado: 'Panel del plan cerrado; el plan sigue guardado.',
  vaciado: 'Plan lateral vaciado.',
  yaVacio: 'El plan lateral ya estaba vacío.',
  opciones: 'Opciones: /plan-lateral open, close o limpiar.',
  abierto: 'Panel del plan abierto: clic o ↑/↓ eligen una línea, doble clic o Enter comentan; la última fila es «Empezar el plan».',
  sinPlan: 'Todavía no hay plan. Pedime uno y aparece acá.',
  campo: 'comentario',
  ayudaCampo: 'escribí y Enter lo envía (vacío lo descarta)',
  enviar: 'enviar',
  empezar: 'Empezar el plan',
  pie: n => `clic o ↑/↓ eligen · doble clic o Enter comentan · ${n} comentario(s)`,
}

export const textos = (idioma: unknown): Textos => (idioma === 'es' ? es : en)
