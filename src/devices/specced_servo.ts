/**
 * Degree-aware servo: set up with an angle range (e.g. 0–180°) and optional
 * pulse widths. Use setAngle(deg) and .angle instead of .value.
 */
import { Servo } from "./servo.ts";
import type { ServoOptions } from "./servo.ts";

export interface SpeccedServoOptions extends ServoOptions {
    /** Angle at position -1 (default 0). */
    minAngle?: number;
    /** Angle at position 1 (default 180). */
    maxAngle?: number;
}

/**
 * Servo with a defined angle range. Initialize with minAngle/maxAngle (and
 * optionally pulse widths from the datasheet). Then use setAngle(deg) and .angle.
 */
export class SpeccedServo {
    #servo: Servo;
    #minAngle: number;
    #maxAngle: number;

    /**
     * @param pin - GPIO pin number (BCM) for the servo signal
     * @param options - minAngle, maxAngle, and optional pulse/frame settings
     */
    constructor(pin: number, options: SpeccedServoOptions = {}) {
        this.#minAngle = options.minAngle ?? 0;
        this.#maxAngle = options.maxAngle ?? 180;
        this.#servo = new Servo(pin, {
            minPulseWidth: options.minPulseWidth,
            maxPulseWidth: options.maxPulseWidth,
            frameWidth: options.frameWidth,
        });
    }

    #angleToPosition(deg: number): number {
        const range = this.#maxAngle - this.#minAngle;
        if (range === 0) return 0;
        return (deg - this.#minAngle) / range * 2 - 1;
    }

    #positionToAngle(pos: number): number {
        const range = this.#maxAngle - this.#minAngle;
        return (pos + 1) / 2 * range + this.#minAngle;
    }

    /** Current angle in degrees. */
    get angle(): number {
        return this.#positionToAngle(this.#servo.value);
    }

    /** Set angle in degrees (clamped to minAngle–maxAngle). */
    setAngle(deg: number): void {
        const clamped = Math.max(this.#minAngle, Math.min(this.#maxAngle, deg));
        this.#servo.value = this.#angleToPosition(clamped);
    }

    /** Angle at the minimum position. */
    get minAngle(): number {
        return this.#minAngle;
    }

    /** Angle at the maximum position. */
    get maxAngle(): number {
        return this.#maxAngle;
    }

    /** Move to minimum angle. */
    min(): void {
        this.#servo.min();
    }

    /** Move to center angle (halfway between min and max). */
    center(): void {
        this.#servo.center();
    }

    /** Move to maximum angle. */
    max(): void {
        this.#servo.max();
    }

    /** Stop driving the line (reduces jitter). */
    detach(): void {
        this.#servo.detach();
    }

    /** Resume driving after detach. */
    attach(): void {
        this.#servo.attach();
    }

    /** Release the GPIO line. */
    close(): void {
        this.#servo.close();
    }
}
