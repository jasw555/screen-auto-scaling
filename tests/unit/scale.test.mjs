import assert from 'node:assert/strict';
import test from 'node:test';
import { createAutoScale } from '@jasw/screen-auto-scaling';
import { calculateScale, resolveSettings } from '../../src/calculateScale.ts';

const design = { designWidth: 1920, designHeight: 1080 };
const defaults = resolveSettings(design);

test('入口可以在没有 DOM 的环境导入，拒绝无效挂载点', () => {
  // @ts-expect-error 原生调用者可能传入查询失败的节点，运行时也要拒绝。
  assert.throws(() => createAutoScale({ ...design, container: null, target: null }), /container/);
});

test('默认等比居中，限制轴贴边，快照只读', () => {
  const value = calculateScale(1280, 800, defaults);
  assert.deepEqual(value, {
    ...design,
    enabled: true,
    containerWidth: 1280,
    containerHeight: 800,
    scaleX: 2 / 3,
    scaleY: 2 / 3,
    offsetX: 0,
    offsetY: 40,
    renderedWidth: 1280,
    renderedHeight: 720,
  });
  assert.equal(Object.isFrozen(value), true);
  assert.equal(calculateScale(4000, 2160, defaults)?.offsetX, 80);
});

test('左上角对齐和非等比拉伸', () => {
  const left = calculateScale(1280, 800, resolveSettings({ ...design, align: 'top-left' }));
  assert.ok(left);
  assert.deepEqual([left.offsetX, left.offsetY, left.renderedHeight], [0, 0, 720]);
  const fill = calculateScale(1280, 800, resolveSettings({ ...design, mode: 'stretch' }));
  assert.ok(fill);
  assert.deepEqual([fill.scaleX, fill.scaleY, fill.renderedHeight], [2 / 3, 800 / 1080, 800]);
});

test('关闭缩放时无论容器大小，均保持原始小数尺寸', () => {
  const off = resolveSettings({ designWidth: 520.5, designHeight: 335.35, enabled: false });
  for (const width of [210, 800]) {
    const m = calculateScale(width, width, off);
    assert.ok(m);
    assert.deepEqual(
      [m.scaleX, m.scaleY, m.offsetX, m.offsetY, m.renderedWidth, m.renderedHeight],
      [1, 1, 0, 0, 520.5, 335.35]
    );
  }
});

test('容器无效时不输出快照，配置无效时直接报错', () => {
  assert.equal(
    calculateScale(120, 50, resolveSettings({ ...design, designWidth: Number.MIN_VALUE, mode: 'stretch' })),
    null
  );
  for (const width of [0, -1, NaN, Infinity]) {
    assert.equal(calculateScale(width, 120, defaults), null);
    assert.equal(calculateScale(120, width, defaults), null);
    assert.throws(() => resolveSettings({ ...design, designWidth: width }), /designWidth/);
  }
  for (const [key, value] of Object.entries({
    designHeight: '1080',
    mode: 'cover',
    align: null,
    enabled: 1,
    onChange: 1,
  })) {
    assert.throws(() => resolveSettings({ ...design, [key]: value }), new RegExp(key));
  }
});
