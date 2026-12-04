export async function persistThenCommit<T>(
  next: T,
  persist: (next: T) => Promise<void>,
  commit: (next: T) => void,
): Promise<void> {
  await persist(next);
  commit(next);
}
