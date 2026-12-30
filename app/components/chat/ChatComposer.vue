<script setup lang="ts">
import type { ChatStatus } from 'ai'

const props = defineProps<{
  status?: ChatStatus
  autofocus?: boolean
  /** Example prompts typed out one after another (start screen). */
  examples?: string[]
  /** A single suggested next message (inside a conversation); shown as-is, no animation. */
  suggestion?: string
}>()
const emit = defineEmits<{ submit: [text: string], stop: [], reload: [] }>()

const input = defineModel<string>({ default: '' })

const toast = useToast()
const typer = useTypewriter(props.examples ?? [])
const { block, noteSent } = useUsageState()
const busy = computed(() => props.status === 'submitted' || props.status === 'streaming')

function duration(ms: number) {
  const minutes = Math.max(1, Math.ceil(ms / 60_000))
  const h = Math.floor(minutes / 60)
  return h ? `${h}h ${minutes % 60}m` : `${minutes}m`
}

// When a limit is hit the box locks and says why and for how long; it unlocks by itself.
const blockedText = computed(() => {
  const b = block.value
  if (!b) return
  return b.kind === 'rate_limit'
    ? `Limit reached. You can send again in ${b.resetsIn}s.`
    : `Today's shared quota is used up. Back in ${duration(b.resetsIn)}.`
})

// What Tab would fill in: the current example, or the suggested follow-up.
const completion = computed(() => props.suggestion ?? (props.examples?.length ? typer.current.value : undefined))
const placeholder = computed(() => blockedText.value ?? props.suggestion ?? (props.examples?.length ? typer.text.value : 'Reply to Parley…'))
const canComplete = computed(() => !blockedText.value && !input.value && !!completion.value && (props.status ?? 'ready') === 'ready')

// Like Claude: with an empty box, Tab accepts the suggestion instead of moving focus.
function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Tab' || event.shiftKey || !canComplete.value) return
  event.preventDefault()
  input.value = completion.value!
}

// A locked box is disabled, which drops keyboard focus; hand it back when the box unlocks,
// unless the visitor has moved on to something else meanwhile.
let hadFocus = false
watch(() => !!blockedText.value, (locked) => {
  if (locked) hadFocus = document.activeElement?.id === PROMPT_ID
  else if (hadFocus && [document.body, document.getElementById(PROMPT_ID)].includes(document.activeElement as HTMLElement)) nextTick(focusPrompt)
})

function onSubmit() {
  const text = input.value.trim()
  // Enter while a reply is arriving would start a second one alongside it; the text stays in the box.
  if (!text || blockedText.value || busy.value) return
  if (text.length > MAX_TEXT_CHARS) {
    const count = new Intl.NumberFormat('en-US')
    toast.add({
      title: 'That message is too long',
      description: `Messages can be up to ${count.format(MAX_TEXT_CHARS)} characters; this one is ${count.format(text.length)}.`,
      icon: 'i-lucide-message-square-warning',
      duration: 5000
    })
    return
  }
  noteSent()
  emit('submit', text)
  input.value = ''
}
</script>

<template>
  <div>
    <UChatPrompt
      :id="PROMPT_ID"
      v-model="input"
      :placeholder="placeholder"
      aria-label="Message Parley"
      variant="subtle"
      :autofocus="autofocus"
      :maxrows="8"
      class="[view-transition-name:chat-prompt]"
      :disabled="!!blockedText"
      @keydown="onKeydown"
      @submit="onSubmit"
    >
      <div class="flex items-center gap-1.5">
        <UKbd
          v-if="canComplete"
          value="Tab"
          size="sm"
          class="max-sm:hidden"
          title="Press Tab to use the suggestion"
        />
        <UChatPromptSubmit
          :status="status ?? 'ready'"
          :disabled="!!blockedText && (status ?? 'ready') === 'ready'"
          color="primary"
          @stop="emit('stop')"
          @reload="emit('reload')"
        />
      </div>

      <template #footer>
        <slot name="footer" />
      </template>
    </UChatPrompt>
    <p class="mt-2 text-center text-xs text-dimmed">
      Parley can make mistakes. Your chats stay in this browser.
    </p>
  </div>
</template>
