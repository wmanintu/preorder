<script setup>
import { cn } from '@/lib/utils'

const props = defineProps({
  class: { type: null, required: false },
})
</script>

<template>
  <div data-slot="input-group" role="group" :class="cn('flex h-11 w-full min-w-0 items-center rounded-md border border-input bg-card transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 md:h-10', props.class)">
    <slot />
  </div>
</template>
