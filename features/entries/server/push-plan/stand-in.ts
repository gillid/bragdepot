// What the model stand-in drafts: the notes as one entry, word for word.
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
