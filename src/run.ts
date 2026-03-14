/**
 * Register a cleanup function to run on SIGINT (Ctrl+C) and then exit.
 * Prevents double-run if called again before exit.
 * @param cleanup - Function to run on Ctrl+C before exit
 */
export function onExit(cleanup: () => void): void {
    let done = false;
    const run = () => {
        if (done) return;
        done = true;
        cleanup();
        Deno.exit(0);
    };
    Deno.addSignalListener("SIGINT", run);
}

/**
 * Run an async main function and run cleanup when it finishes (or throws).
 * Also registers cleanup on SIGINT (Ctrl+C). Cleanup runs at most once per
 * normal exit; on Ctrl+C it runs and then the process exits.
 * @param main - Async function to run
 * @param cleanup - Function to run on normal completion or Ctrl+C
 */
export async function runWithCleanup(
    main: () => Promise<void>,
    cleanup: () => void,
): Promise<void> {
    onExit(cleanup);
    try {
        await main();
    } finally {
        cleanup();
    }
}
