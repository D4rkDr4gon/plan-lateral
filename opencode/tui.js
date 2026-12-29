// Generated from tui.tsx by "npm run compile". Do not edit.
import { memo as _$memo } from "@opentui/solid";
import { effect as _$effect } from "@opentui/solid";
import { insert as _$insert } from "@opentui/solid";
import { createTextNode as _$createTextNode } from "@opentui/solid";
import { insertNode as _$insertNode } from "@opentui/solid";
import { setProp as _$setProp } from "@opentui/solid";
import { createElement as _$createElement } from "@opentui/solid";
import { createComponent as _$createComponent } from "@opentui/solid";
/** @jsxImportSource @opentui/solid */
// TUI half: the plan in the sidebar, its comments and "Start the plan".

import { createSignal, For, Show } from "solid-js";
import { clearPlan, linesOf, moveNotes, readPlan, titleOf } from "./plan.ts";
import { textFor } from "./text.ts";
const POLL_MS = 1000;
const tui = async (api, options) => {
  const text = textFor(options);
  const [plan, setPlan] = createSignal({
    sessionID: "",
    body: ""
  });
  const [notes, setNotes] = createSignal({});
  // Comments of the sessions not on screen, so coming back to one finds them.
  const saved = new Map();
  const current = () => {
    const route = api.route.current;
    return route.name === "session" ? String(route.params?.sessionID ?? "") : "";
  };
  function refresh() {
    const sessionID = current();
    if (!sessionID) return;
    const before = plan();
    const body = readPlan(sessionID);
    if (before.sessionID === sessionID && before.body === body) return;
    const same = before.sessionID === sessionID;
    if (!same && before.sessionID) saved.set(before.sessionID, {
      body: before.body,
      notes: notes()
    });
    const past = same ? {
      body: before.body,
      notes: notes()
    } : saved.get(sessionID) ?? {
      body: "",
      notes: {}
    };
    setNotes(moveNotes(past.body, body, past.notes));
    setPlan({
      sessionID,
      body
    });
    if (same && body !== "" && titleOf(before.body) !== titleOf(body)) api.ui.toast({
      message: text.ready,
      variant: "info"
    });
  }

  // Goes out with the agent and model in use; a busy session takes it into the running turn.
  async function send(sessionID, message, begin = false) {
    try {
      const last = api.state.session.messages(sessionID).findLast(m => m.role === "user");
      const user = last?.role === "user" ? last : undefined;
      // The read-only `plan` agent cannot carry the plan out.
      const agent = begin && user?.agent === "plan" ? "build" : user?.agent;
      const {
        error
      } = await api.client.session.promptAsync({
        sessionID,
        agent,
        model: user && {
          providerID: user.model.providerID,
          modelID: user.model.modelID
        },
        parts: [{
          type: "text",
          text: message
        }]
      });
      if (error) throw error;
      return true;
    } catch {
      api.ui.toast({
        message: text.failed,
        variant: "error"
      });
      return false;
    }
  }
  function comment(sessionID, line, at) {
    // The plan may change while the comment is typed: find the line again, the nearest with the same text.
    const find = () => {
      if (plan().sessionID !== sessionID) return -1;
      const same = linesOf(plan().body).flatMap((l, k) => l === line ? [k] : []);
      return same.sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0] ?? -1;
    };
    const before = notes()[find()] ?? "";
    api.ui.dialog.replace(() => _$createComponent(api.ui.DialogPrompt, {
      get title() {
        return line.trim();
      },
      get placeholder() {
        return text.placeholder;
      },
      value: before,
      onCancel: () => api.ui.dialog.clear(),
      onConfirm: async value => {
        api.ui.dialog.clear();
        const note = value.trim();
        if (note === before) return;
        const sent = await send(sessionID, note === "" ? text.discard(line.trim()) : text.comment(line.trim(), note));
        const i = find();
        if (!sent || i < 0) return;
        const next = {
          ...notes()
        };
        if (note === "") delete next[i];else next[i] = note;
        setNotes(next);
      }
    }));
  }
  async function begin(sessionID) {
    if (await send(sessionID, text.begin, true)) setNotes({});
  }

  // The same actions from the keyboard, also where the sidebar is hidden.
  function openList() {
    refresh();
    const {
      sessionID,
      body
    } = plan();
    if (!current() || body === "") return api.ui.toast({
      message: text.none,
      variant: "info"
    });
    const lines = linesOf(body);
    api.ui.dialog.replace(() => _$createComponent(api.ui.DialogSelect, {
      get title() {
        return text.title;
      },
      get options() {
        return [...lines.flatMap((line, i) => line.trim() === "" ? [] : [{
          title: line,
          value: i,
          description: notes()[i] && `💬 ${notes()[i]}`
        }]), {
          title: `▶ ${text.start}`,
          value: lines.length
        }];
      },
      onSelect: ({
        value
      }) => {
        if (value < lines.length) return comment(sessionID, lines[value], value);
        api.ui.dialog.clear();
        void begin(sessionID);
      }
    }));
  }
  api.keymap.registerLayer({
    commands: [{
      name: "plan-lateral.open",
      title: text.command,
      category: "Plan",
      namespace: "palette",
      slashName: "plan-lateral",
      run: openList
    }, {
      name: "plan-lateral.clear",
      title: text.clearCommand,
      category: "Plan",
      namespace: "palette",
      slashName: "plan-lateral-clear",
      run() {
        const sessionID = current();
        const had = sessionID !== "" && clearPlan(sessionID);
        refresh();
        api.ui.toast({
          message: had ? text.cleared : text.none,
          variant: "info"
        });
      }
    }]
  });
  api.slots.register({
    order: 50,
    slots: {
      sidebar_content(ctx, props) {
        const theme = () => ctx.theme.current;
        const body = () => plan().sessionID === props.session_id ? plan().body : "";
        return _$createComponent(Show, {
          get when() {
            return body() !== "";
          },
          get children() {
            var _el$ = _$createElement("box"),
              _el$2 = _$createElement("box"),
              _el$3 = _$createElement("text"),
              _el$4 = _$createElement("b"),
              _el$5 = _$createTextNode(`▶ `),
              _el$6 = _$createElement("text");
            _$insertNode(_el$, _el$2);
            _$insertNode(_el$, _el$6);
            _$setProp(_el$, "flexDirection", "column");
            _$insert(_el$, _$createComponent(For, {
              get each() {
                return linesOf(body());
              },
              children: (line, i) => (() => {
                var _el$7 = _$createElement("box"),
                  _el$8 = _$createElement("text");
                _$insertNode(_el$7, _el$8);
                _$setProp(_el$7, "flexDirection", "column");
                _$setProp(_el$7, "onMouseUp", () => line.trim() !== "" && comment(props.session_id, line, i()));
                _$insert(_el$8, (() => {
                  var _c$ = _$memo(() => !!line.startsWith("#"));
                  return () => _c$() ? (() => {
                    var _el$1 = _$createElement("b");
                    _$insert(_el$1, line);
                    return _el$1;
                  })() : line || " ";
                })());
                _$insert(_el$7, _$createComponent(Show, {
                  get when() {
                    return notes()[i()];
                  },
                  get children() {
                    var _el$9 = _$createElement("text"),
                      _el$0 = _$createTextNode(` 💬 `);
                    _$insertNode(_el$9, _el$0);
                    _$insert(_el$9, () => notes()[i()], null);
                    _$effect(_$p => _$setProp(_el$9, "fg", theme().warning, _$p));
                    return _el$9;
                  }
                }), null);
                _$effect(_$p => _$setProp(_el$8, "fg", line.startsWith("#") ? theme().text : theme().textMuted, _$p));
                return _el$7;
              })()
            }), _el$2);
            _$insertNode(_el$2, _el$3);
            _$setProp(_el$2, "marginTop", 1);
            _$setProp(_el$2, "onMouseUp", () => void begin(props.session_id));
            _$insertNode(_el$3, _el$4);
            _$insertNode(_el$4, _el$5);
            _$insert(_el$4, () => text.start, null);
            _$insert(_el$6, () => text.hint);
            _$effect(_p$ => {
              var _v$ = theme().primary,
                _v$2 = theme().textMuted;
              _v$ !== _p$.e && (_p$.e = _$setProp(_el$3, "fg", _v$, _p$.e));
              _v$2 !== _p$.t && (_p$.t = _$setProp(_el$6, "fg", _v$2, _p$.t));
              return _p$;
            }, {
              e: undefined,
              t: undefined
            });
            return _el$;
          }
        });
      }
    }
  });
  const timer = setInterval(() => {
    try {
      refresh();
    } catch {
      // the file changed while being read: the next tick tries again
    }
  }, POLL_MS);
  api.lifecycle.onDispose(() => clearInterval(timer));
};
export default {
  id: "plan-lateral",
  tui
};
