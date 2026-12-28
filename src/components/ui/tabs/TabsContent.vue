<script setup>
import { reactiveOmit } from '@vueuse/core'
import { TabsContent, useForwardProps } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps({
  value: { type: null, required: false },
  forceMount: { type: Boolean, required: false },
  asChild: { type: Boolean, required: false },
  as: { type: null, required: false },
  class: { type: null, required: false },
})

const delegatedProps = reactiveOmit(props, 'class')
const forwarded = useForwardProps(delegatedProps)
</script>

<template>
  <TabsContent data-slot="tabs-content" v-bind="forwarded" :class="cn('outline-none focus-visible:rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring/50', props.class)">
    <slot />
  </TabsContent>
</template>
