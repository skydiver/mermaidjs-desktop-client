// @vitest-environment jsdom
import { render, waitFor } from '@testing-library/react';
import { useEffect, useRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMermaid } from '../../src/hooks/useMermaid';
import { DEFAULT_SETTINGS, SettingsContext } from '../../src/hooks/useSettings';

const mermaidRender = vi.fn();
vi.mock('@mermaid-js/mermaid-max', () => ({
  default: {
    initialize: vi.fn(),
    render: (...args: unknown[]) => mermaidRender(...args),
  },
  MermaidError: class MermaidError extends Error {},
}));

function Preview({ source }: { source: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { schedule } = useMermaid(containerRef);
  useEffect(() => schedule(source), [schedule, source]);
  return <div ref={containerRef} data-testid="preview" />;
}

function renderPreview(source: string) {
  return render(
    <SettingsContext.Provider
      value={{
        settings: DEFAULT_SETTINGS,
        isDiagramDark: false,
        updateSettings: vi.fn(),
        resetSettings: vi.fn(),
      }}
    >
      <Preview source={source} />
    </SettingsContext.Provider>
  );
}

describe('useMermaid', () => {
  beforeEach(() => {
    mermaidRender.mockReset();
  });

  it('mounts the rendered SVG through bindFunctions so HTML labels are swapped in', async () => {
    // Mermaid 13 leaves each HTML label as a placeholder in the SVG string;
    // without bindFunctions the preview shows shapes with no text.
    const bindFunctions = vi.fn();
    mermaidRender.mockResolvedValue({ svg: '<svg id="rendered"></svg>', bindFunctions });

    const { getByTestId } = renderPreview('graph TD\n  A[Start] --> B');

    await waitFor(() => expect(bindFunctions).toHaveBeenCalledTimes(1));
    const container = getByTestId('preview');
    expect(bindFunctions).toHaveBeenCalledWith(container);
    expect(container.querySelector('#rendered')).not.toBeNull();
  });

  it('renders when the result has no bindFunctions', async () => {
    mermaidRender.mockResolvedValue({ svg: '<svg id="plain"></svg>' });

    const { getByTestId } = renderPreview('graph TD\n  A --> B');

    await waitFor(() => expect(getByTestId('preview').querySelector('#plain')).not.toBeNull());
  });
});
