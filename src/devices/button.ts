/**
 * Button device: is_pressed (read). Uses pull-up by default (LOW when pressed).
 */
import { requestInputPullDown, requestInputPullUp } from "../mod.ts";
import type { GpioLine } from "../mod.ts";

export class Button {
    #line: GpioLine;
    #pullUp: boolean;

    /**
     * @param pin - GPIO pin number (BCM) for the button input
     * @param pullUp - If true (default), use internal pull-up (pressed = LOW); else pull-down (pressed = HIGH)
     */
    constructor(pin: number, pullUp = true) {
        this.#line = pullUp ? requestInputPullUp(pin) : requestInputPullDown(pin);
        this.#pullUp = pullUp;
    }

    /** True when the button is pressed. Pull-up: pressed = LOW; pull-down: pressed = HIGH. */
    get isPressed(): boolean {
        const raw = this.#line.read();
        return this.#pullUp ? !raw : raw;
    }

    /** Release the GPIO line. */
    close(): void {
        this.#line.close();
    }
}
