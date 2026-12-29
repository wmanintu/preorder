<script setup>
import { cn } from '@/lib/utils'

const props = defineProps({
  class: { type: null, required: false },
})
</script>

<template>
  <p data-slot="empty-title" :class="cn('text-lg font-medium tracking-[-0.03em]', props.class)">
    <slot />
  </p>
</template>
