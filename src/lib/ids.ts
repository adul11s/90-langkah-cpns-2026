/** ID acak lokal (tidak dipakai sebagai rahasia). */
export function randomId(prefix: string, bytes = 8): string {
  const array = new Uint8Array(bytes);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < bytes; i += 1) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = [...array].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}-${hex}`;
}
