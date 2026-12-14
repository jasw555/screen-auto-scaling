import type { AutoScaleSettings } from '@jasw/screen-auto-scaling';

export interface Preview {
  update(settings: AutoScaleSettings): void;
  destroy(): void;
}
