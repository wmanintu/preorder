<script setup>
import { cn } from '@/lib/utils'

const props = defineProps({
  class: { type: null, required: false },
})
</script>

<template>
  <div data-slot="empty-header" :class="cn('flex max-w-sm flex-col items-center gap-1.5 bg-card p-2', props.class)">
    <slot />
  </div>
</template>
