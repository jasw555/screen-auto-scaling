import { createAutoScale } from '@jasw/screen-auto-scaling';
import './screen.css';

/**
 * @param {HTMLElement} host
 * @param {import('@jasw/screen-auto-scaling').AutoScaleSettings} settings
 * @returns {import('./preview.js').Preview}
 */
export function mount(host, settings) {
  const container = document.createElement('div');
  const target = document.createElement('div');
  container.className = 'viewport';
  target.className = 'canvas';
  const title = document.createElement('span');
  title.textContent = 'Saturn';
  target.append(title);
  container.append(target);
  host.append(container);

  /** @param {boolean} [enabled] */
  function setScrolling(enabled = true) {
    container.dataset.enabled = String(enabled);
    container.tabIndex = enabled ? -1 : 0;
  }
  setScrolling(settings.enabled);
  const scale = createAutoScale({ ...settings, container, target });
  return {
    update(next) {
      setScrolling(next.enabled);
      scale.update(next);
    },
    destroy() {
      scale.destroy();
      container.remove();
    },
  };
}
