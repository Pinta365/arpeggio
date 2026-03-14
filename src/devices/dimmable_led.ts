/**
 * Dimmable LED: brightness 0–1 via software PWM. .on(), .off(), .value.
 */
import { requestOutput } from "../mod.ts";
import type { GpioLine } from "../mod.ts";
import { SoftwarePwm } from "../pwm.ts";

export interface DimmableLedOptions {
    /** PWM frequency in Hz (default 100). */
    frequency?: number;
    /** Initial brightness 0–1 (default 0). */
    initialValue?: number;
}

export class DimmableLed {
    #line: GpioLine;
    #pwm: SoftwarePwm;
    #value = 0;

    /**
     * @param pin - GPIO pin number (BCM) for the LED output
     * @param options - Optional frequency (Hz) and initial brightness (0–1)
     */
    constructor(pin: number, options: DimmableLedOptions = {}) {
        const freq = options.frequency ?? 100;
        this.#line = requestOutput(pin);
        const initial = options.initialValue ?? 0;
        this.#pwm = new SoftwarePwm(this.#line, { frequency: freq, dutyCycle: initial });
        this.#value = initial;
        if (initial > 0) this.#pwm.start();
    }

    /** Brightness 0 (off) to 1 (full). */
    get value(): number {
        return this.#value;
    }

    set value(v: number) {
        this.#value = Math.max(0, Math.min(1, v));
        this.#pwm.setDutyCycle(this.#value);
        if (this.#value === 0) this.#pwm.stop();
        else if (!this.#pwm.running) this.#pwm.start();
    }

    /** Full on. */
    on(): void {
        this.value = 1;
    }

    /** Off. */
    off(): void {
        this.value = 0;
    }

    /** Toggle between off and previous non-zero, or 1. */
    toggle(): void {
        this.value = this.#value > 0 ? 0 : 1;
    }

    /** Release the GPIO line. */
    close(): void {
        this.#pwm.stop();
        this.#line.write(false);
        this.#line.close();
    }
}
