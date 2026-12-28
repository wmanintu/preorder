<script setup>
import { cn } from '@/lib/utils'

const props = defineProps({
  class: { type: null, required: false },
})
</script>

<template>
  <div data-slot="empty-content" :class="cn('flex flex-col items-center gap-3', props.class)">
    <slot />
  </div>
</template>
