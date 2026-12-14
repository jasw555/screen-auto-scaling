import { useLayoutEffect, useRef, type JSX, type ReactNode } from 'react';
import { createAutoScale, type AutoScaleInstance, type AutoScaleSettings } from '@jasw/screen-auto-scaling';
import '../screen.css';

export interface ScreenProps {
  settings: AutoScaleSettings;
  children?: ReactNode;
}

export function Screen({ settings, children }: ScreenProps): JSX.Element {
  const viewport = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const scale = useRef<AutoScaleInstance | null>(null);
  const {
    enabled = true,
    mode = 'contain',
    align = 'center',
    designWidth,
    designHeight,
    onChange,
  } = settings;

  useLayoutEffect((): void => {
    const container = viewport.current;
    const target = canvas.current;
    if (!container || !target) return;
    const options = { enabled, mode, align, designWidth, designHeight, onChange };
    if (scale.current) scale.current.update(options);
    else scale.current = createAutoScale({ container, target, ...options });
  }, [enabled, mode, align, designWidth, designHeight, onChange]);

  useLayoutEffect(
    () => (): void => {
      scale.current?.destroy();
      scale.current = null;
    },
    []
  );

  return (
    <div ref={viewport} className="viewport" data-enabled={enabled} tabIndex={enabled ? -1 : 0}>
      <div ref={canvas} className="canvas">
        {children}
      </div>
    </div>
  );
}
