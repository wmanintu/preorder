<script setup>
import { cn } from '@/lib/utils'

const props = defineProps({
  class: { type: null, required: false },
})
</script>

<template>
  <div data-slot="empty" :class="cn('flex min-w-0 flex-col items-center justify-center gap-4 rounded-xl border border-dashed px-6 py-10 text-center text-balance', props.class)">
    <slot />
  </div>
</template>
