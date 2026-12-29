/** Reads text aloud in the browser's own English voice. Resolves when it finishes or is cancelled. */
export function speak(text: string): Promise<void> {
  return new Promise((resolve) => {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-GB";
    utterance.onend = utterance.onerror = () => resolve();
    speechSynthesis.speak(utterance);
  });
}
