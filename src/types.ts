export type ScaleMode = 'contain' | 'stretch';
export type ScaleAlign = 'center' | 'top-left';

export interface AutoScaleMetrics {
  readonly enabled: boolean;
  readonly containerWidth: number;
  readonly containerHeight: number;
  readonly designWidth: number;
  readonly designHeight: number;
  /** 实际应用的倍率。关闭缩放时两个方向均为 1。 */
  readonly scaleX: number;
  readonly scaleY: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly renderedWidth: number;
  readonly renderedHeight: number;
}

export interface AutoScaleSettings {
  /** 内部画布的布局宽高，必须为正有限数，关闭缩放时仍生效。 */
  designWidth: number;
  designHeight: number;
  /** 默认开启。 */
  enabled?: boolean;
  /** 默认 contain，等比完整展示。stretch 分别缩放两轴。 */
  mode?: ScaleMode;
  /** 只在 contain 下生效，默认居中。 */
  align?: ScaleAlign;
  /** 首次有效测量及结果变化后同步调用，接收只读快照。 */
  onChange?: (metrics: AutoScaleMetrics) => void;
}

export interface AutoScaleOptions extends AutoScaleSettings {
  /** 由外部布局决定尺寸和溢出策略，插件仅读取其内容区。 */
  container: HTMLElement;
  /** 容器内用于缩放的画布，建议使用没有外边距的直接子元素。 */
  target: HTMLElement;
}

export interface AutoScaleInstance {
  /** 只修改传入的设置。隐藏时使用上次有效的容器尺寸。 */
  update(options: Partial<AutoScaleSettings>): void;
  /** 立即重新测量。 */
  refresh(): void;
  /** 首次有效测量前及销毁后返回 null。 */
  getMetrics(): AutoScaleMetrics | null;
  /** 断开观察，恢复原有内联样式。重复调用不会产生副作用。 */
  destroy(): void;
}
