/**
 * Continuous-rotation servo driven by hardware PWM. Same API as ContinuousServo
 * (forward/backward/stop, value -1..1) but uses the Pi's PWM hardware. Use a PWM pin (e.g. GPIO 18).
 */
import { HardwarePwm } from "../hw_pwm.ts";

const DEFAULT_FRAME_NS = 20_000_000;
const DEFAULT_MIN_PULSE_NS = 500_000;
const DEFAULT_MAX_PULSE_NS = 2_500_000;

export interface ContinuousServoHwOptions {
    /** Pulse width at "full backward" in ms (default 0.5). */
    minPulseWidth?: number;
    /** Pulse width at "full forward" in ms (default 2.5). */
    maxPulseWidth?: number;
    /** Frame width in ms (default 20). */
    frameWidth?: number;
}

function msToNs(ms: number): number {
    return Math.round(ms * 1_000_000);
}

export class ContinuousServoHw {
    #pwm: HardwarePwm;
    #minPulseNs: number;
    #maxPulseNs: number;
    #periodNs: number;
    #value = 0;
    #attached = true;

    /**
     * @param pwmChip - PWM chip number (e.g. 0)
     * @param pwmChannel - Channel (e.g. 0 for GPIO 18)
     * @param options - Optional pulse width and frame settings
     */
    constructor(
        pwmChip: number,
        pwmChannel: number,
        options: ContinuousServoHwOptions = {},
    ) {
        this.#periodNs = options.frameWidth != null ? msToNs(options.frameWidth) : DEFAULT_FRAME_NS;
        this.#minPulseNs = options.minPulseWidth != null ? msToNs(options.minPulseWidth) : DEFAULT_MIN_PULSE_NS;
        this.#maxPulseNs = options.maxPulseWidth != null ? msToNs(options.maxPulseWidth) : DEFAULT_MAX_PULSE_NS;
        this.#pwm = new HardwarePwm(pwmChip, pwmChannel, {
            periodNs: this.#periodNs,
            dutyCycleNs: this.#valueToPulseNs(0),
        });
        this.#pwm.enable();
    }

    #valueToPulseNs(value: number): number {
        const mid = (this.#minPulseNs + this.#maxPulseNs) / 2;
        const halfRange = (this.#maxPulseNs - this.#minPulseNs) / 2;
        return Math.round(mid + value * halfRange);
    }

    #updateDuty(): void {
        this.#pwm.setDutyCycleNs(this.#valueToPulseNs(this.#value));
    }

    /** Speed/direction: -1 (full one way), 0 (stop), 1 (full other way). */
    get value(): number {
        return this.#value;
    }

    set value(v: number) {
        this.#value = Math.max(-1, Math.min(1, v));
        this.#attached = true;
        this.#updateDuty();
        this.#pwm.enable();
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

    /** Stop driving (servo coasts). */
    detach(): void {
        this.#attached = false;
        this.#pwm.disable();
    }

    /** Resume driving after detach. */
    attach(): void {
        this.#attached = true;
        this.#updateDuty();
        this.#pwm.enable();
    }

    /** Release the PWM channel (unexport). */
    close(): void {
        this.#pwm.disable();
        this.#pwm.close();
    }
}
