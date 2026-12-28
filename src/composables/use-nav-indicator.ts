import { computed, nextTick, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'

/** Desktop nav underline — soft spring, layout-safe (no text shift). */
export function useNavIndicator(
  container: Ref<HTMLElement | null>,
  activePath: Ref<string>,
  layoutKey?: Ref<string>,
) {
  const position = ref(0)
  const stretch = ref(1)
  const visible = ref(false)
  let target = 0
  let velocity = 0
  let frame = 0
  let previousTime = 0
  let observer: ResizeObserver | undefined
  let reducedMotion: MediaQueryList | undefined
  let disposed = false

  function measureTarget(): number | null {
    const root = container.value
    if (!root) return null
    const selected =
      root.querySelector<HTMLElement>('a.selected') ||
      root.querySelector<HTMLElement>('[aria-current="page"]')
    if (!selected) return null
    return selected.offsetLeft + selected.offsetWidth / 2 - 8
  }

  function snap(next: number) {
    cancelAnimationFrame(frame)
    frame = 0
    target = next
    position.value = next
    stretch.value = 1
    velocity = 0
    visible.value = true
  }

  function animate(time: number) {
    const delta = Math.min((time - previousTime) / 1000, 1 / 30)
    previousTime = time
    const acceleration = 260 * (target - position.value) - 36 * velocity
    velocity += acceleration * delta
    position.value += velocity * delta
    stretch.value = 1 + Math.min(Math.abs(velocity) / 2200, 0.18)
    if (Math.abs(target - position.value) < 0.2 && Math.abs(velocity) < 0.25) {
      snap(target)
      return
    }
    frame = requestAnimationFrame(animate)
  }

  function startSpring(next: number) {
    target = next
    if (!frame) {
      previousTime = performance.now()
      frame = requestAnimationFrame(animate)
    }
  }

  async function update(opts?: { layoutOnly?: boolean }) {
    await nextTick()
    if (disposed) return
    const next = measureTarget()
    if (next == null) return

    if (!visible.value || reducedMotion?.matches || opts?.layoutOnly) {
      snap(next)
      return
    }

    if (Math.abs(next - position.value) < 1.5 && !frame) {
      snap(next)
      return
    }

    startSpring(next)
  }

  function onMotionPreferenceChange() {
    void update({ layoutOnly: true })
  }

  function observe(el: HTMLElement | null) {
    observer?.disconnect()
    if (!el || !observer) return
    observer.observe(el)
  }

  onMounted(() => {
    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotion.addEventListener('change', onMotionPreferenceChange)
    observer = new ResizeObserver(() => void update({ layoutOnly: true }))
    observe(container.value)
    void update()
    void document.fonts.ready.then(() => {
      if (!disposed) void update({ layoutOnly: true })
    })
  })

  watch(container, (el) => {
    observe(el)
    void update({ layoutOnly: true })
  })
  watch(activePath, () => void update())
  if (layoutKey) {
    watch(layoutKey, () => void update({ layoutOnly: true }))
  }

  onUnmounted(() => {
    disposed = true
    cancelAnimationFrame(frame)
    observer?.disconnect()
    reducedMotion?.removeEventListener('change', onMotionPreferenceChange)
  })

  return computed(() => ({
    transform: `translate3d(${Math.round(position.value * 100) / 100}px, 0, 0) scaleX(${stretch.value})`,
    opacity: visible.value ? 1 : 0,
  }))
}
