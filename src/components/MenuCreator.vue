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
  <span class="inline-flex max-w-full min-w-0 items-center gap-1.5 text-muted-foreground">
    <UserAvatar :uid="uid" :size="size" />
    <span class="truncate">
      {{ prefix }}
      <span class="font-medium text-foreground">{{ isMe ? 'you' : name }}</span>
    </span>
  </span>
</template>
