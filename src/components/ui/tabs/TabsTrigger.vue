<script setup>
import { reactiveOmit } from '@vueuse/core'
import { TabsTrigger, useForwardProps } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps({
  value: { type: null, required: false },
  disabled: { type: Boolean, required: false },
  asChild: { type: Boolean, required: false },
  as: { type: null, required: false },
  class: { type: null, required: false },
})

const delegatedProps = reactiveOmit(props, 'class')
const forwarded = useForwardProps(delegatedProps)
</script>

<template>
  <TabsTrigger data-slot="tabs-trigger" v-bind="forwarded" :class="cn('inline-flex h-full flex-auto items-center justify-center gap-1.5 px-1.5 label-mono text-xs whitespace-nowrap transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-brand data-[state=active]:text-brand-foreground min-[360px]:px-2 sm:text-sm sm:flex-1 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0', props.class)">
    <slot />
  </TabsTrigger>
</template>
