/** Hands a text to the browser as a file to keep. */
export function saveFile(name: string, text: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  link.download = name;
  link.click();
  // Not at once: some browsers only begin to read it a little later.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
