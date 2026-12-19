import { MermaidError } from '@mermaid-js/mermaid-max';

/** Where a render error sits in the editor's text. `from`/`to` are document offsets. */
export interface RenderErrorLocation {
  line: number;
  column: number;
  from: number;
  to: number;
}

export interface RenderErrorInfo {
  /** One line, fit for the preview's error card. */
  message: string;
  location?: RenderErrorLocation;
}

const SOURCE_PREVIEW_LENGTH = 80;

/**
 * Turns whatever `mermaid.render` threw into a one-line message and, for a
 * syntax error, its place in `source`.
 *
 * `source` is the text as the editor holds it. `useMermaid` renders
 * `source.trim()`, so Mermaid's offsets start at the first non-blank
 * character; they are shifted back here so they index the editor's document.
 * Line and column are recomputed from that offset for the same reason.
 *
 * Mermaid 13's own `message` is a multi-line code frame with a caret, which
 * only lines up in a monospace, left-aligned block; `shortMessage` is its
 * one-line form, and the editor marks the location instead.
 */
export function describeRenderError(error: unknown, source: string): RenderErrorInfo {
  if (!(error instanceof MermaidError)) {
    return { message: error instanceof Error ? error.message : String(error ?? 'Unknown error') };
  }

  if (error.code === 'UNSUPPORTED_DIAGRAM') {
    // Mermaid's message embeds the whole source and advice to register a
    // plugin, which a user of this app cannot act on.
    const firstLine = source.trim().split(/\r?\n/, 1)[0] ?? '';
    const preview =
      firstLine.length > SOURCE_PREVIEW_LENGTH
        ? `${firstLine.slice(0, SOURCE_PREVIEW_LENGTH)}…`
        : firstLine;
    return { message: `No diagram type detected for: ${preview}` };
  }

  if (error.line < 1) {
    return { message: error.shortMessage };
  }

  const leading = source.length - source.trimStart().length;
  const from = Math.min(leading + error.offset, source.length);
  const to = Math.min(from + Math.max(error.length, 0), source.length);
  const lineStart = source.lastIndexOf('\n', from - 1) + 1;
  const line = source.slice(0, from).split('\n').length;

  return {
    message: error.shortMessage,
    location: { line, column: from - lineStart + 1, from, to },
  };
}
