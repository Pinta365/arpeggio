/**
 * Software PWM: drives a GPIO output line with configurable frequency and duty cycle.
 * Uses setTimeout for frame scheduling and Temporal-based busy-wait for accurate pulse width (e.g. servos).
 */
import type { GpioLine } from "./mod.ts";

/** @internal Busy-wait until the given duration has elapsed. Uses Temporal for monotonic, high-resolution timing. */
function busyWait(duration: Temporal.Duration): void {
    const end = Temporal.Now.instant().add(duration);
    while (Temporal.Instant.compare(Temporal.Now.instant(), end) < 0) { /* are we there yet? */ }
}

export interface SoftwarePwmOptions {
    /** Frequency in Hz (e.g. 50 for servo, 100 for LED). */
    frequency: number;
    /** Duty cycle 0–1. */
    dutyCycle: number;
}

/**
 * Software PWM controller. Start with start(), update with setDutyCycle(), stop with stop().
 * Caller must ensure the line is an output and close() it when done.
 */
export class SoftwarePwm {
    #line: GpioLine;
    #frequency: number;
    #dutyCycle: number;
    #running = false;
    #timeoutId: ReturnType<typeof setTimeout> | null = null;

    /**
     * @param line - GPIO output line (caller must requestOutput and close when done)
     * @param options - frequency (Hz) and dutyCycle (0–1)
     */
    constructor(line: GpioLine, options: SoftwarePwmOptions) {
        this.#line = line;
        this.#frequency = options.frequency;
        this.#dutyCycle = Math.max(0, Math.min(1, options.dutyCycle));
    }

    /** Set duty cycle (0–1). Takes effect on next frame if running. */
    setDutyCycle(value: number): void {
        this.#dutyCycle = Math.max(0, Math.min(1, value));
    }

    get dutyCycle(): number {
        return this.#dutyCycle;
    }

    /** Set frequency in Hz. Takes effect on next frame if running. */
    setFrequency(hz: number): void {
        this.#frequency = hz;
    }

    get frequency(): number {
        return this.#frequency;
    }

    get running(): boolean {
        return this.#running;
    }

    /** Frame length in integer microseconds (1 µs resolution). */
    #frameDuration(): Temporal.Duration {
        const frameUs = Math.round(1_000_000 / this.#frequency);
        return Temporal.Duration.from({ microseconds: frameUs });
    }

    #schedule(): void {
        if (!this.#running) return;
        const frameDuration = this.#frameDuration();
        const frameUs = frameDuration.total({ unit: "microsecond" });
        const onUs = Math.round(this.#dutyCycle * frameUs);
        const onDuration = Temporal.Duration.from({ microseconds: onUs });
        if (onUs >= frameUs) {
            this.#line.write(true);
            this.#timeoutId = setTimeout(() => this.#schedule(), frameUs / 1000);
            return;
        }
        if (onUs > 0) {
            this.#line.write(true);
            busyWait(onDuration);
            this.#line.write(false);
        }
        const offDuration = frameDuration.subtract(onDuration);
        const offMs = offDuration.total({ unit: "millisecond" });
        this.#timeoutId = setTimeout(() => this.#schedule(), offMs);
    }

    /** Start PWM. */
    start(): void {
        if (this.#running) return;
        this.#running = true;
        this.#schedule();
    }

    /** Stop PWM and set line low. */
    stop(): void {
        this.#running = false;
        if (this.#timeoutId != null) {
            clearTimeout(this.#timeoutId);
            this.#timeoutId = null;
        }
        this.#line.write(false);
    }
}
