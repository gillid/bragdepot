<script setup lang="ts">
import type { EntryContent } from '#features/entries/shared/content';
import type { Entry } from '#features/entries/shared/entry';
import {
  countLacking,
  findEntries,
  lackLabel,
  OPTIONAL_FIELDS,
  PAGE_SIZE,
  pageOf,
  type OptionalField,
} from '#features/entries/client/entry-list';
import { trackInBrowser } from '#libs/analytics/client/track';
import EntryCard from './EntryCard.vue';
import EntryDeletion from './EntryDeletion.vue';
import EntryEditing from './EntryEditing.vue';

const props = defineProps<{
  entries: Entry[];
  // Whether to take focus on arrival.
  isFocused: boolean;
  update: (id: string, content: EntryContent) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
}>();

const search = ref('');
const filter = ref<OptionalField | 'all'>('all');
const page = ref(1);

watch([search, filter], () => (page.value = 1));

// Sent once typing pauses, not for each letter.
watch(search, (text, _, onCleanup) => {
  if (!text.trim()) return;

  const send = () =>
    trackInBrowser('entries_searched', { found: found.value.length });
  const timer = setTimeout(send, 1000);
  onCleanup(() => clearTimeout(timer));
});

function trackFilter() {
  trackInBrowser('entries_filtered', {
    filter: filter.value,
    found: found.value.length,
  });
}

const top = useTemplateRef('top');

// The pagination sits below the list, so a new page would otherwise open at its end.
async function turnTo(next: number) {
  page.value = next;
  trackInBrowser('entries_paged', { page: next });
  top.value?.scrollIntoView();
  await nextTick();
  // The arrow that was pressed is disabled on the first and last page, which drops focus.
  const { activeElement } = document;
  if (activeElement === document.body || activeElement?.matches(':disabled')) {
    status.value?.focus({ preventScroll: true });
  }
}

const found = computed(() =>
  findEntries(props.entries, {
    search: search.value,
    lacking: filter.value === 'all' ? undefined : filter.value,
  })
);
const shown = computed(() => pageOf(found.value, page.value));

// Each option says how many it would show for the current search.
const filters = computed(() => {
  const searched = findEntries(props.entries, { search: search.value });

  return [
    { label: `All entries (${searched.length})`, value: 'all' as const },
    ...OPTIONAL_FIELDS.map((field) => ({
      label: `${lackLabel(field)} (${countLacking(searched, field)})`,
      value: field,
    })),
  ];
});

function clear() {
  trackInBrowser('entries_filter_cleared', {});
  search.value = '';
  filter.value = 'all';
  // The button that was pressed goes away with the empty result.
  status.value?.focus();
}

const editing = shallowRef<{ entry: Entry; field: 'action' | OptionalField }>();
const deleting = shallowRef<Entry>();
const status = useTemplateRef('status');
let opener: HTMLElement | undefined;

onMounted(() => {
  if (props.isFocused) status.value?.focus({ preventScroll: true });
});

function rememberOpener() {
  const { activeElement } = document;
  opener = activeElement instanceof HTMLElement ? activeElement : undefined;
}

function edit(entry: Entry, field: 'action' | OptionalField) {
  rememberOpener();
  // Only a badge asks for a field other than the first.
  const from = field === 'action' ? 'button' : 'badge';
  trackInBrowser('entry_editor_opened', { from, field });
  editing.value = { entry, field };
}

function askToDelete(entry: Entry) {
  rememberOpener();
  trackInBrowser('entry_deletion_asked', {});
  deleting.value = entry;
}

// The button that opened a dialog can be gone afterwards, which would drop keyboard focus.
function restoreFocus(event: Event) {
  event.preventDefault();
  if (opener?.isConnected) opener.focus();
  // Without scrolling, or the reader would lose their place to reach the count.
  else status.value?.focus({ preventScroll: true });
}
</script>

<template>
  <div>
    <p v-if="!entries.length" ref="status" tabindex="-1" class="text-muted">
      No entries yet.
      <ULink to="/connect" class="underline">Connect your agent</ULink> and push
      one.
    </p>

    <div v-else ref="top" class="scroll-mt-(--ui-header-height) space-y-4">
      <div class="flex flex-col gap-2 sm:flex-row">
        <UInput
          v-model="search"
          type="search"
          icon="i-carbon-search"
          placeholder="Search"
          aria-label="Search entries"
          class="grow"
        />
        <USelect
          v-model="filter"
          :items="filters"
          aria-label="Filter entries"
          class="sm:w-60"
          @update:model-value="trackFilter"
        />
      </div>

      <p ref="status" role="status" tabindex="-1" class="text-sm text-muted">
        {{ found.length }} of {{ entries.length }} entries
      </p>

      <UButton
        v-if="!found.length"
        label="Clear search and filter"
        color="neutral"
        variant="outline"
        @click="clear"
      />

      <ul class="space-y-4">
        <li v-for="entry in shown.entries" :key="entry.id">
          <EntryCard
            :entry="entry"
            @edit="edit(entry, $event)"
            @delete="askToDelete(entry)"
          />
        </li>
      </ul>

      <UPagination
        v-if="found.length > PAGE_SIZE"
        :page="shown.page"
        :total="found.length"
        :items-per-page="PAGE_SIZE"
        :sibling-count="1"
        :show-edges="false"
        color="neutral"
        variant="outline"
        active-color="neutral"
        active-variant="solid"
        @update:page="turnTo"
      />
    </div>

    <EntryEditing
      :target="editing"
      :update="update"
      :restore-focus="restoreFocus"
      @close="editing = undefined"
    />
    <EntryDeletion
      :target="deleting"
      :remove="remove"
      :restore-focus="restoreFocus"
      @close="deleting = undefined"
    />
  </div>
</template>
