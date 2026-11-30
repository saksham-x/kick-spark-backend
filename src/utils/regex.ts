/** Escapes user input before it is embedded in a MongoDB $regex. */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function searchRegex(input: string): RegExp {
  return new RegExp(escapeRegex(input.trim()), 'i');
}
