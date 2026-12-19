import mermaid from '@mermaid-js/mermaid-max';
import { describe, expect, it } from 'vitest';
import { describeRenderError } from '../../src/lib/mermaid-error';

/** Renders `source` the way useMermaid does (trimmed) and returns what it throws. */
async function renderError(source: string): Promise<unknown> {
  try {
    await mermaid.render('test', source.trim());
  } catch (error) {
    return error;
  }
  throw new Error('expected the render to fail');
}

describe('describeRenderError', () => {
  it('reports a syntax error as its one-line summary with a location', async () => {
    const source = 'flowchart TD\n  A --> ';
    const info = describeRenderError(await renderError(source), source);

    expect(info.message).toBe('Expected a node id, got the end of the text.');
    expect(info.message).not.toContain('\n');
    // The render saw the trimmed text, which ends right after `-->`.
    expect(info.location).toEqual({ line: 2, column: 8, from: 20, to: 20 });
  });

  it('maps the location back past leading whitespace the render trimmed', async () => {
    const source = '\n\n  flowchart TD\n  A --> ';
    const info = describeRenderError(await renderError(source), source);

    expect(info.location).toEqual({ line: 4, column: 8, from: 24, to: 24 });
    expect(source.slice(0, info.location?.from).endsWith('A -->')).toBe(true);
  });

  it('spans the offending token when the error has a length', async () => {
    const source = 'sequenceDiagram\n  Alice->>Bob: Hi\n  end';
    const info = describeRenderError(await renderError(source), source);

    expect(info.location).toBeDefined();
    const { from = 0, to = 0 } = info.location ?? {};
    expect(to).toBeGreaterThanOrEqual(from);
    expect(to).toBeLessThanOrEqual(source.length);
  });

  it('names the first line, without plugin advice, when no diagram type matches', async () => {
    const source = 'notADiagram\n  x --> y';
    const info = describeRenderError(await renderError(source), source);

    expect(info.message).toBe('No diagram type detected for: notADiagram');
    expect(info.location).toBeUndefined();
  });

  it('truncates a long first line in the no-diagram-type message', async () => {
    const source = `unknown ${'x'.repeat(200)}`;
    const info = describeRenderError(await renderError(source), source);

    expect(info.message).toMatch(/^No diagram type detected for: unknown x+…$/);
    expect(info.message.length).toBeLessThan(130);
  });

  it('falls back to the message of an error that is not a MermaidError', () => {
    expect(describeRenderError(new Error('boom'), 'graph TD')).toEqual({ message: 'boom' });
    expect(describeRenderError('plain string', 'graph TD')).toEqual({ message: 'plain string' });
    expect(describeRenderError(undefined, 'graph TD')).toEqual({ message: 'Unknown error' });
  });
});
