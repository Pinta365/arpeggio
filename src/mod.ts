import {
    GPIO_V2_GET_LINE_IOCTL,
    GPIO_V2_LINE_FLAG_BIAS_PULL_DOWN,
    GPIO_V2_LINE_FLAG_BIAS_PULL_UP,
    GPIO_V2_LINE_FLAG_INPUT,
    GPIO_V2_LINE_FLAG_OUTPUT,
    GPIO_V2_LINE_GET_VALUES_IOCTL,
    GPIO_V2_LINE_SET_VALUES_IOCTL,
} from "./constants.ts";
import { sysClose, sysIoctl } from "./ffi.ts";
import { discoverChip } from "./discovery.ts";
import { createLineRequestBuf, createLineValuesBuf, readLineRequestFd, readLineValuesBits } from "./structs.ts";

const CONSUMER = "arpeggio";

/**
 * A handle to a single GPIO line. Returned by `requestInput` / `requestOutput`.
 * Call `.close()` when done to release the line.
 */
export class GpioLine {
    #lineFd: number;
    #chipFd: number;
    #pin: number;
    #closed = false;

    /** @internal */
    constructor(lineFd: number, chipFd: number, pin: number) {
        this.#lineFd = lineFd;
        this.#chipFd = chipFd;
        this.#pin = pin;
    }

    /** Read the current logic level. */
    read(): boolean {
        this.#assertOpen();
        const buf = createLineValuesBuf(1n, 0n);
        sysIoctl(this.#lineFd, GPIO_V2_LINE_GET_VALUES_IOCTL, buf);
        return (readLineValuesBits(buf) & 1n) !== 0n;
    }

    /** Set the output level. Only valid for lines opened as output. */
    write(value: boolean): void {
        this.#assertOpen();
        const buf = createLineValuesBuf(1n, value ? 1n : 0n);
        sysIoctl(this.#lineFd, GPIO_V2_LINE_SET_VALUES_IOCTL, buf);
    }

    /** Release the GPIO line and close file descriptors. */
    close(): void {
        if (this.#closed) return;
        this.#closed = true;
        sysClose(this.#lineFd);
        sysClose(this.#chipFd);
    }

    /** GPIO pin (line offset) for this line. */
    get pin(): number {
        return this.#pin;
    }

    /** True if the line has been closed. */
    get closed(): boolean {
        return this.#closed;
    }

    #assertOpen(): void {
        if (this.#closed) {
            throw new Error(`GpioLine for pin ${this.#pin} is already closed`);
        }
    }
}

/** @internal */
function requestLine(pin: number, flags: bigint): GpioLine {
    const chip = discoverChip();
    try {
        const reqBuf = createLineRequestBuf(pin, flags, CONSUMER);
        sysIoctl(chip.fd, GPIO_V2_GET_LINE_IOCTL, reqBuf);
        const lineFd = readLineRequestFd(reqBuf);
        if (lineFd < 0) {
            throw new Error(
                `GPIO_V2_GET_LINE_IOCTL returned invalid fd (${lineFd}) for pin ${pin}`,
            );
        }
        return new GpioLine(lineFd, chip.fd, pin);
    } catch (e) {
        sysClose(chip.fd);
        throw e;
    }
}

/**
 * Request a GPIO pin as input and return a handle.
 *
 * ```ts
 * const btn = requestInput(17);
 * console.log(btn.read());
 * btn.close();
 * ```
 */
export function requestInput(pin: number): GpioLine {
    return requestLine(pin, GPIO_V2_LINE_FLAG_INPUT);
}

/**
 * Request a GPIO pin as input with internal pull-up resistor enabled.
 */
export function requestInputPullUp(pin: number): GpioLine {
    return requestLine(pin, GPIO_V2_LINE_FLAG_INPUT | GPIO_V2_LINE_FLAG_BIAS_PULL_UP);
}

/**
 * Request a GPIO pin as input with internal pull-down resistor enabled.
 */
export function requestInputPullDown(pin: number): GpioLine {
    return requestLine(pin, GPIO_V2_LINE_FLAG_INPUT | GPIO_V2_LINE_FLAG_BIAS_PULL_DOWN);
}

/**
 * Request a GPIO pin as output and return a handle.
 *
 * ```ts
 * const led = requestOutput(17);
 * led.write(true);
 * led.close();
 * ```
 */
export function requestOutput(pin: number): GpioLine {
    return requestLine(pin, GPIO_V2_LINE_FLAG_OUTPUT);
}

export { type ChipInfo, discoverChip } from "./discovery.ts";
export { sleep } from "./sleep.ts";
export { HardwarePwm } from "./hw_pwm.ts";
export { onExit, runWithCleanup } from "./run.ts";
export {
    GPIO_V2_LINE_FLAG_ACTIVE_LOW,
    GPIO_V2_LINE_FLAG_BIAS_DISABLED,
    GPIO_V2_LINE_FLAG_BIAS_PULL_DOWN,
    GPIO_V2_LINE_FLAG_BIAS_PULL_UP,
    GPIO_V2_LINE_FLAG_INPUT,
    GPIO_V2_LINE_FLAG_OPEN_DRAIN,
    GPIO_V2_LINE_FLAG_OPEN_SOURCE,
    GPIO_V2_LINE_FLAG_OUTPUT,
} from "./constants.ts";
