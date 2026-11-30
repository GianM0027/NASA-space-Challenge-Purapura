// ABOUTME: Sign-up password confirmation: the message shown while the two typed passwords differ
// ABOUTME: Owner: Gian (written by Federico with Gian's OK). Pure, tested in AccountPanel.test.tsx

/** Message to show while the two passwords of the sign-up form differ, or null (nothing typed yet or equal). */
export function passwordMismatch(password: string, confirmation: string): string | null {
  return confirmation !== '' && password !== confirmation ? 'The two passwords do not match.' : null
}
