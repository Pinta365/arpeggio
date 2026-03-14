/**
 * Degree-aware servo on hardware PWM. Same API as SpeccedServo (setAngle, .angle, minAngle, maxAngle)
 * but backed by ServoHw for stable timing. Use a PWM pin (e.g. GPIO 18).
 */
import { ServoHw } from "./servo_hw.ts";
import type { ServoHwOptions } from "./servo_hw.ts";

export interface SpeccedServoHwOptions extends ServoHwOptions {
    /** Angle at position -1 (default 0). */
    minAngle?: number;
    /** Angle at position 1 (default 180). */
    maxAngle?: number;
}

export class SpeccedServoHw {
    #servo: ServoHw;
    #minAngle: number;
    #maxAngle: number;

    /**
     * @param pwmChip - PWM chip number (e.g. 0)
     * @param pwmChannel - Channel (e.g. 0 for GPIO 18)
     * @param options - minAngle, maxAngle, and optional pulse/frame settings
     */
    constructor(
        pwmChip: number,
        pwmChannel: number,
        options: SpeccedServoHwOptions = {},
    ) {
        this.#minAngle = options.minAngle ?? 0;
        this.#maxAngle = options.maxAngle ?? 180;
        this.#servo = new ServoHw(pwmChip, pwmChannel, {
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

    /** Stop driving (reduces power; position may drift). */
    detach(): void {
        this.#servo.detach();
    }

    /** Resume driving after detach. */
    attach(): void {
        this.#servo.attach();
    }

    /** Release the PWM channel (unexport). */
    close(): void {
        this.#servo.close();
    }
}
