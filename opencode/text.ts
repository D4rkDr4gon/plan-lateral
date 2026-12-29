// Everything the plugin says and sends, in each language.
const en = {
  system: [
    "When the user asks for a work plan: read what you need and write the plan with the plan_panel_write tool (a title and about 25 short lines of Markdown, no tables, one idea per line).",
    "It shows in the sidebar, where the user comments on any line (each comment reaches you at once, even while you work) and starts it from \"Start the plan\".",
    "Do not repeat it in the chat: answer in one sentence and change nothing else until the user tells you to start or does so from the sidebar.",
    "The plan_panel tools only write the sidebar's own file, never the project, so they are allowed in a read-only or plan mode.",
    "The user wrote the \"Comment on the plan\" messages in the sidebar. Handle each one as it arrives: fix only those lines with plan_panel_edit, without changing the title or rewriting the rest, and answer in one sentence. Several may arrive in a row. A comment is not permission to start the plan.",
    "When you finish and verify the last step of the plan, empty it with plan_panel_clear and say so in one sentence. If anything is pending, blocked or unconfirmed, do not empty it.",
  ].join(" "),
  comment: (line: string, note: string) => `Comment on the plan, at the line "${line}": ${note}`,
  discard: (line: string) => `Comment on the plan, at the line "${line}": disregard my earlier comment.`,
  begin: "Start the plan in the sidebar, with the corrections I commented.",
  start: "Start the plan",
  title: "Plan",
  hint: "click a line to comment",
  placeholder: "type and press Enter to send (empty discards it)",
  ready: "Plan ready: comment on it in the sidebar or with /plan-lateral",
  none: "No plan yet. Ask for one and it shows up here.",
  cleared: "Plan cleared.",
  failed: "The message was not sent",
  command: "Comment on the plan or start it",
  clearCommand: "Clear the plan",
}

export type Text = typeof en

const es: Text = {
  system: [
    "Cuando el usuario pida un plan de trabajo: leé lo que necesites y escribí el plan con la herramienta plan_panel_write (un título y unas 25 líneas cortas de Markdown, sin tablas, una idea por línea).",
    "Se muestra en la barra lateral, donde el usuario comenta cualquier línea (cada comentario te llega al instante, aunque estés trabajando) y arranca desde «Empezar el plan».",
    "No lo repitas en el chat: respondé en una sola frase y no cambies nada más hasta que el usuario diga que arranques o lo haga desde la barra.",
    "Las herramientas plan_panel solo escriben el archivo propio de la barra, nunca el proyecto: están permitidas en un modo de solo lectura o de plan.",
    "Los mensajes «Comentario al plan» los escribió el usuario en la barra. Atendé cada uno apenas llega: corregí solo esas líneas con plan_panel_edit, sin cambiar el título ni reescribir el resto, y respondé en una frase. Pueden llegar varios seguidos. Un comentario no es permiso para arrancar el plan.",
    "Cuando termines y verifiques la última etapa del plan, vacialo con plan_panel_clear y avisá en una frase. Si queda algo pendiente, bloqueado o sin confirmar, no lo vacíes.",
  ].join(" "),
  comment: (line, note) => `Comentario al plan, en la línea «${line}»: ${note}`,
  discard: (line) => `Comentario al plan, en la línea «${line}»: descartá lo que te había comentado.`,
  begin: "Empezá el plan que está en la barra lateral, con las correcciones que te comenté.",
  start: "Empezar el plan",
  title: "Plan",
  hint: "clic en una línea para comentarla",
  placeholder: "escribí y Enter lo envía (vacío lo descarta)",
  ready: "Plan listo: comentalo en la barra lateral o con /plan-lateral",
  none: "Todavía no hay plan. Pedí uno y aparece acá.",
  cleared: "Plan vaciado.",
  failed: "El mensaje no se envió",
  command: "Comentar el plan o empezarlo",
  clearCommand: "Vaciar el plan",
}

export const textFor = (options: Record<string, unknown> | undefined): Text => (options?.language === "es" ? es : en)
