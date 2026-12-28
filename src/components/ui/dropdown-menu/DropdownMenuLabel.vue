<script setup>
import { reactiveOmit } from '@vueuse/core'
import { DropdownMenuLabel, useForwardProps } from 'reka-ui'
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
  <DropdownMenuLabel data-slot="dropdown-menu-label" v-bind="forwarded" :class="cn('px-2.5 py-1.5 text-xs font-medium text-muted-foreground', props.class)">
    <slot />
  </DropdownMenuLabel>
</template>
