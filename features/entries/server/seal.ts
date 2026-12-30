import {
  decryptPayload,
  encryptPayload,
} from '#libs/encryption/server/payload';
import { entryContentSchema, type EntryContent } from '../shared/content';

interface EntryOwner {
  userId: string;
  entryId: string;
}

export function sealEntry(
  key: Buffer,
  owner: EntryOwner,
  content: EntryContent
) {
  const plaintext = JSON.stringify(entryContentSchema.parse(content));

  return encryptPayload(key, owner, plaintext);
}

export function openEntry(key: Buffer, owner: EntryOwner, payload: Buffer) {
  const plaintext = decryptPayload(key, owner, payload);

  return entryContentSchema.parse(JSON.parse(plaintext));
}
