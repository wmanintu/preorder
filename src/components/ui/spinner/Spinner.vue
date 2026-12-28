<script setup>
import { LoaderCircle } from '@lucide/vue'
import { cn } from '@/lib/utils'

const props = defineProps({
  class: { type: null, required: false },
})
</script>

<template>
  <LoaderCircle data-slot="spinner" role="status" aria-label="Loading" :class="cn('size-4 animate-spin', props.class)" />
</template>
