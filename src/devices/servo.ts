/**
 * Servo device: value -1..1, min(), center(), max(), detach(). Uses software PWM (50 Hz).
 */
import { requestOutput } from "../mod.ts";
import type { GpioLine } from "../mod.ts";
import { SoftwarePwm } from "../pwm.ts";

const DEFAULT_FRAME_MS = 20;
const DEFAULT_MIN_PULSE_MS = 0.5;
const DEFAULT_MAX_PULSE_MS = 2.5;

export interface ServoOptions {
    /** Min pulse width in ms (default 0.5). */
    minPulseWidth?: number;
    /** Max pulse width in ms (default 2.5). */
    maxPulseWidth?: number;
    /** Frame width in ms (default 20). */
    frameWidth?: number;
}

export class Servo {
    #line: GpioLine;
    #pwm: SoftwarePwm;
    #minPulseMs: number;
    #maxPulseMs: number;
    #frameMs: number;
    #value: number;
    #attached = true;

    /**
     * @param pin - GPIO pin number (BCM) for the servo signal
     * @param options - Optional pulse width and frame settings
     */
    constructor(
        pin: number,
        options: ServoOptions = {},
    ) {
        this.#minPulseMs = options.minPulseWidth ?? DEFAULT_MIN_PULSE_MS;
        this.#maxPulseMs = options.maxPulseWidth ?? DEFAULT_MAX_PULSE_MS;
        this.#frameMs = options.frameWidth ?? DEFAULT_FRAME_MS;
        this.#line = requestOutput(pin);
        const frequency = 1000 / this.#frameMs;
        this.#pwm = new SoftwarePwm(this.#line, { frequency, dutyCycle: 0 });
        this.#value = 0;
        this.#updateDuty();
        this.#pwm.start();
    }

    #pulseMsToDuty(pulseMs: number): number {
        return pulseMs / this.#frameMs;
    }

    #valueToPulseMs(value: number): number {
        const mid = (this.#minPulseMs + this.#maxPulseMs) / 2;
        const halfRange = (this.#maxPulseMs - this.#minPulseMs) / 2;
        return mid + value * halfRange;
    }

    #updateDuty(): void {
        const pulseMs = this.#valueToPulseMs(this.#value);
        this.#pwm.setDutyCycle(this.#pulseMsToDuty(pulseMs));
    }

    /** Position from -1 (min) to 1 (max), 0 = center. */
    get value(): number {
        return this.#value;
    }

    set value(v: number) {
        this.#value = Math.max(-1, Math.min(1, v));
        this.#attached = true;
        this.#updateDuty();
        this.#pwm.start();
    }

    /** Current position (-1..1). Same as reading .value. */
    pos(): number {
        return this.#value;
    }

    /** Current position (-1..1). Alias for pos(). */
    position(): number {
        return this.#value;
    }

    /** Set position (-1..1). Same as .value = n. */
    setPos(n: number): void {
        this.value = n;
    }

    /** Set position (-1..1). Alias for setPos(). */
    setPosition(n: number): void {
        this.value = n;
    }

    /** Set to minimum position. */
    min(): void {
        this.value = -1;
    }

    /** Set to center. */
    center(): void {
        this.value = 0;
    }

    /** Set to maximum position. */
    max(): void {
        this.value = 1;
    }

    /**
     * Stop driving the line (reduces jitter when holding position). Call after a short
     * delay (e.g. 50–100 ms) once the move has had time to complete if you want to hold without jitter.
     */
    detach(): void {
        this.#attached = false;
        this.#pwm.stop();
    }

    /** Resume driving after detach. */
    attach(): void {
        this.#attached = true;
        this.#updateDuty();
        this.#pwm.start();
    }

    /** Release the GPIO line. */
    close(): void {
        this.#pwm.stop();
        this.#line.write(false);
        this.#line.close();
    }
}
