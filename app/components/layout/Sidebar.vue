<script setup lang="ts">
import { accountPages } from './account-pages';
const route = useRoute();
</script>

<template>
  <nav aria-label="Your account">
    <ul class="space-y-1">
      <li v-for="page in accountPages" :key="page.to">
        <UButton
          v-bind="page"
          :aria-current="
            route.matched[0]?.path === page.to ? 'page' : undefined
          "
          color="neutral"
          variant="ghost"
          block
          class="justify-start font-normal aria-[current=page]:bg-elevated aria-[current=page]:font-bold"
          :ui="{
            leadingIcon:
              'size-4 shrink-0 my-0.5 in-aria-[current=page]:text-primary',
          }"
        />
      </li>
    </ul>
  </nav>
</template>
