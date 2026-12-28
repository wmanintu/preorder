<script setup>
import { nextTick } from 'vue'
import { Minus, Plus } from '@lucide/vue'
import { Button } from '@/components/ui/button'

// − [ 2 ] +  How many of one item. You can also type the number.
const props = defineProps({
  modelValue: { type: Number, default: 0 },
  name: { type: String, required: true }, // the item, for screen readers
})
const emit = defineEmits(['update:modelValue'])

async function typed(event) {
  const box = event.target
  emit('update:modelValue', box.value)
  await nextTick()
  box.value = props.modelValue // what was kept (0 to 99), if it isn't what was typed
}
</script>

<template>
  <div
    class="flex shrink-0 items-center rounded-lg border border-input transition-colors"
    :class="modelValue ? 'border-primary bg-primary/10' : ''"
  >
    <Button
      variant="ghost"
      size="icon"
      class="hover:bg-primary/10"
      :disabled="!modelValue"
      :aria-label="`Fewer ${name}`"
      @click="emit('update:modelValue', modelValue - 1)"
    >
      <Minus />
    </Button>
    <input
      class="no-spin h-11 w-8 rounded-sm bg-transparent text-center text-base tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:h-9"
      :class="modelValue ? 'font-semibold text-foreground' : 'text-muted-foreground'"
      type="number"
      min="0"
      max="99"
      inputmode="numeric"
      :value="modelValue"
      :aria-label="`How many ${name}`"
      @focus="$event.target.select()"
      @change="typed"
    />
    <Button
      variant="ghost"
      size="icon"
      class="text-primary hover:bg-primary/10 hover:text-primary"
      :aria-label="`More ${name}`"
      @click="emit('update:modelValue', modelValue + 1)"
    >
      <Plus />
    </Button>
  </div>
</template>
