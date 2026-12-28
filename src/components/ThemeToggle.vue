<script setup>
import { computed } from 'vue'
import { useThemeStore } from '../stores/theme'
import { Button } from '@/components/ui/button'
import { Moon, Sun } from '@lucide/vue'

// One click switches light <-> dark. Until then the theme follows the device (auto).
// The icon shows what a click switches to.
const theme = useThemeStore()
const next = computed(() => (theme.resolved === 'dark' ? 'light' : 'dark'))
const label = computed(() => `Switch to ${next.value} theme`)
</script>

<template>
  <Button variant="ghost" size="icon" class="text-muted-foreground" :aria-label="label" :title="label" @click="theme.toggle()">
    <Moon v-if="next === 'dark'" />
    <Sun v-else />
  </Button>
</template>
