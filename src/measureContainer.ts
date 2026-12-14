// clientWidth/Height 会取整。保留计算样式的小数，在滚动条占据空间时以实际可用区为准。
function contentSize(
  client: number,
  size: string,
  padding: number,
  border: number,
  borderBox: boolean
): number {
  const available = client - padding;
  const computed = Number.parseFloat(size) - (borderBox ? border + padding : 0);
  return Math.abs(computed - available) <= 0.5 ? computed : available;
}

export function measureContainer(container: HTMLElement): [number, number] {
  const view = container.ownerDocument.defaultView;
  if (!view || !container.getClientRects().length) return [0, 0];
  const style = view.getComputedStyle(container);
  const borderBox = style.boxSizing === 'border-box';
  const px = Number.parseFloat;
  return [
    contentSize(
      container.clientWidth,
      style.width,
      px(style.paddingLeft) + px(style.paddingRight),
      px(style.borderLeftWidth) + px(style.borderRightWidth),
      borderBox
    ),
    contentSize(
      container.clientHeight,
      style.height,
      px(style.paddingTop) + px(style.paddingBottom),
      px(style.borderTopWidth) + px(style.borderBottomWidth),
      borderBox
    ),
  ];
}
