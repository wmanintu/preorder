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

// Pick a stable color per person. All dark enough for white initials.
const colors = ['#3b5bab', '#6d4aa3', '#a83a72', '#a8501c', '#2f6f43', '#1f7570', '#2a6c94', '#a93b3b']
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
    class="shrink-0 rounded-full object-cover"
    :style="box"
    referrerpolicy="no-referrer"
  />
  <span
    v-else
    aria-hidden="true"
    class="inline-flex shrink-0 items-center justify-center rounded-full leading-none font-semibold text-white"
    :style="{ ...box, backgroundColor: color, fontSize: `${Math.round(size * 0.4)}px` }"
  >{{ initials }}</span>
</template>
