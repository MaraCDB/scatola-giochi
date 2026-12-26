/**
 * Asks the browser for fullscreen. The request starts synchronously, so it stays inside the tap that called this.
 * Every failure is ignored and the promise always resolves.
 */
export async function requestFullscreen(doc: Document): Promise<void> {
  try {
    await doc.documentElement.requestFullscreen?.();
  } catch {
    return;
  }
}
