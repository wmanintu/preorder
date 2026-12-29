<script setup>
import { cn } from '@/lib/utils'

const props = defineProps({
  class: { type: null, required: false },
})
</script>

<template>
  <h2 data-slot="card-title" :class="cn('text-xl font-medium tracking-[-0.03em]', props.class)">
    <slot />
  </h2>
</template>
