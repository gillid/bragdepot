<script setup lang="ts">
import type { EntryContent } from '#features/entries/shared/content';
import type { Entry } from '#features/entries/shared/entry';
import {
  contentOf,
  draftOf,
  isUnchanged,
} from '#features/entries/client/entry-draft';
import type { EntryField } from '#features/entries/client/entry-list';
import { readPeriod } from '#features/entries/shared/occurred';
import { entryLength } from '#features/limits/shared/entry-length';
import { MAX_ENTRY_LENGTH } from '#features/limits/shared/limits';
import { formatDay } from '#libs/dates/client/format-date';
import { trackInBrowser } from '#libs/analytics/client/track';

const props = defineProps<{
  target?: { entry: Entry; field: EntryField };
  update: (id: string, content: EntryContent) => Promise<boolean>;
  restoreFocus: (event: Event) => void;
}>();
const emit = defineEmits<{ close: [] }>();

function cancel(from: 'save' | 'dismissal') {
  trackInBrowser('entry_edit_cancelled', { from });
  emit('close');
}

const toast = useToast();
const draft = reactive(draftOf({ action: '' }));
const form = useTemplateRef('form');
const formId = useId();
const isBusy = ref(false);
const content = computed(() => contentOf(draft));
const length = computed(() => entryLength(content.value));
const isTooLong = computed(() => length.value > MAX_ENTRY_LENGTH);
// Why saving is off, if it is.
const problem = computed(() => {
  if (!content.value.action) return 'Action is required.';

  return isTooLong.value ? 'Too long to save.' : '';
});
// Saved as typed all the same: the hint only says that no date is read from it.
const occurredHelp = computed(() =>
  content.value.occurred && !readPeriod(content.value.occurred)
    ? 'No date can be read from this. Try 2026-06-14, June 2026 or 2026-Q2.'
    : 'A day, week, month, quarter or year.'
);

watch(
  () => props.target,
  (target) => {
    if (target) Object.assign(draft, draftOf(target.entry));
  }
);

async function save() {
  const entry = props.target?.entry;
  if (!entry || problem.value || isBusy.value) return;

  if (isUnchanged(draft, entry)) {
    cancel('save');
    return;
  }

  isBusy.value = true;
  const isSaved = await props.update(entry.id, content.value);
  isBusy.value = false;
  if (!isSaved) {
    await nextTick();
    // A pressed Save button was disabled meanwhile, which drops focus, at times only a frame later.
    if (!document.activeElement?.matches('input, textarea')) focusField();
    return;
  }

  toast.add({ title: 'Saved ✓' });
  emit('close');
}

function focusField() {
  form.value
    ?.querySelector<HTMLElement>(`[name="${props.target?.field}"]`)
    ?.focus();
}

function onKeydown(event: KeyboardEvent) {
  // While an input method composes, these keys are its own. Safari marks the last one only with 229.
  if (event.isComposing || event.keyCode === 229) return;
  if (event.key === 'Escape' && !isBusy.value) cancel('dismissal');
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    void save();
  }
}

function onOpenAutoFocus(event: Event) {
  event.preventDefault();
  focusField();
}

// A variable, since the modal's content type leaves out DOM listeners such as onKeydown.
const listeners = {
  onKeydown,
  onOpenAutoFocus,
  onCloseAutoFocus: (event: Event) => props.restoreFocus(event),
};
</script>

<template>
  <UModal
    :open="Boolean(target)"
    title="Edit entry"
    :description="target ? `Added ${formatDay(target.entry.createdAt)}.` : ''"
    :dismissible="false"
    :close="!isBusy"
    :content="listeners"
    @update:open="(isOpen: boolean) => isOpen || cancel('dismissal')"
  >
    <template #body>
      <form :id="formId" ref="form" class="space-y-4" @submit.prevent="save">
        <UFormField
          label="Action"
          required
          :error="!content.action && 'Action is required.'"
        >
          <UTextarea
            v-model="draft.action"
            name="action"
            autoresize
            class="w-full"
            :readonly="isBusy"
          />
        </UFormField>
        <UFormField label="Problem" help="What was wrong or needed doing.">
          <UTextarea
            v-model="draft.problem"
            name="problem"
            autoresize
            class="w-full"
            :readonly="isBusy"
          />
        </UFormField>
        <UFormField
          label="Result"
          help="What changed, with numbers if you have them."
        >
          <UTextarea
            v-model="draft.result"
            name="result"
            autoresize
            class="w-full"
            :readonly="isBusy"
          />
        </UFormField>
        <UFormField label="Occurred" :help="occurredHelp">
          <UInput
            v-model="draft.occurred"
            name="occurred"
            class="w-full"
            :readonly="isBusy"
          />
        </UFormField>

        <p class="text-sm text-muted">Ctrl+Enter saves, Esc cancels.</p>
      </form>
    </template>
    <template #footer>
      <UButton
        type="submit"
        label="Save"
        :form="formId"
        :disabled="Boolean(problem)"
        :loading="isBusy"
      />
      <UButton
        label="Cancel"
        color="neutral"
        variant="outline"
        :disabled="isBusy"
        @click="cancel('dismissal')"
      />
      <p
        class="ml-auto self-center text-sm"
        :class="isTooLong ? 'text-error' : 'text-muted'"
      >
        {{ length }} / {{ MAX_ENTRY_LENGTH }}
        <span class="sr-only">characters</span>
      </p>
      <!-- Always there, as a region added along with its text is not announced. -->
      <p role="status" class="sr-only">
        {{ problem }}
      </p>
    </template>
  </UModal>
</template>
