import { randomInt } from "node:crypto";
import { z } from "zod";

export const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9._-]{2,29}$/, "Use 3-30 letters, numbers, dots, dashes or underscores");

// No look-alike characters, because people copy it by hand.
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const generateTemporaryPassword = () =>
  Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export const temporaryExpiry = () => new Date(Date.now() + 24 * 60 * 60_000);
