<script setup>
import { Badge } from '@/components/ui/badge'
</script>

<!-- "● Open": the menu is taking orders right now. -->
<template>
  <Badge variant="success" class="gap-1.5">
    <span class="relative inline-flex size-2 rounded-full bg-current" aria-hidden="true">
      <span class="absolute inset-0 animate-ping rounded-full bg-current"></span>
    </span>
    Open
  </Badge>
</template>
