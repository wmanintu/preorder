<script setup>
import { reactiveOmit } from '@vueuse/core'
import { TabsList, useForwardProps } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps({
  loop: { type: Boolean, required: false, default: undefined },
  asChild: { type: Boolean, required: false },
  as: { type: null, required: false },
  class: { type: null, required: false },
})

const delegatedProps = reactiveOmit(props, 'class')
const forwarded = useForwardProps(delegatedProps)
</script>

<template>
  <TabsList data-slot="tabs-list" v-bind="forwarded" :class="cn('inline-flex h-12 w-full items-center justify-center divide-x divide-border border bg-card text-foreground md:h-11', props.class)">
    <slot />
  </TabsList>
</template>
