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
  <div v-if="people.length" class="avatar-stack d-inline-flex align-items-center" role="img" :aria-label="label" :title="label">
    <span v-for="(p, i) in shown" :key="p.uid" class="avatar-stack-item" :style="{ marginLeft: i ? overlap : 0 }">
      <UserAvatar :uid="p.uid" :name="p.name" :size="size" />
    </span>
    <span
      v-if="extra"
      class="avatar-stack-item avatar-stack-more rounded-circle d-inline-flex align-items-center justify-content-center fw-semibold"
      :style="{ marginLeft: overlap, width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.38)}px` }"
    >+{{ extra }}</span>
  </div>
</template>

<style scoped>
.avatar-stack-item {
  display: inline-flex;
  border-radius: 50%;
  /* A ring in the page color separates the overlapping circles, in both themes. */
  box-shadow: 0 0 0 2px var(--bs-body-bg);
}
.avatar-stack-more {
  background-color: var(--bs-secondary-bg);
  color: var(--bs-emphasis-color);
}
</style>
