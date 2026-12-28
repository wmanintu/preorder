<script setup>
import { computed } from 'vue'
import { useProfilesStore } from '../stores/profiles'
import UserAvatar from './UserAvatar.vue'

// Overlapping row of avatars: the first `max` people, then "+N" for the rest.
const props = defineProps({
  people: { type: Array, default: () => [] }, // [{ uid, name }]
  max: { type: Number, default: 5 },
  size: { type: Number, default: 28 },
})

const profiles = useProfilesStore()
const shown = computed(() => props.people.slice(0, props.max))
const extra = computed(() => Math.max(0, props.people.length - props.max))

const nameOf = (p) => profiles.profiles[p.uid]?.displayName || p.name || 'Friend'
const label = computed(() => {
  const names = shown.value.map(nameOf)
  if (extra.value) return `Ordered by ${names.join(', ')} and ${extra.value} more`
  if (names.length > 1) return `Ordered by ${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
  return `Ordered by ${names[0]}`
})
const overlap = computed(() => `-${Math.round(props.size * 0.3)}px`)
</script>

<template>
  <div v-if="people.length" class="inline-flex shrink-0 items-center" role="img" :aria-label="label" :title="label">
    <!-- A ring in the card color separates the overlapping circles, in both themes. -->
    <span v-for="(p, i) in shown" :key="p.uid" class="inline-flex rounded-full ring-2 ring-card" :style="{ marginLeft: i ? overlap : 0 }">
      <UserAvatar :uid="p.uid" :name="p.name" :size="size" />
    </span>
    <span
      v-if="extra"
      class="inline-flex items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground ring-2 ring-card"
      :style="{ marginLeft: overlap, width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.4)}px` }"
    >+{{ extra }}</span>
  </div>
</template>
