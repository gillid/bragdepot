<script setup lang="ts">
import type { Entry } from '#features/entries/shared/entry';
import {
  lackedFields,
  lackLabel,
  OPTIONAL_FIELDS,
} from '#features/entries/client/entry-list';
import type { OptionalField } from '#features/entries/client/entry-list';
import { addedOn } from './added-on';

const props = defineProps<{ entry: Entry }>();
defineEmits<{ edit: [field: 'action' | OptionalField]; delete: [] }>();

const details = computed(() =>
  OPTIONAL_FIELDS.filter((field) => props.entry[field])
);
</script>

<template>
  <article class="border border-default">
    <header
      class="flex flex-wrap items-center justify-between gap-2 bg-elevated px-4 py-2"
    >
      <h2 class="text-sm">Added {{ addedOn(entry) }}</h2>
      <div class="flex flex-wrap gap-2">
        <UButton
          v-for="field in lackedFields(entry)"
          :key="field"
          :label="lackLabel(field)"
          color="neutral"
          variant="outline"
          size="xs"
          @click="$emit('edit', field)"
        />
      </div>
    </header>

    <div class="space-y-3 p-4">
      <p class="break-words whitespace-pre-wrap">{{ entry.action }}</p>
      <dl v-if="details.length" class="space-y-3">
        <div v-for="field in details" :key="field">
          <dt class="text-sm text-muted uppercase">{{ field }}</dt>
          <dd class="break-words whitespace-pre-wrap">{{ entry[field] }}</dd>
        </div>
      </dl>

      <div class="flex gap-2">
        <UButton
          label="Edit"
          icon="i-carbon-edit"
          color="neutral"
          variant="outline"
          size="sm"
          @click="$emit('edit', 'action')"
        />
        <UButton
          label="Delete"
          icon="i-carbon-trash-can"
          color="neutral"
          variant="outline"
          size="sm"
          @click="$emit('delete')"
        />
      </div>
    </div>
  </article>
</template>
