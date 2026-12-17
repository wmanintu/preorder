<script setup>
import { computed, watchEffect } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useProfilesStore } from '../stores/profiles'
import UserAvatar from './UserAvatar.vue'

// "[avatar] by Bee" — who made a menu. Shows "by you" for your own menus.
const props = defineProps({
  uid: { type: String, required: true },
  size: { type: Number, default: 20 },
  prefix: { type: String, default: 'by' },
})

const authStore = useAuthStore()
const profiles = useProfilesStore()
watchEffect(() => profiles.watch(props.uid))

const isMe = computed(() => props.uid === authStore.user?.uid)
const name = computed(() => profiles.profiles[props.uid]?.displayName || 'a friend')
</script>

<template>
  <span class="d-inline-flex align-items-center gap-1 text-body-secondary text-truncate mw-100">
    <UserAvatar :uid="uid" :size="size" />
    <span class="text-truncate">
      {{ prefix }}
      <span v-if="isMe" class="fw-semibold text-body-emphasis">you</span>
      <span v-else class="fw-semibold text-body-emphasis">{{ name }}</span>
    </span>
  </span>
</template>
