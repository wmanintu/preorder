<script setup>
import { computed, watchEffect } from 'vue'
import { useProfilesStore } from '../stores/profiles'

const props = defineProps({
  uid: { type: String, default: null },
  name: { type: String, default: '' }, // fallback while the profile loads
  size: { type: Number, default: 32 },
  src: { type: String, default: null }, // show this picture instead (e.g. an unsaved preview)
})

const store = useProfilesStore()
watchEffect(() => store.watch(props.uid))

const profile = computed(() => (props.uid ? store.profiles[props.uid] : null))
const picture = computed(() => props.src || profile.value?.photoData || profile.value?.photoURL || null)
const label = computed(() => profile.value?.displayName || props.name || '?')
const initials = computed(() =>
  label.value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join(''),
)

// Pick a stable color per person.
const colors = ['#0d6efd', '#6f42c1', '#d63384', '#fd7e14', '#198754', '#20c997', '#0dcaf0', '#dc3545']
const color = computed(() => {
  const key = props.uid || label.value
  let hash = 0
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return colors[hash % colors.length]
})

const box = computed(() => ({ width: `${props.size}px`, height: `${props.size}px` }))
</script>

<template>
  <img
    v-if="picture"
    :src="picture"
    alt=""
    aria-hidden="true"
    class="rounded-circle object-fit-cover flex-shrink-0"
    :style="box"
    referrerpolicy="no-referrer"
  />
  <span
    v-else
    aria-hidden="true"
    class="rounded-circle d-inline-flex align-items-center justify-content-center text-white fw-semibold flex-shrink-0"
    :style="{ ...box, backgroundColor: color, fontSize: `${Math.round(size * 0.4)}px` }"
  >{{ initials }}</span>
</template>
