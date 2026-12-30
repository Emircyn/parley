<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)
const title = computed(() => notFound.value ? 'Page not found' : 'Something went wrong')

useHead({ title: () => `${title.value} · Parley` })
// Error pages have nothing to index.
useSeoMeta({ robots: 'noindex' })
</script>

<template>
  <UApp>
    <main class="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <ParleyLogo class="size-14" />
      <div>
        <p class="font-display text-6xl font-black leading-none text-highlighted tabular-nums">
          {{ error.statusCode }}
        </p>
        <h1 class="mt-4 text-lg font-medium text-highlighted">
          {{ title }}
        </h1>
        <p class="mt-1 max-w-md text-muted">
          {{ notFound ? 'There is nothing at this address.' : 'Parley hit an unexpected error. Starting over usually fixes it.' }}
        </p>
      </div>
      <UButton
        label="Back to Parley"
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="outline"
        @click="clearError({ redirect: '/' })"
      />
      <AppCredit />
    </main>
  </UApp>
</template>
