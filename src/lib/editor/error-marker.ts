import { type EditorState, type Extension, StateEffect, StateField } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView } from '@codemirror/view';

/** A render error's span in the document; `from === to` marks a point. */
export interface ErrorRange {
  from: number;
  to: number;
}

/** Sets the range to mark, or clears it with `null`. */
export const setErrorRange = StateEffect.define<ErrorRange | null>();

const errorLine = Decoration.line({ class: 'cm-mermaid-error-line' });
const errorMark = Decoration.mark({ class: 'cm-mermaid-error' });

function buildDecorations(range: ErrorRange, state: EditorState): DecorationSet {
  // The range was computed for the text that was rendered; the user may have
  // typed since, so it is clamped to the document as it is now.
  const length = state.doc.length;
  const from = Math.min(Math.max(range.from, 0), length);
  const to = Math.min(Math.max(range.to, from), length);
  const line = state.doc.lineAt(from);

  const ranges = [errorLine.range(line.from)];
  // A zero-length range (an error at the end of the text, say) has nothing
  // to underline, so only its line is marked.
  if (to > from) {
    ranges.push(errorMark.range(from, to));
  }
  return Decoration.set(ranges, true);
}

export const errorMarkerField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, tr) {
    // Edits move the marker along until the next render replaces or clears it.
    let next = decorations.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(setErrorRange)) {
        next = effect.value ? buildDecorations(effect.value, tr.state) : Decoration.none;
      }
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

const errorMarkerTheme = EditorView.baseTheme({
  '.cm-mermaid-error-line': { backgroundColor: 'rgba(239, 68, 68, 0.08)' },
  '.cm-mermaid-error': {
    textDecoration: 'underline wavy rgb(239, 68, 68)',
    textDecorationSkipInk: 'none',
    textUnderlineOffset: '3px',
  },
});

/** Marks the line and span of the last render error. Drive it with `setErrorRange`. */
export function errorMarker(): Extension {
  return [errorMarkerField, errorMarkerTheme];
}
