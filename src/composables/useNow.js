import { ref, onMounted, onUnmounted } from 'vue'

// A ref holding Date.now(), refreshed every `intervalMs`. Drives countdowns.
export function useNow(intervalMs = 1000) {
  const now = ref(Date.now())
  let timer
  onMounted(() => {
    timer = setInterval(() => (now.value = Date.now()), intervalMs)
  })
  onUnmounted(() => clearInterval(timer))
  return now
}
