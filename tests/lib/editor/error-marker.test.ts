import { EditorState } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { errorMarker, errorMarkerField, setErrorRange } from '../../../src/lib/editor/error-marker';

function decorations(state: EditorState) {
  const found: { from: number; to: number; className: string }[] = [];
  state.field(errorMarkerField).between(0, state.doc.length, (from, to, deco) => {
    found.push({ from, to, className: String(deco.spec.class) });
  });
  return found;
}

function stateWith(doc: string) {
  return EditorState.create({ doc, extensions: errorMarker() });
}

describe('errorMarker', () => {
  it('starts with no decorations', () => {
    expect(decorations(stateWith('graph TD'))).toEqual([]);
  });

  it('marks the error line and underlines the range', () => {
    const doc = 'flowchart TD\n  A --> B C';
    const state = stateWith(doc).update({ effects: setErrorRange.of({ from: 23, to: 24 }) }).state;

    expect(decorations(state)).toEqual([
      { from: 13, to: 13, className: 'cm-mermaid-error-line' },
      { from: 23, to: 24, className: 'cm-mermaid-error' },
    ]);
  });

  it('marks only the line for a zero-length range', () => {
    const doc = 'flowchart TD\n  A --> ';
    const state = stateWith(doc).update({ effects: setErrorRange.of({ from: 21, to: 21 }) }).state;

    expect(decorations(state)).toEqual([{ from: 13, to: 13, className: 'cm-mermaid-error-line' }]);
  });

  it('clamps a range that outlived the text it was reported for', () => {
    const state = stateWith('graph').update({
      effects: setErrorRange.of({ from: 40, to: 50 }),
    }).state;

    expect(decorations(state)).toEqual([{ from: 0, to: 0, className: 'cm-mermaid-error-line' }]);
  });

  it('moves with edits made before the next render', () => {
    const doc = 'flowchart TD\n  A --> B C';
    let state = stateWith(doc).update({ effects: setErrorRange.of({ from: 23, to: 24 }) }).state;
    state = state.update({ changes: { from: 0, insert: '%% note\n' } }).state;

    expect(decorations(state)).toContainEqual({ from: 31, to: 32, className: 'cm-mermaid-error' });
  });

  it('clears when the range is set to null', () => {
    let state = stateWith('graph TD').update({
      effects: setErrorRange.of({ from: 0, to: 5 }),
    }).state;
    state = state.update({ effects: setErrorRange.of(null) }).state;

    expect(decorations(state)).toEqual([]);
  });
});
