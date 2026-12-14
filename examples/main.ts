import type { AutoScaleMetrics, AutoScaleSettings } from '@jasw/screen-auto-scaling';
import type { Preview } from './preview.js';

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error('找不到节点 ' + selector);
  return node;
}

const host = element('#preview');
const form = element<HTMLFormElement>('#controls');
const enabled = element<HTMLInputElement>('#enabled');
const width = element<HTMLInputElement>('#width');
const height = element<HTMLInputElement>('#height');
const containerSize = element('#container-size');
const renderedSize = element('#rendered-size');
const scaleValue = element('#scale');
const presets = document.querySelectorAll<HTMLButtonElement>('[data-size]');
const engines = document.querySelectorAll<HTMLButtonElement>('[data-engine]');
let preview: Preview | undefined;
let generation = 0;
let activeEngine: string | undefined;

const pixels = new Intl.NumberFormat('zh-CN', { useGrouping: false, maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 2 });

function showMetrics(metrics: AutoScaleMetrics): void {
  const { containerWidth, containerHeight, renderedWidth, renderedHeight, scaleX, scaleY } = metrics;
  containerSize.textContent = pixels.format(containerWidth) + ' × ' + pixels.format(containerHeight);
  renderedSize.textContent = pixels.format(renderedWidth) + ' × ' + pixels.format(renderedHeight);
  scaleValue.textContent = percent.format(scaleX) + ' / ' + percent.format(scaleY);
}

function updateBox(): void {
  for (const axis of ['width', 'height'] as const) {
    const slider = element<HTMLInputElement>('#box-' + axis);
    const value = slider.value + '%';
    host.style[axis] = value;
    element('#box-' + axis + '-value').textContent = value;
    const fill = (slider.valueAsNumber - Number(slider.min)) / (Number(slider.max) - Number(slider.min));
    slider.style.setProperty('--fill', fill * 100 + '%');
  }
}

function readSettings(): AutoScaleSettings {
  const mode = element<HTMLInputElement>('input[value=stretch]').checked ? 'stretch' : 'contain';
  const align = element<HTMLInputElement>('input[value=center]').checked ? 'center' : 'top-left';
  element<HTMLFieldSetElement>('#mode').disabled = !enabled.checked;
  element<HTMLFieldSetElement>('#align').disabled = !enabled.checked || mode === 'stretch';
  const designWidth = width.valueAsNumber;
  const designHeight = height.valueAsNumber;
  for (const button of presets) {
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.size === [designWidth, designHeight].join(','))
    );
  }
  host.style.setProperty('--design-size', '"' + designWidth + ' × ' + designHeight + '"');
  return { enabled: enabled.checked, designWidth, designHeight, mode, align, onChange: showMetrics };
}

async function switchEngine(engine: string): Promise<void> {
  // 点回当前框架也要作废尚未完成的异步加载。
  const request = ++generation;
  if (engine === activeEngine) return;
  const adapter = await (engine === 'react'
    ? import('./react/index.js')
    : engine === 'vue'
      ? import('./vue/index.js')
      : import('./vanilla.js'));
  if (request !== generation || !form.reportValidity()) return;
  preview?.destroy();
  preview = adapter.mount(host, readSettings());
  activeEngine = engine;
  for (const button of engines) button.setAttribute('aria-pressed', String(button.dataset.engine === engine));
}

form.addEventListener('submit', (event: SubmitEvent): void => event.preventDefault());
form.addEventListener('input', (event: Event): void => {
  if (event.target instanceof HTMLInputElement && event.target.type === 'range') updateBox();
  else if (form.checkValidity()) preview?.update(readSettings());
});
for (const button of presets) {
  button.addEventListener('click', (): void => {
    const [w, h] = button.dataset.size?.split(',') ?? [];
    if (!w || !h) return;
    width.value = w;
    height.value = h;
    preview?.update(readSettings());
  });
}
for (const button of engines) {
  button.addEventListener('click', (): void => {
    void switchEngine(button.dataset.engine ?? 'vanilla');
  });
}
element('#reset-settings').addEventListener('click', (): void => {
  form.reset();
  updateBox();
  preview?.update(readSettings());
});
const expand = element<HTMLButtonElement>('#expand');
if (!document.fullscreenEnabled) expand.hidden = true;
expand.addEventListener('click', (): void => {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void element('.preview').requestFullscreen();
});
document.addEventListener('fullscreenchange', (): void => {
  expand.title = document.fullscreenElement ? '退出全屏' : '全屏预览';
  expand.setAttribute('aria-label', expand.title);
});

updateBox();
void switchEngine('vanilla');
if (import.meta.hot)
  import.meta.hot.dispose((): void => {
    generation++;
    preview?.destroy();
  });
