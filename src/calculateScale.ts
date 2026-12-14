import type { AutoScaleMetrics, AutoScaleSettings } from './types.js';

type Settings = Required<Omit<AutoScaleSettings, 'onChange'>> & Pick<AutoScaleSettings, 'onChange'>;

export function resolveSettings(input: AutoScaleSettings): Settings {
  const { designWidth, designHeight, enabled = true, mode = 'contain', align = 'center', onChange } = input;
  for (const [name, value] of Object.entries({ designWidth, designHeight })) {
    if (!Number.isFinite(value) || value <= 0) throw new RangeError(name + ' 必须是大于 0 的有限数值');
  }
  if (typeof enabled !== 'boolean') throw new TypeError('enabled 必须是布尔值');
  if (mode !== 'contain' && mode !== 'stretch') throw new TypeError('mode 仅支持 contain 或 stretch');
  if (align !== 'center' && align !== 'top-left') throw new TypeError('align 仅支持 center 或 top-left');
  if (onChange !== undefined && typeof onChange !== 'function') throw new TypeError('onChange 必须是函数');
  return { designWidth, designHeight, enabled, mode, align, onChange };
}

export function calculateScale(
  containerWidth: number,
  containerHeight: number,
  options: Settings
): AutoScaleMetrics | null {
  if (
    ![containerWidth, containerHeight].every((size: number): boolean => Number.isFinite(size) && size > 0)
  ) {
    return null;
  }

  const { enabled, designWidth, designHeight, mode, align } = options;
  const x = enabled ? containerWidth / designWidth : 1;
  const y = enabled ? containerHeight / designHeight : 1;
  const uniform = Math.min(x, y);
  const scaleX = mode === 'contain' ? uniform : x;
  const scaleY = mode === 'contain' ? uniform : y;

  if (!Number.isFinite(scaleX) || !Number.isFinite(scaleY) || scaleX <= 0 || scaleY <= 0) return null;

  // 贴边的轴直接使用容器尺寸，避免浮点残差产生微小偏移。
  const renderedWidth = enabled && scaleX === x ? containerWidth : designWidth * scaleX;
  const renderedHeight = enabled && scaleY === y ? containerHeight : designHeight * scaleY;
  const center = enabled && mode === 'contain' && align === 'center';
  return Object.freeze({
    enabled,
    containerWidth,
    containerHeight,
    designWidth,
    designHeight,
    scaleX,
    scaleY,
    renderedWidth,
    renderedHeight,
    offsetX: center ? (containerWidth - renderedWidth) / 2 : 0,
    offsetY: center ? (containerHeight - renderedHeight) / 2 : 0,
  });
}
