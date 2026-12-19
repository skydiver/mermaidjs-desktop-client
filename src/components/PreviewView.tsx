import { AlertTriangle, Maximize, SquarePercent, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useCanvasTransform } from '../hooks/useCanvasTransform';
import { type MermaidStatus, useMermaid } from '../hooks/useMermaid';
import { useSettings } from '../hooks/useSettings';

/**
 * Error card colours. The card sits on the diagram canvas, so it follows the
 * diagram theme (`isDiagramDark`), not the app theme that Tailwind's `dark:`
 * variant tracks: the two can differ, and app-dark colours on a light canvas
 * were nearly unreadable.
 */
const ERROR_CARD_TONES = {
  dark: {
    card: 'border-amber-900/50 bg-amber-950/20',
    icon: 'text-amber-400',
    title: 'text-amber-300',
    message: 'text-amber-400/60',
    location: 'text-amber-300/70',
  },
  light: {
    card: 'border-amber-300 bg-amber-50',
    icon: 'text-amber-500',
    title: 'text-amber-800',
    message: 'text-amber-700',
    location: 'text-amber-800/80',
  },
} as const;

// ── Props ───────────────────────────────────────────────

interface PreviewViewProps {
  source?: string;
  onStatusChange?: (status: MermaidStatus) => void;
}

// ── Component ───────────────────────────────────────────

export default function PreviewView({ source = '', onStatusChange }: PreviewViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { schedule, status } = useMermaid(containerRef);
  const { isDiagramDark, settings } = useSettings();
  const { displayScale, zoomIn, zoomOut, resetView, fitToViewport, reapplyTransform } =
    useCanvasTransform(containerRef, settings.defaultDiagramView);

  // Schedule render when source changes
  useEffect(() => {
    schedule(source);
  }, [source, schedule]);

  // Report status changes to parent
  useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);

  // Reapply transform after mermaid re-renders the SVG
  useEffect(() => {
    if (status.level === 'success' || status.level === 'idle') {
      reapplyTransform();
    }
  }, [status, reapplyTransform]);

  const showEmpty = !source.trim().length;
  const showError = status.level === 'error';
  const errorTone = isDiagramDark ? ERROR_CARD_TONES.dark : ERROR_CARD_TONES.light;

  return (
    <div
      className={`relative flex flex-1 flex-col overflow-hidden ${isDiagramDark ? 'bg-slate-900' : 'bg-white'}`}
      style={
        settings.showDotGrid
          ? {
              backgroundImage: `radial-gradient(circle, ${isDiagramDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'} 1px, transparent 1px)`,
              backgroundSize: '24px 24px',
            }
          : undefined
      }
    >
      {/* Render target — useMermaid sets innerHTML here */}
      <div ref={containerRef} className="relative flex-1 overflow-hidden" />

      {/* Empty state */}
      {showEmpty && (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className={`text-sm ${isDiagramDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
            Add Mermaid markup to see the preview.
          </p>
        </div>
      )}

      {/* Error state */}
      {showError && status.error && (
        <div className="absolute inset-0 flex items-center justify-center p-8">
          <div
            className={`flex max-w-lg flex-col items-center gap-3 rounded-xl border p-5 ${errorTone.card}`}
          >
            <AlertTriangle className={`h-8 w-8 ${errorTone.icon}`} />
            <p className={`text-sm font-medium ${errorTone.title}`}>
              Mermaid could not render this diagram
            </p>
            <p
              className={`whitespace-pre-wrap text-center text-xs leading-relaxed ${errorTone.message}`}
            >
              {status.error.message}
            </p>
            {status.error.location && (
              <p className={`text-xs font-medium ${errorTone.location}`}>
                Line {status.error.location.line}, column {status.error.location.column}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Zoom controls */}
      {!showEmpty && !showError && (
        <div
          className={`absolute bottom-3 right-3 flex items-center gap-1 rounded-lg border px-1 py-0.5 shadow-sm backdrop-blur ${isDiagramDark ? 'border-neutral-700 bg-neutral-800/90' : 'border-neutral-200 bg-white/90'}`}
        >
          <ZoomButton onClick={zoomOut} title="Zoom out" isDark={isDiagramDark}>
            <ZoomOut className="h-3.5 w-3.5" />
          </ZoomButton>
          <span
            className={`min-w-[3rem] text-center text-xs tabular-nums ${isDiagramDark ? 'text-neutral-400' : 'text-neutral-500'}`}
          >
            {Math.round(displayScale * 100)}%
          </span>
          <ZoomButton onClick={zoomIn} title="Zoom in" isDark={isDiagramDark}>
            <ZoomIn className="h-3.5 w-3.5" />
          </ZoomButton>
          <div
            className={`mx-0.5 h-4 w-px ${isDiagramDark ? 'bg-neutral-600' : 'bg-neutral-200'}`}
          />
          {/* A percent sign for the button that sets the readout back to 100,
              beside corners pushed outward for fit. The undo arrow that used to
              sit here said "revert" and the crosshair beside it said "centre on
              a target" — neither described the zoom each button applies. */}
          <ZoomButton onClick={resetView} title="Actual size (100%)" isDark={isDiagramDark}>
            <SquarePercent className="h-3.5 w-3.5" />
          </ZoomButton>
          <ZoomButton onClick={fitToViewport} title="Fit to viewport" isDark={isDiagramDark}>
            <Maximize className="h-3.5 w-3.5" />
          </ZoomButton>
        </div>
      )}
    </div>
  );
}

function ZoomButton({
  onClick,
  title,
  isDark,
  children,
}: {
  onClick: () => void;
  title: string;
  isDark: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`rounded p-1 ${
        isDark
          ? 'text-neutral-400 hover:bg-neutral-700 hover:text-neutral-200'
          : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700'
      }`}
    >
      {children}
    </button>
  );
}
