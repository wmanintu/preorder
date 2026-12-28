<script setup>
import { cn } from '@/lib/utils'

const props = defineProps({
  class: { type: null, required: false },
})
</script>

<template>
  <p data-slot="empty-title" :class="cn('font-medium', props.class)">
    <slot />
  </p>
</template>
