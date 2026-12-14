import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { AutoScaleSettings } from '@jasw/screen-auto-scaling';
import type { Preview } from '../preview.js';
import { Screen } from './Screen.js';

export function mount(host: HTMLElement, settings: AutoScaleSettings): Preview {
  const root = createRoot(host);
  const update = (next: AutoScaleSettings): void => {
    root.render(
      <StrictMode>
        <Screen settings={next}>
          <span>Saturn</span>
        </Screen>
      </StrictMode>
    );
  };
  update(settings);
  return { update, destroy: (): void => root.unmount() };
}
