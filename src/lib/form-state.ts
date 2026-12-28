/** What a form action hands back to its form: a message to show, never a silent no-op. */
export type FormState = { error?: string; ok?: string };
export const EMPTY_FORM: FormState = {};
