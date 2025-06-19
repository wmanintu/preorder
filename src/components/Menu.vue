<template>
  <v-card class="mb-4" variant="outlined">
    <v-card-text>
      <div class="d-flex justify-space-between align-start mb-2">
        <h3 class="text-h6 font-weight-bold">
          {{ menu.data.title || menu.data.name }}
        </h3>
        <v-chip
          v-if="menu.data.active !== undefined"
          :color="menu.data.active ? 'success' : 'error'"
          size="small"
          variant="flat"
        >
          {{ menu.data.active ? 'Active' : 'Inactive' }}
        </v-chip>
      </div>

      <p
        v-if="menu.data.description || menu.data.desc"
        class="text-body-2 mb-2"
      >
        {{ menu.data.description || menu.data.desc }}
      </p>

      <div class="text-caption text-medium-emphasis">
        Created
        {{ formatTimestamp(menu.data.created_date || menu.data.timestamp) }}
      </div>
    </v-card-text>
  </v-card>
</template>

<script>
import { formatUnixTimestamp } from '../util/formatDateTime'

export default {
  props: ['menu'],
  methods: {
    formatTimestamp(timestamp) {
      if (timestamp && timestamp.seconds) {
        return formatUnixTimestamp(timestamp.seconds)
      }
      return ''
    },
  },
}
</script>
