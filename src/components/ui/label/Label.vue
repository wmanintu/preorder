<script setup>
import { reactiveOmit } from '@vueuse/core'
import { Label, useForwardProps } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps({
  for: { type: String, required: false },
  asChild: { type: Boolean, required: false },
  as: { type: null, required: false },
  class: { type: null, required: false },
})

const delegatedProps = reactiveOmit(props, 'class')
const forwarded = useForwardProps(delegatedProps)
</script>

<template>
  <Label data-slot="label" v-bind="forwarded" :class="cn('flex items-center gap-2 text-sm font-medium select-none group-data-[disabled=true]:opacity-50', props.class)">
    <slot />
  </Label>
</template>
