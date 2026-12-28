<script setup>
import { computed } from 'vue'
import { Clock, Infinity as InfinityIcon } from '@lucide/vue'
import { deadlineMs } from '../services/menus'
import { formatCountdown } from '../utils/format'
import { Badge } from '@/components/ui/badge'

// How long an open menu still takes orders. Turns amber in the last hour.
const props = defineProps({
  menu: { type: Object, required: true },
  now: { type: Number, required: true },
})

const left = computed(() => (props.menu.closesAt ? deadlineMs(props.menu) - props.now : null))
</script>

<template>
  <Badge v-if="left === null" variant="secondary"><InfinityIcon />No deadline</Badge>
  <Badge v-else :variant="left < 60 * 60 * 1000 ? 'warning' : 'secondary'"><Clock />{{ formatCountdown(left) }}</Badge>
</template>
