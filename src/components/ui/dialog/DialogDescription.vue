<script setup>
import { reactiveOmit } from '@vueuse/core'
import { DialogDescription, useForwardProps } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps({
  asChild: { type: Boolean, required: false },
  as: { type: null, required: false },
  class: { type: null, required: false },
})

const delegatedProps = reactiveOmit(props, 'class')
const forwarded = useForwardProps(delegatedProps)
</script>

<template>
  <DialogDescription data-slot="dialog-description" v-bind="forwarded" :class="cn('text-sm leading-relaxed text-muted-foreground', props.class)">
    <slot />
  </DialogDescription>
</template>
