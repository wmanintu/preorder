<script setup>
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
</script>

<template>
  <div class="page py-12">
    <Empty class="border-none">
      <EmptyHeader>
        <EmptyTitle><h1 class="text-xl font-semibold">Page not found</h1></EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button as-child><RouterLink to="/">Go home</RouterLink></Button>
      </EmptyContent>
    </Empty>
  </div>
</template>
