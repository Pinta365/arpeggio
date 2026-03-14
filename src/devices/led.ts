/**
 * LED device: on(), off(), toggle(), blink(). Wraps a GPIO output line.
 */
import { requestOutput } from "../mod.ts";
import type { GpioLine } from "../mod.ts";

export class LED {
    #line: GpioLine;
    #blinkTimeoutId: ReturnType<typeof setTimeout> | null = null;

    /** @param pin - GPIO pin number (BCM) for the LED output. */
    constructor(pin: number) {
        this.#line = requestOutput(pin);
    }

    /** Turn the LED on. */
    on(): void {
        this.#stopBlink();
        this.#line.write(true);
    }

    /** Turn the LED off. */
    off(): void {
        this.#stopBlink();
        this.#line.write(false);
    }

    /** Toggle: if on, turn off; if off, turn on. */
    toggle(): void {
        this.#stopBlink();
        this.#line.write(!this.#line.read());
    }

    /** Whether the LED is currently on. */
    get isOn(): boolean {
        return this.#line.read();
    }

    /**
     * Blink: on for onMs, off for offMs, repeat n times (undefined = forever).
     */
    blink(onMs = 1000, offMs = 1000, n?: number): void {
        this.#stopBlink();
        let count = 0;
        const cycle = (): void => {
            this.#line.write(true);
            this.#blinkTimeoutId = setTimeout(() => {
                this.#line.write(false);
                count++;
                if (n != null && count >= n) return;
                this.#blinkTimeoutId = setTimeout(cycle, offMs);
            }, onMs);
        };
        cycle();
    }

    #stopBlink(): void {
        if (this.#blinkTimeoutId != null) {
            clearTimeout(this.#blinkTimeoutId);
            this.#blinkTimeoutId = null;
        }
    }

    /** Release the GPIO line. */
    close(): void {
        this.#stopBlink();
        this.#line.write(false);
        this.#line.close();
    }
}
