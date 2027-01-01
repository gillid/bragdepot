export const standInDraft = (notes: string) => ({
  entries: [
    {
      title: 'Notes as written',
      action: notes,
      occurredQuote: '',
      occurred: '',
    },
  ],
});
