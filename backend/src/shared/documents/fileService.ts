import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../../config/env";
import { Errors } from "../errors/AppError";

const TYPES: Record<string, { ext: string; magic: number[] }> = {
  "application/pdf": { ext: ".pdf", magic: [0x25, 0x50, 0x44, 0x46] },
  "image/png": { ext: ".png", magic: [0x89, 0x50, 0x4e, 0x47] },
  "image/jpeg": { ext: ".jpg", magic: [0xff, 0xd8, 0xff] },
};
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

const root = path.resolve(env.FILE_STORAGE_PATH);

/** Stores a file under a random name and returns its private key. */
export async function saveFile(organizationId: string, buffer: Buffer, mime: string) {
  const type = TYPES[mime];
  const valid = type && type.magic.every((byte, i) => buffer[i] === byte);
  if (!valid) throw Errors.validation({ file: "Only real PDF, PNG or JPEG files are allowed" });
  if (buffer.length > MAX_FILE_BYTES) throw Errors.validation({ file: "File is larger than 5 MB" });

  const key = `${organizationId}/${randomUUID()}${type.ext}`;
  await mkdir(path.join(root, organizationId), { recursive: true });
  await writeFile(path.join(root, key), buffer, { flag: "wx" });
  return key;
}

/** Call only after checking organization and permission for the document. */
export function readStoredFile(key: string) {
  const full = path.resolve(root, key);
  if (!full.startsWith(root + path.sep)) throw Errors.notFound("File");
  return readFile(full);
}
