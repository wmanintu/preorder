<script setup>
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const props = defineProps({
  class: { type: null, required: false },
})
</script>

<template>
  <Input
    data-slot="input-group-control"
    :class="cn('h-full flex-1 border-0 focus-visible:ring-0 md:h-full dark:bg-transparent', props.class)"
  />
</template>
