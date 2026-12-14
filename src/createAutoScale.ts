import { calculateScale, resolveSettings } from './calculateScale.js';
import { measureContainer } from './measureContainer.js';
import type { AutoScaleInstance, AutoScaleMetrics, AutoScaleOptions, AutoScaleSettings } from './types.js';

const activeTargets = new WeakSet<HTMLElement>();

function rememberStyles(style: CSSStyleDeclaration): () => void {
  const entries = ['width', 'height', 'transform-origin', 'transform'].map((name: string) => ({
    name,
    value: style.getPropertyValue(name),
    priority: style.getPropertyPriority(name),
  }));
  return (): void => {
    for (const { name, value, priority } of entries) style.setProperty(name, value, priority);
  };
}

function sameTransform(a: AutoScaleMetrics, b: AutoScaleMetrics): boolean {
  return (
    a.enabled === b.enabled &&
    a.scaleX === b.scaleX &&
    a.scaleY === b.scaleY &&
    a.offsetX === b.offsetX &&
    a.offsetY === b.offsetY
  );
}

function render(style: CSSStyleDeclaration, next: AutoScaleMetrics, last: AutoScaleMetrics | null): boolean {
  if (last && sameTransform(next, last)) {
    return (
      next.containerWidth !== last.containerWidth ||
      next.containerHeight !== last.containerHeight ||
      next.designWidth !== last.designWidth ||
      next.designHeight !== last.designHeight
    );
  }
  style.transform = next.enabled
    ? `translate(${next.offsetX}px, ${next.offsetY}px) scale(${next.scaleX}, ${next.scaleY})`
    : 'none';
  return true;
}

/** 挂载后创建实例。容器提供可用空间，只有目标画布的尺寸和变换会被修改。 */
export function createAutoScale(options: AutoScaleOptions): AutoScaleInstance {
  const { container, target } = options;
  const view = container?.ownerDocument?.defaultView;
  if (!view || !(container instanceof view.HTMLElement)) {
    throw new TypeError('container 必须是有效的 HTML 元素');
  }
  if (!(target instanceof view.HTMLElement) || target === container || !container.contains(target)) {
    throw new TypeError('target 必须是 container 内部的独立 HTML 元素');
  }
  if (activeTargets.has(target)) throw new Error('该画布已绑定缩放实例，请先调用 destroy()');

  const { style } = target;
  const restore = rememberStyles(style);
  let settings = resolveSettings(options);
  let metrics: AutoScaleMetrics | null = null;
  let frame: number | undefined;
  let destroyed = false;

  const refresh = (): void => {
    if (destroyed) return;
    let [width, height] = measureContainer(container);
    // 同一帧内隐藏又显示可能没有尺寸通知。隐藏期间改配置时沿用上次有效尺寸。
    if (width <= 0 || height <= 0) {
      if (!metrics) return;
      ({ containerWidth: width, containerHeight: height } = metrics);
    }
    const next = calculateScale(width, height, settings);
    if (!next || !render(style, next, metrics)) return;
    metrics = next;
    settings.onChange?.(next);
  };

  const observer = new view.ResizeObserver((): void => {
    if (destroyed || frame !== undefined) return;
    frame = view.requestAnimationFrame((): void => {
      frame = undefined;
      refresh();
    });
  });

  const destroy = (): void => {
    if (destroyed) return;
    destroyed = true;
    observer.disconnect();
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    activeTargets.delete(target);
    restore();
    metrics = null;
  };

  const update = (patch: Partial<AutoScaleSettings>): void => {
    if (destroyed) return;
    const next = resolveSettings({ ...settings, ...patch });
    if (settings.designWidth !== next.designWidth) style.width = next.designWidth + 'px';
    if (settings.designHeight !== next.designHeight) style.height = next.designHeight + 'px';
    if (!metrics && !next.enabled) style.transform = 'none';
    settings = next;
    refresh();
  };

  activeTargets.add(target);
  try {
    style.width = settings.designWidth + 'px';
    style.height = settings.designHeight + 'px';
    style.transformOrigin = 'top left';
    if (!settings.enabled) style.transform = 'none';
    observer.observe(container);
    refresh();
  } catch (error) {
    // 首次 onChange 可能抛错，此时调用方还拿不到实例。
    destroy();
    throw error;
  }

  return { update, refresh, getMetrics: (): AutoScaleMetrics | null => metrics, destroy };
}
