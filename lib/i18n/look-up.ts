export type Messages = { [key: string]: string | Messages };

/** Finds a text by its dotted key. */
export function lookUp(messages: Messages, key: string): string | undefined {
  let value: string | Messages | undefined = messages;
  for (const part of key.split('.')) value = typeof value === 'object' ? value[part] : undefined;
  return typeof value === 'string' ? value : undefined;
}
