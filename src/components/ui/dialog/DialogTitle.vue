<script setup>
import { reactiveOmit } from '@vueuse/core'
import { DialogTitle, useForwardProps } from 'reka-ui'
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
  <DialogTitle data-slot="dialog-title" v-bind="forwarded" :class="cn('text-2xl leading-tight font-medium tracking-[-0.03em]', props.class)">
    <slot />
  </DialogTitle>
</template>
