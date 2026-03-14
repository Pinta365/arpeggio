/**
 * ContinuousServo: forward / backward / stop. Same PWM as a positional Servo
 * but no angle – rotation speed/direction. value -1 = full one way, 0 = stop, 1 = full other way.
 */
import { requestOutput } from "../mod.ts";
import type { GpioLine } from "../mod.ts";
import { SoftwarePwm } from "../pwm.ts";

const DEFAULT_FRAME_MS = 20;
const DEFAULT_MIN_PULSE_MS = 0.5;
const DEFAULT_MAX_PULSE_MS = 2.5;

export interface ContinuousServoOptions {
    /** Pulse width at "full backward" in ms (default 0.5). */
    minPulseWidth?: number;
    /** Pulse width at "full forward" in ms (default 2.5). */
    maxPulseWidth?: number;
    /** Frame width in ms (default 20). */
    frameWidth?: number;
}

export class ContinuousServo {
    #line: GpioLine;
    #pwm: SoftwarePwm;
    #minPulseMs: number;
    #maxPulseMs: number;
    #frameMs: number;
    #value = 0;
    #attached = true;

    /**
     * @param pin - GPIO pin number (BCM) for the servo signal
     * @param options - Optional pulse width and frame settings
     */
    constructor(pin: number, options: ContinuousServoOptions = {}) {
        this.#minPulseMs = options.minPulseWidth ?? DEFAULT_MIN_PULSE_MS;
        this.#maxPulseMs = options.maxPulseWidth ?? DEFAULT_MAX_PULSE_MS;
        this.#frameMs = options.frameWidth ?? DEFAULT_FRAME_MS;
        this.#line = requestOutput(pin);
        const frequency = 1000 / this.#frameMs;
        this.#pwm = new SoftwarePwm(this.#line, { frequency, dutyCycle: 0 });
        this.#updateDuty();
        this.#pwm.start();
    }

    #valueToPulseMs(value: number): number {
        const mid = (this.#minPulseMs + this.#maxPulseMs) / 2;
        const halfRange = (this.#maxPulseMs - this.#minPulseMs) / 2;
        return mid + value * halfRange;
    }

    #updateDuty(): void {
        const pulseMs = this.#valueToPulseMs(this.#value);
        this.#pwm.setDutyCycle(pulseMs / this.#frameMs);
    }

    /** Speed/direction: -1 (full one way), 0 (stop), 1 (full other way). */
    get value(): number {
        return this.#value;
    }

    set value(v: number) {
        this.#value = Math.max(-1, Math.min(1, v));
        this.#attached = true;
        this.#updateDuty();
        this.#pwm.start();
    }

    /** Full speed forward (value 1). */
    forward(): void {
        this.value = 1;
    }

    /** Full speed backward (value -1). */
    backward(): void {
        this.value = -1;
    }

    /** Stop (value 0). */
    stop(): void {
        this.value = 0;
    }

    /** Stop driving the line (servo coasts). */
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
