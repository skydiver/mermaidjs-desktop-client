// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PreviewView from '../../src/components/PreviewView';
import { DEFAULT_SETTINGS, SettingsContext } from '../../src/hooks/useSettings';

vi.mock('@mermaid-js/mermaid-max', () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn().mockRejectedValue(new Error('boom')),
  },
  MermaidError: class MermaidError extends Error {},
}));

vi.mock('../../src/hooks/useCanvasTransform', () => ({
  useCanvasTransform: () => ({
    displayScale: 1,
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    resetView: vi.fn(),
    fitToViewport: vi.fn(),
    reapplyTransform: vi.fn(),
  }),
}));

function renderPreview(isDiagramDark: boolean) {
  render(
    <SettingsContext.Provider
      value={{
        settings: DEFAULT_SETTINGS,
        isDiagramDark,
        updateSettings: vi.fn(),
        resetSettings: vi.fn(),
      }}
    >
      <PreviewView source="graph TD" />
    </SettingsContext.Provider>
  );
}

/** Every class inside the error card, the card itself included. */
async function errorCardClasses(): Promise<string[]> {
  const title = await screen.findByText('Mermaid could not render this diagram');
  const card = title.parentElement as HTMLElement;
  return [card, ...card.querySelectorAll('*')].flatMap((el) =>
    (el.getAttribute('class') ?? '').split(/\s+/)
  );
}

describe('PreviewView error card', () => {
  // The card sits on the diagram canvas, which follows the diagram theme. Classes
  // keyed on the app theme (Tailwind `dark:`) drew dark-mode amber on a white
  // canvas whenever the app was dark and the diagram light.
  it('uses light colours on a light diagram canvas, whatever the app theme', async () => {
    renderPreview(false);
    const classes = await errorCardClasses();

    expect(classes).toContain('bg-amber-50');
    expect(classes.some((c) => c.startsWith('dark:'))).toBe(false);
  });

  it('uses dark colours on a dark diagram canvas', async () => {
    renderPreview(true);
    const classes = await errorCardClasses();

    expect(classes).toContain('bg-amber-950/20');
    expect(classes.some((c) => c.startsWith('dark:'))).toBe(false);
  });
});
