# @jasw/screen-auto-scaling

Screen Auto Scaling 是一个用于**可视化大屏**的自动缩放插件。你可以按设计稿的固定尺寸排布图表和文字，同一套布局既能全屏展示，也能嵌入后台页面或弹窗。

插件监听外层容器的尺寸变化，只缩放指定的画布。默认等比缩放并居中，也支持拉伸铺满。插件不依赖特定框架，可用于原生 JavaScript、React、Vue 3 等项目。

**[在线预览](https://jasw555.github.io/screen-auto-scaling/)** · [原生 JavaScript](#原生-javascript) · [React](#react) · [Vue 3](#vue-3) · [API](#api) · [本地开发](#本地开发)

[![等比适配效果，左侧显示容器和画布尺寸，右侧可调节缩放模式与宽高](https://raw.githubusercontent.com/jasw555/screen-auto-scaling/main/docs/preview.png)](https://jasw555.github.io/screen-auto-scaling/)

## 安装

```sh
pnpm add @jasw/screen-auto-scaling
```

也可以使用 `npm install @jasw/screen-auto-scaling`。包内包含 ES 模块和 TypeScript 类型声明，无运行时依赖。

## 布局

外层 `container` 决定有多少空间可以用，内层 `target` 按设计稿宽高布局。插件把 `width`、`height`、`transform-origin` 和 `transform` 写到内层画布上。外层的宽高和滚动方式由页面控制。

下面三个示例都使用这段 CSS。把它加入页面样式表，或保存为 `screen.css` 引入。

```css
.viewport {
  width: 100%;
  height: 60vh;
  min-width: 0;
  min-height: 0;
  overflow: clip;
}

.viewport[data-enabled='false'] {
  overflow: auto;
}

.canvas {
  position: relative;
  box-sizing: border-box;
  flex: none;
}
```

全屏展示可把高度改为 `100dvh`。如果用 `100%`，父级要有确定的高度。让画布从容器左上角开始布局，居中偏移交给插件计算。

## 原生 JavaScript

将 `node_modules/@jasw/screen-auto-scaling/dist/index.js` 复制到 HTML 同级目录，通过本地 HTTP 服务打开页面。使用打包工具时，将导入路径换成 `@jasw/screen-auto-scaling` 即可。

```html
<link rel="stylesheet" href="./screen.css" />
<label>
  <input id="fit" type="checkbox" checked />
  自动缩放
</label>
<div class="viewport">
  <div class="canvas">园区能耗总览</div>
</div>

<script type="module">
  import { createAutoScale } from './index.js';

  const fit = document.querySelector('#fit');
  const container = document.querySelector('.viewport');
  const target = container.querySelector('.canvas');
  const scale = createAutoScale({ container, target, designWidth: 1920, designHeight: 1080 });

  fit.onchange = () => {
    container.dataset.enabled = String(fit.checked);
    scale.update({ enabled: fit.checked });
  };
</script>
```

如果画布会从页面移除，移除前调用 `scale.destroy()` 并解绑页面自己的事件。可参考[原生示例](https://github.com/jasw555/screen-auto-scaling/blob/main/examples/vanilla.js)。

## React

把下面的组件放在 `Screen.tsx` 中。父组件可以通过 `<Screen enabled={autoFit}>…</Screen>` 切换缩放，画布里的图表和输入状态会保留。

```tsx
import { useLayoutEffect, useRef, type ReactNode, type JSX } from 'react';
import { createAutoScale, type AutoScaleInstance } from '@jasw/screen-auto-scaling';
import './screen.css';

export interface ScreenProps {
  enabled: boolean;
  children: ReactNode;
}

export function Screen({ enabled, children }: ScreenProps): JSX.Element {
  const viewport = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const scale = useRef<AutoScaleInstance | null>(null);

  useLayoutEffect((): void => {
    const container = viewport.current;
    const target = canvas.current;
    if (!container || !target) return;
    if (scale.current) {
      scale.current.update({ enabled });
    } else {
      scale.current = createAutoScale({ container, target, enabled, designWidth: 1920, designHeight: 1080 });
    }
  }, [enabled]);

  useLayoutEffect(
    () => () => {
      scale.current?.destroy();
      scale.current = null;
    },
    []
  );

  return (
    <div ref={viewport} className="viewport" data-enabled={enabled}>
      <div ref={canvas} className="canvas">
        {children}
      </div>
    </div>
  );
}
```

切换 `enabled` 时，第一个 `useLayoutEffect` 调用 `update()` 复用当前实例。[React 会在依赖变化时先执行上一次的清理函数](https://react.dev/reference/react/useLayoutEffect#parameters)，所以示例用第二个 `useLayoutEffect` 单独注册卸载时的清理函数，避免每次切换都重建实例。

需要同时更新设计尺寸、模式或回调时，参见[支持完整配置的 React 组件](https://github.com/jasw555/screen-auto-scaling/blob/main/examples/react/Screen.tsx)。

## Vue 3

将下面的组件保存为 `Screen.vue`，父组件通过 `<Screen :enabled="autoFit">…</Screen>` 传入缩放开关。使用 `flush: 'post'`，让插件在滚动样式更新后测量容器。

```vue
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { createAutoScale, type AutoScaleInstance } from '@jasw/screen-auto-scaling';
import './screen.css';

const props = defineProps<{ enabled: boolean }>();
const viewport = ref<HTMLElement | null>(null);
const canvas = ref<HTMLElement | null>(null);
let scale: AutoScaleInstance | undefined;

onMounted((): void => {
  if (!viewport.value || !canvas.value) return;
  scale = createAutoScale({
    container: viewport.value,
    target: canvas.value,
    designWidth: 1920,
    designHeight: 1080,
    enabled: props.enabled,
  });
});

watch(
  () => props.enabled,
  (enabled: boolean): void => scale?.update({ enabled }),
  { flush: 'post' }
);
onBeforeUnmount((): void => scale?.destroy());
</script>

<template>
  <div ref="viewport" class="viewport" :data-enabled="props.enabled">
    <div ref="canvas" class="canvas"><slot /></div>
  </div>
</template>
```

[完整的 Vue 组件](https://github.com/jasw555/screen-auto-scaling/blob/main/examples/vue/Screen.vue)接受一个响应式 `settings` 对象，切换画布尺寸时无需重建实例。

## API

`createAutoScale(options)` 在 DOM 挂载后调用，返回一个 `AutoScaleInstance`。所有尺寸和偏移都使用 CSS 像素。

| 参数                          | 默认值      | 用法                                                                        |
| ----------------------------- | ----------- | --------------------------------------------------------------------------- |
| `container`                   | 必填        | 外层 HTML 元素。测量内容区，排除边框、内边距和占位滚动条                    |
| `target`                      | 必填        | 容器中的画布元素，建议作为直接子节点。同一画布只能绑定一个实例              |
| `designWidth`、`designHeight` | 必填        | 设计稿宽高，均为大于零的有限数值，允许小数                                  |
| `enabled`                     | `true`      | 设为 `false` 后按原尺寸从左上角显示，继续监听容器                           |
| `mode`                        | `'contain'` | `contain` 保持比例，完整显示。使用 `stretch` 可以铺满容器，圆形可能变成椭圆 |
| `align`                       | `'center'`  | 等比缩放时可选 `center` 或 `top-left`                                       |
| `onChange`                    | 无          | 首次测量成功及结果变化时同步调用，参数为只读的 `AutoScaleMetrics`           |

例如，把 1920 × 1080 的画布放进 1280 × 800 的容器。默认的 `contain` 会将画布等比缩放到 1280 × 720，上下各留 40px。改用 `stretch` 后，画布会铺满 1280 × 800 的区域。

### 更新与销毁

```ts
scale.update({ mode: 'contain', align: 'top-left' });
scale.update({ designWidth: 5120, designHeight: 1440 });
scale.refresh();
const metrics = scale.getMetrics();
```

- `update(patch)` 只改传入的设置。参数校验失败时抛出异常，原配置继续生效。
- `refresh()` 立即重算。容器自身的宽高变化由 `ResizeObserver` 自动处理，同一帧内的多次通知会合并。
- `getMetrics()` 返回最近一次结果，首次有效测量前和销毁后返回 `null`。
- `destroy()` 停止监听、取消待执行的动画帧，并恢复画布原来的内联样式。需要更换任一节点时，先销毁旧实例再创建新实例。

### 读取尺寸

| 字段                                | 含义                                     |
| ----------------------------------- | ---------------------------------------- |
| `enabled`                           | 是否开启缩放                             |
| `containerWidth`、`containerHeight` | 容器可用宽高                             |
| `designWidth`、`designHeight`       | 画布布局宽高                             |
| `renderedWidth`、`renderedHeight`   | 应用本次缩放后的显示宽高                 |
| `scaleX`、`scaleY`                  | 实际缩放倍率，关闭时均为 1               |
| `offsetX`、`offsetY`                | 相对容器内容区左上角的偏移，关闭时均为 0 |

[类型定义](https://github.com/jasw555/screen-auto-scaling/blob/main/src/types.ts)中列出了可导入的参数、实例和返回值类型。

## 常见问题

**为什么关掉缩放后只能看到一部分内容？** 关闭后画布保留设计宽高。要查看超出部分，像示例那样同步切换外层的 `overflow`。如果希望由页面 CSS 重新决定画布大小，调用 `destroy()`。

**放在隐藏标签页或弹窗中会怎样？** 首次挂载就会写入设计宽高。容器宽高为零时等待有效尺寸。之前测量成功过的画布会保留上次结果，隐藏期间修改配置会沿用上次可用尺寸，显示后按实际尺寸重算。

**弹出层没有跟着画布缩放怎么办？** 把需要同步缩放的下拉菜单、Tooltip、React Portal 或 Vue Teleport 挂载到画布内部。画布的 `transform` 由插件维护，业务动画可以放在子元素上。

**服务端渲染可以导入吗？** 模块加载时不访问 DOM。请在浏览器挂载完成后创建实例，运行环境需要支持 `ResizeObserver` 和 `requestAnimationFrame`。

## 本地开发

使用 Node.js 24 和 pnpm 11.18。示例页可以切换原生 JS、React 和 Vue，分别调整容器和画布的尺寸。

```sh
git clone https://github.com/jasw555/screen-auto-scaling.git
cd screen-auto-scaling
pnpm install --frozen-lockfile
pnpm dev
```

首次跑浏览器测试前执行 `pnpm exec playwright install chromium`。运行 `pnpm check` 会依次检查格式、TypeScript 和 Vue 类型，构建插件，执行单元测试与浏览器测试，最后构建示例页。

| 命令              | 输出                                   |
| ----------------- | -------------------------------------- |
| `pnpm build`      | `dist/index.js` 和类型声明             |
| `pnpm build:demo` | `demo-dist/`，可放在静态站点的子目录下 |
| `pnpm pack:local` | `release/` 中的本地安装包              |

要在其他项目中试用本地修改，先运行 `pnpm pack:local`，再到目标项目中执行 `pnpm add <压缩包路径>`，路径指向 `release/` 下生成的 `.tgz` 文件。

每次推送到 `main` 分支后，[GitHub Actions](https://github.com/jasw555/screen-auto-scaling/actions/workflows/pages.yml) 会运行 `pnpm build:demo`，将 `demo-dist/` 发布到 [GitHub Pages](https://jasw555.github.io/screen-auto-scaling/)。无需手动提交构建产物。
