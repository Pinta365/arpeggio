/**
 * Resolves after the given number of milliseconds.
 * Use with `await`: `await sleep(2000)`.
 */
export function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
