import { createApp, h, shallowRef, type VNode } from 'vue';
import type { AutoScaleSettings } from '@jasw/screen-auto-scaling';
import type { Preview } from '../preview.js';
import Screen from './Screen.vue';

export function mount(host: HTMLElement, initial: AutoScaleSettings): Preview {
  const settings = shallowRef(initial);
  const app = createApp((): VNode =>
    h(Screen, { settings: settings.value }, (): VNode => h('span', 'Saturn'))
  );
  app.mount(host);
  return {
    update(next: AutoScaleSettings): void {
      settings.value = next;
    },
    destroy(): void {
      app.unmount();
    },
  };
}
