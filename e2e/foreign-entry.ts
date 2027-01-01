import type { Page } from '@playwright/test';

// As the page would, with its own session and account, but for an entry that is not its own.
export function changeEntry(
  page: Page,
  {
    entryId,
    userId,
    key,
  }: { entryId: string; userId: string; key: string | undefined }
) {
  return page.evaluate(
    async ({ entryId, userId, key }) => {
      const send = (method: string, body: object) =>
        fetch(`/api/entries/${entryId}`, {
          method,
          headers: {
            'bragdepot-key': key ?? '',
            'content-type': 'application/json',
          },
          body: JSON.stringify({ userId, ...body }),
        });
      const edit = await send('PATCH', { content: { action: 'Taken over' } });
      const deletion = await send('DELETE', {});

      return { edit: edit.status, deletion: deletion.status };
    },
    { entryId, userId, key }
  );
}
