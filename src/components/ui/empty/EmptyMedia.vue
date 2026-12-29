<script setup>
import { cn } from '@/lib/utils'

const props = defineProps({
  class: { type: null, required: false },
})
</script>

<template>
  <div data-slot="empty-media" :class="cn('mb-1 flex size-12 shrink-0 items-center justify-center border border-brand-foreground bg-brand text-brand-foreground [&_svg]:size-5', props.class)">
    <slot />
  </div>
</template>
