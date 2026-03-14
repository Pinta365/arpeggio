/**
 * Hardware PWM via Linux sysfs (/sys/class/pwm/pwmchipN/).
 *
 * Requires PWM enabled on the Pi (e.g. add to /boot/firmware/config.txt):
 *   dtoverlay=pwm  (Pi 4: PWM0 on GPIO 18, PWM1 on GPIO 19)
 *   or dtoverlay=pwm-2chan
 * Pi 5 (RP1) may use pwmchip0 with channels 0–3; confirm with your overlay.
 */

const SYSFS_PWM = "/sys/class/pwm";

/** @internal */
function pwmPath(chip: number, channel: number): string {
    return `${SYSFS_PWM}/pwmchip${chip}/pwm${channel}`;
}

/** @internal */
function writeSysfs(path: string, value: string): void {
    try {
        Deno.writeTextFileSync(path, value);
    } catch (e) {
        throw new Error(`hw_pwm: ${path}: ${e instanceof Error ? e.message : String(e)}`);
    }
}

export interface HardwarePwmOptions {
    /** Period in nanoseconds (e.g. 20_000_000 for 20 ms = 50 Hz servo). */
    periodNs: number;
    /** Initial duty cycle in nanoseconds (e.g. 1_500_000 for 1.5 ms). */
    dutyCycleNs?: number;
}

/**
 * Hardware PWM channel. Uses sysfs; no GPIO line is used—the kernel drives the pin.
 * If the channel is already exported (e.g. from a previous run), it is reused. Call close() when done.
 */
export class HardwarePwm {
    #chip: number;
    #channel: number;
    #periodNs: number;
    #dutyCycleNs: number;
    #enabled = false;
    #closed = false;
    #weExported = false;

    constructor(
        chip: number,
        channel: number,
        options: HardwarePwmOptions,
    ) {
        this.#chip = chip;
        this.#channel = channel;
        this.#periodNs = options.periodNs;
        this.#dutyCycleNs = options.dutyCycleNs ?? 0;
        const base = `${SYSFS_PWM}/pwmchip${chip}`;
        const path = pwmPath(chip, channel);
        const alreadyExported = (() => {
            try {
                return Deno.statSync(path).isDirectory;
            } catch {
                return false;
            }
        })();
        if (!alreadyExported) {
            try {
                Deno.writeTextFileSync(`${base}/export`, String(channel));
                this.#weExported = true;
            } catch (e) {
                throw new Error(
                    `hw_pwm: export channel ${channel} on pwmchip${chip}: ${e instanceof Error ? e.message : String(e)}. ` +
                        "Is PWM enabled? (dtoverlay=pwm or pwm-2chan in config.txt)",
                );
            }
        }
        writeSysfs(`${path}/period`, String(this.#periodNs));
        writeSysfs(`${path}/duty_cycle`, String(this.#dutyCycleNs));
    }

    /** Set period in nanoseconds. */
    setPeriodNs(ns: number): void {
        this.#assertOpen();
        this.#periodNs = ns;
        writeSysfs(pwmPath(this.#chip, this.#channel) + "/period", String(ns));
    }

    /** Set duty cycle in nanoseconds (must be < period). */
    setDutyCycleNs(ns: number): void {
        this.#assertOpen();
        this.#dutyCycleNs = Math.max(0, Math.min(ns, this.#periodNs));
        writeSysfs(pwmPath(this.#chip, this.#channel) + "/duty_cycle", String(this.#dutyCycleNs));
    }

    /** Start output. */
    enable(): void {
        this.#assertOpen();
        if (!this.#enabled) {
            writeSysfs(pwmPath(this.#chip, this.#channel) + "/enable", "1");
            this.#enabled = true;
        }
    }

    /** Stop output (duty cycle goes to 0 on most hardware). */
    disable(): void {
        if (this.#closed) return;
        if (this.#enabled) {
            try {
                writeSysfs(pwmPath(this.#chip, this.#channel) + "/enable", "0");
            } catch {
                // unexport may have already removed the node
            }
            this.#enabled = false;
        }
    }

    /** Period in nanoseconds. */
    get periodNs(): number {
        return this.#periodNs;
    }
    /** Duty cycle in nanoseconds. */
    get dutyCycleNs(): number {
        return this.#dutyCycleNs;
    }
    /** True if the PWM output is enabled. */
    get enabled(): boolean {
        return this.#enabled;
    }

    /** Disable output and, if we exported it, unexport the channel. */
    close(): void {
        if (this.#closed) return;
        this.#closed = true;
        this.disable();
        if (this.#weExported) {
            try {
                writeSysfs(`${SYSFS_PWM}/pwmchip${this.#chip}/unexport`, String(this.#channel));
            } catch {
                // best effort
            }
        }
    }

    #assertOpen(): void {
        if (this.#closed) {
            throw new Error("HardwarePwm is already closed");
        }
    }
}
