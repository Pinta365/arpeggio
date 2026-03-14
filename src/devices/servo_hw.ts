/**
 * Servo driven by hardware PWM (sysfs). Same API as Servo but uses the Pi's PWM hardware
 * for stable timing and no idle jitter. Use a PWM-capable pin (e.g. GPIO 18 = pwmchip0 ch0 on Pi 4).
 */
import { HardwarePwm } from "../hw_pwm.ts";

const DEFAULT_FRAME_NS = 20_000_000; // 20 ms
const DEFAULT_MIN_PULSE_NS = 500_000; // 0.5 ms
const DEFAULT_MAX_PULSE_NS = 2_500_000; // 2.5 ms

export interface ServoHwOptions {
    /** Min pulse width in ms (default 0.5). */
    minPulseWidth?: number;
    /** Max pulse width in ms (default 2.5). */
    maxPulseWidth?: number;
    /** Frame width in ms (default 20). */
    frameWidth?: number;
}

function msToNs(ms: number): number {
    return Math.round(ms * 1_000_000);
}

export class ServoHw {
    #pwm: HardwarePwm;
    #minPulseNs: number;
    #maxPulseNs: number;
    #periodNs: number;
    #value: number;
    #attached = true;

    /**
     * @param pwmChip - PWM chip number (e.g. 0 for pwmchip0)
     * @param pwmChannel - Channel (e.g. 0 for GPIO 18 on Pi 4)
     * @param options - Optional pulse width and frame settings
     */
    constructor(
        pwmChip: number,
        pwmChannel: number,
        options: ServoHwOptions = {},
    ) {
        this.#periodNs = options.frameWidth != null ? msToNs(options.frameWidth) : DEFAULT_FRAME_NS;
        this.#minPulseNs = options.minPulseWidth != null ? msToNs(options.minPulseWidth) : DEFAULT_MIN_PULSE_NS;
        this.#maxPulseNs = options.maxPulseWidth != null ? msToNs(options.maxPulseWidth) : DEFAULT_MAX_PULSE_NS;
        this.#value = 0;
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

    /** Position from -1 (min) to 1 (max), 0 = center. */
    get value(): number {
        return this.#value;
    }

    set value(v: number) {
        this.#value = Math.max(-1, Math.min(1, v));
        this.#attached = true;
        this.#updateDuty();
        this.#pwm.enable();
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

    /** Stop driving (reduces power; position may drift). */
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
