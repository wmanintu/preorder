<script setup>
import { cn } from '@/lib/utils'

const props = defineProps({
  class: { type: null, required: false },
})
</script>

<template>
  <div data-slot="input-group-addon" :class="cn('flex shrink-0 items-center pl-3 text-base text-muted-foreground select-none md:text-sm', props.class)">
    <slot />
  </div>
</template>
