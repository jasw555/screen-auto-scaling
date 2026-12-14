<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { createAutoScale, type AutoScaleInstance, type AutoScaleSettings } from '@jasw/screen-auto-scaling';
import '../screen.css';

const props = defineProps<{ settings: AutoScaleSettings }>();
const viewport = ref<HTMLElement | null>(null);
const canvas = ref<HTMLElement | null>(null);
let scale: AutoScaleInstance | undefined;

const options = computed((): AutoScaleSettings => {
  const {
    enabled = true,
    mode = 'contain',
    align = 'center',
    designWidth,
    designHeight,
    onChange,
  } = props.settings;
  return { enabled, mode, align, designWidth, designHeight, onChange };
});

onMounted((): void => {
  if (!viewport.value || !canvas.value) return;
  scale = createAutoScale({ container: viewport.value, target: canvas.value, ...options.value });
});

watch(options, (next: AutoScaleSettings): void => scale?.update(next), { flush: 'post' });
onBeforeUnmount((): void => scale?.destroy());
</script>

<template>
  <div ref="viewport" class="viewport" :data-enabled="options.enabled" :tabindex="options.enabled ? -1 : 0">
    <div ref="canvas" class="canvas"><slot /></div>
  </div>
</template>
