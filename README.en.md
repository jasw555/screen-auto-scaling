# @jasw/screen-auto-scaling

[简体中文](https://github.com/jasw555/screen-auto-scaling/blob/main/README.md) · **English**

Screen Auto Scaling fits a **fixed-size HTML dashboard** to its container. Lay out your charts and text at the dimensions in your design, then use the same layout on a full-screen display, inside an admin page, or in a dialog.

The library watches the container for size changes and scales only the element you specify. By default, it centers the dashboard and preserves its aspect ratio. You can also stretch it to fill the container. It works with vanilla JavaScript, React, Vue 3, and other frameworks.

**[Live demo](https://jasw555.github.io/screen-auto-scaling/)** · [Vanilla JavaScript](#vanilla-javascript) · [React](#react) · [Vue 3](#vue-3) · [API](#api) · [Local development](#local-development)

[![A dashboard scaled to fit its container, with dimensions on the left and controls for scaling mode and size on the right](https://raw.githubusercontent.com/jasw555/screen-auto-scaling/main/docs/preview.png)](https://jasw555.github.io/screen-auto-scaling/)

## Installation

```sh
pnpm add @jasw/screen-auto-scaling
```

You can also run `npm install @jasw/screen-auto-scaling`. The package ships as an ES module with TypeScript declarations and no runtime dependencies.

## Layout

The outer `container` determines the available space. The inner `target` holds your dashboard at its design dimensions. The library sets `width`, `height`, `transform-origin`, and `transform` on the target. Your CSS controls the container's size and scrolling behavior.

All three examples use the following CSS. Save it as `screen.css` or add the rules to your existing stylesheet and omit the `screen.css` imports.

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

For a full-screen dashboard, set the container height to `100dvh`. If you use `100%`, give the parent a definite height. Position the target at the container's top-left corner so the library can calculate the offsets needed to center it.

## Vanilla JavaScript

Copy `node_modules/@jasw/screen-auto-scaling/dist/index.js` into the same directory as your HTML file and serve the page over HTTP. If you use a bundler, import from `@jasw/screen-auto-scaling` directly.

```html
<link rel="stylesheet" href="./screen.css" />
<label>
  <input id="fit" type="checkbox" checked />
  Auto-scale
</label>
<div class="viewport">
  <div class="canvas">Campus energy overview</div>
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

Before removing the dashboard from the page, call `scale.destroy()` and remove your own event listeners. See the [vanilla JavaScript example](https://github.com/jasw555/screen-auto-scaling/blob/main/examples/vanilla.js).

## React

Save this component as `Screen.tsx`. Use `<Screen enabled={autoFit}>…</Screen>` in the parent to toggle scaling without resetting charts or form inputs.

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

The first `useLayoutEffect` calls `update()` on the existing instance when `enabled` changes. [React runs the previous cleanup function when dependencies change](https://react.dev/reference/react/useLayoutEffect#parameters). Keeping cleanup in a second effect with an empty dependency array lets the component destroy the instance on unmount without recreating it on every toggle.

To update the design dimensions, scaling mode, or callback as well, see the [React component with all options](https://github.com/jasw555/screen-auto-scaling/blob/main/examples/react/Screen.tsx).

## Vue 3

Save this component as `Screen.vue` and use `<Screen :enabled="autoFit">…</Screen>` in the parent. The watcher uses `flush: 'post'` so the library measures the container after Vue updates its overflow styles.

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

The [full Vue component](https://github.com/jasw555/screen-auto-scaling/blob/main/examples/vue/Screen.vue) accepts a reactive `settings` object so you can change the design dimensions without recreating the instance.

## API

Call `createAutoScale(options)` once both elements are in the DOM. It returns an `AutoScaleInstance`. All dimensions and offsets are in CSS pixels.

| Option                        | Default     | Description                                                                                                                                     |
| ----------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `container`                   | Required    | The outer HTML element. The available space excludes borders, padding, and any space taken up by scrollbars.                                    |
| `target`                      | Required    | The HTML element to scale. It must be inside the container, ideally as a direct child. Each target can have only one active instance.           |
| `designWidth`, `designHeight` | Required    | The target's layout dimensions. Both must be positive, finite numbers. Fractional values are allowed.                                           |
| `enabled`                     | `true`      | Set to `false` to show the target at its design size in the top-left corner. The library continues to observe the container.                    |
| `mode`                        | `'contain'` | `'contain'` keeps the entire target visible and preserves its aspect ratio. `'stretch'` fills the container and can turn circles into ellipses. |
| `align`                       | `'center'`  | In `'contain'` mode, choose `'center'` or `'top-left'`.                                                                                         |
| `onChange`                    | None        | Called synchronously with a read-only `AutoScaleMetrics` snapshot after the first valid measurement and whenever the metrics change.            |

For example, a 1920 × 1080 dashboard in a 1280 × 800 container scales to 1280 × 720 in `'contain'` mode, leaving 40 px above and below. In `'stretch'` mode, it fills the entire 1280 × 800 area.

### Instance methods

```ts
scale.update({ mode: 'contain', align: 'top-left' });
scale.update({ designWidth: 5120, designHeight: 1440 });
scale.refresh();
const metrics = scale.getMetrics();
```

- `update(patch)` changes only the settings you pass in. If validation fails, it throws an error and keeps the previous settings.
- `refresh()` measures the container and recalculates the scale immediately. The library uses `ResizeObserver` to handle container resizes automatically, combining multiple notifications into one update per animation frame.
- `getMetrics()` returns the latest snapshot, or `null` before the first valid measurement and after destruction.
- `destroy()` stops observing the container, cancels any pending animation frame, and restores the target's original inline styles. To replace either element, destroy the current instance before creating a new one.

### Metrics

| Field                               | Description                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `enabled`                           | Whether scaling is enabled.                                                                            |
| `containerWidth`, `containerHeight` | Available space inside the container.                                                                  |
| `designWidth`, `designHeight`       | Target dimensions before scaling.                                                                      |
| `renderedWidth`, `renderedHeight`   | Target dimensions after scaling.                                                                       |
| `scaleX`, `scaleY`                  | Horizontal and vertical scale factors. Both are 1 when scaling is disabled.                            |
| `offsetX`, `offsetY`                | Offsets from the top-left corner of the container's content area. Both are 0 when scaling is disabled. |

See the [TypeScript declarations](https://github.com/jasw555/screen-auto-scaling/blob/main/src/types.ts) for the option, instance, and metrics types you can import.

## FAQ

**Why is part of the dashboard cut off when I disable scaling?** The target keeps its design dimensions. Switch the container's `overflow` to `auto` when disabling scaling, as shown in the examples, so users can scroll to the rest of the dashboard. Call `destroy()` to let your CSS control the target's size again.

**What happens in a hidden tab or dialog?** The library applies the design dimensions on mount. If the container has zero width or height, the library waits for a valid measurement. If you hide a dashboard that was already visible, it keeps its last scale. Changes to settings use the last known container size until the dashboard becomes visible again.

**How do I scale overlays with the dashboard?** Mount dropdowns, tooltips, React portals, and Vue teleports inside the target. Apply custom animations to child elements because the library manages the target's `transform`.

**Can I import the library during server-side rendering?** Yes. Importing the module does not access the DOM. Create the instance in the browser after mount. The browser must support `ResizeObserver` and `requestAnimationFrame`.

## Local development

Use Node.js 24 and pnpm 11.18. The demo lets you switch between vanilla JavaScript, React, and Vue and resize the container and target independently.

```sh
git clone https://github.com/jasw555/screen-auto-scaling.git
cd screen-auto-scaling
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm exec playwright install chromium` before your first browser test. The `pnpm check` command checks formatting, type-checks TypeScript and Vue files, builds the library, runs unit and browser tests, and builds the demo.

| Command           | Output                                                            |
| ----------------- | ----------------------------------------------------------------- |
| `pnpm build`      | `dist/index.js` and TypeScript declarations                       |
| `pnpm build:demo` | `demo-dist/`, ready to serve from a subdirectory on a static site |
