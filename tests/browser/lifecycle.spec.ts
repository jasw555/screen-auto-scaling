import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';

type Plugin = typeof import('@jasw/screen-auto-scaling');
const entry = '/lib/index.js';

test.beforeEach(async ({ page }): Promise<void> => {
  await page.route('**/test.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><body><div id="root"><div id="box"><div id="canvas"></div></div></div></body>',
    })
  );
  await page.route('**/lib/index.js', (route) =>
    route.fulfill({ path: resolve('dist/index.js'), contentType: 'text/javascript' })
  );
  await page.goto('/test.html');
});

test('从零尺寸启动，隐藏时保留最后结果，容器单独恢复后自动重算', async ({ page }): Promise<void> => {
  const result = await page.evaluate(async (path: string) => {
    const { createAutoScale }: Plugin = await import(path);
    const container = document.querySelector<HTMLElement>('#box')!;
    const target = document.querySelector<HTMLElement>('#canvas')!;
    container.style.cssText = 'width:0;height:400px;overflow:clip';
    const events: number[] = [];
    const scale = createAutoScale({
      container,
      target,
      designWidth: 800,
      designHeight: 400,
      onChange: (data): void => {
        events.push(data.scaleX);
      },
    });
    const first = scale.getMetrics();
    const designAtMount = [target.style.width, target.style.height];
    const settle = (): Promise<void> =>
      new Promise((done): void => {
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done())));
      });
    container.style.width = '400px';
    await settle();
    const previous = scale.getMetrics();
    container.hidden = true;
    await settle();
    const preserved = scale.getMetrics() === previous;
    const transform = target.style.transform;
    container.style.width = '800px';
    container.hidden = false;
    await settle();
    scale.refresh();
    scale.update({ enabled: true });
    return { first, designAtMount, preserved, transform, events, final: scale.getMetrics() };
  }, entry);
  expect(result.first).toBeNull();
  expect(result.designAtMount).toEqual(['800px', '400px']);
  expect(result.preserved).toBe(true);
  expect(result.transform).toContain('0.5');
  expect(result.events).toEqual([0.5, 1]);
  expect(result.final).toMatchObject({ offsetY: 0, containerWidth: 800, scaleY: 1 });
});

test('小数设计尺寸、容器内边距与边框、祖先变换以及多个实例互不干扰', async ({ page }): Promise<void> => {
  const result = await page.evaluate(async (path: string) => {
    const { createAutoScale }: Plugin = await import(path);
    const container = document.querySelector<HTMLElement>('#box')!;
    const target = document.querySelector<HTMLElement>('#canvas')!;
    const root = document.querySelector<HTMLElement>('#root')!;
    root.style.transform = 'scale(0.5)';
    const initial =
      'box-sizing:border-box;width:544.5px;height:184px;border:2px solid;padding:10px;overflow:clip';
    container.style.cssText = initial;
    const before = container.style.cssText;
    const other = document.createElement('div');
    const inner = document.createElement('div');
    other.append(inner);
    root.append(other);
    other.style.cssText = 'width:160px;height:180px;overflow:clip';
    const main = createAutoScale({
      container,
      target,
      designWidth: 520.5,
      designHeight: 320,
      align: 'top-left',
    });
    const popup = createAutoScale({
      container: other,
      target: inner,
      designWidth: 320,
      designHeight: 335.35,
    });
    const first = main.getMetrics();
    const second = popup.getMetrics();
    main.update({ enabled: false });
    const disabled = main.getMetrics();
    main.destroy();
    return {
      first,
      second,
      disabled,
      same: second === popup.getMetrics(),
      unchanged: container.style.cssText === before,
      parent: root.style.cssText,
      body: document.body.style.cssText,
    };
  }, entry);
  expect(result.first).toMatchObject({
    containerWidth: 520.5,
    containerHeight: 160,
    renderedWidth: 260.25,
    offsetX: 0,
  });
  expect(result.second).toMatchObject({ designHeight: 335.35, scaleX: 0.5, renderedHeight: 167.675 });
  expect(result.disabled).toMatchObject({ scaleX: 1, scaleY: 1, renderedWidth: 520.5, renderedHeight: 320 });
  expect(result.same && result.unchanged).toBe(true);
  expect(result.body).toBe('');
  expect(result.parent).toBe('transform: scale(0.5);');
});

test('拒绝重复绑定和错误更新，销毁只恢复接管的样式，允许再次绑定', async ({ page }): Promise<void> => {
  const result = await page.evaluate(async (path: string) => {
    const { createAutoScale }: Plugin = await import(path);
    const container = document.querySelector<HTMLElement>('#box')!;
    const target = document.querySelector<HTMLElement>('#canvas')!;
    container.style.cssText = 'width:640px;height:480px;overflow:clip';
    target.style.cssText =
      'width:83% !important;height:120px;transform:rotate(4deg);transform-origin:right top';
    const options = { container, target, designWidth: 1280, designHeight: 800 };
    const failures: string[] = [];
    const reject = (fn: () => unknown): void => {
      try {
        fn();
      } catch (error: unknown) {
        if (error instanceof Error) failures.push(error.message);
      }
    };
    reject(() => createAutoScale({ ...options, target: container }));
    reject(() => createAutoScale({ ...options, target: document.body }));
    reject(() =>
      createAutoScale({
        ...options,
        onChange: (): never => {
          throw new Error('回调异常');
        },
      })
    );
    let changes = 0;
    const instance = createAutoScale({
      ...options,
      onChange: (): void => {
        changes++;
      },
    });
    reject(() => createAutoScale(options));
    const current = instance.getMetrics();
    reject(() => instance.update({ designWidth: 500, designHeight: 0 }));
    instance.refresh();
    const stable = current === instance.getMetrics();
    target.style.color = 'red';
    container.style.width = '300px';
    instance.destroy();
    instance.update({ enabled: false });
    instance.refresh();
    const next = createAutoScale(options);
    instance.destroy();
    const rebound = target.style.width;
    next.destroy();
    await new Promise<void>((done): void => {
      requestAnimationFrame(() => requestAnimationFrame(() => done()));
    });
    return {
      changes,
      failures,
      stable,
      rebound,
      end: instance.getMetrics(),
      width: target.style.width,
      priority: target.style.getPropertyPriority('width'),
      height: target.style.height,
      transform: target.style.transform,
      origin: target.style.transformOrigin,
      color: target.style.color,
    };
  }, entry);
  expect(result.failures).toEqual([
    expect.stringContaining('target'),
    expect.stringContaining('target'),
    '回调异常',
    expect.stringContaining('已绑定'),
    expect.stringContaining('designHeight'),
  ]);
  expect(result).toMatchObject({
    stable: true,
    changes: 1,
    end: null,
    rebound: '1280px',
    width: '83%',
    priority: 'important',
    height: '120px',
    transform: 'rotate(4deg)',
    origin: 'right top',
    color: 'red',
  });
});

test('隐藏时关掉缩放，同一帧按原尺寸显示也应用新配置', async ({ page }): Promise<void> => {
  const result = await page.evaluate(async (path: string) => {
    const { createAutoScale }: Plugin = await import(path);
    const container = document.querySelector<HTMLElement>('#box')!;
    const target = document.querySelector<HTMLElement>('#canvas')!;
    container.style.cssText = 'width:400px;height:200px;overflow:clip';
    const instance = createAutoScale({ container, target, designWidth: 800, designHeight: 400 });
    // 在同一个任务中直接读取结果，避免后续尺寸通知掩盖 update 未生效的问题。
    container.hidden = true;
    instance.update({ enabled: false, designWidth: 1200 });
    container.hidden = false;
    return {
      width: target.getBoundingClientRect().width,
      transform: target.style.transform,
      metrics: instance.getMetrics(),
    };
  }, entry);
  expect(result).toMatchObject({
    width: 1200,
    transform: 'none',
    metrics: { enabled: false, designWidth: 1200, scaleX: 1 },
  });
});
