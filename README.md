# arpeggio

GPIO for Deno on Raspberry Pi. Uses the Linux GPIO chardev v2 (via FFI), with automatic chip detection for Pi 3, 4, and 5.

**Requirements:** Deno 2.x+, Linux 5.10+, access to `/dev/gpiochip*` (e.g. user in `gpio` group). Pass `--allow-ffi` and `--allow-read=/dev` when
running (or `-A` for scripts that use hardware PWM).

**Tested on Raspberry Pi 3.** Feedback on Pi 4/5 compatibility is welcome.

---

## Quick start

```ts
import { LED, sleep } from "@pinta365/arpeggio";

const led = new LED(17);
led.on();
await sleep(2000);
led.off();
led.close();
```

```sh
deno run -A your_script.ts
```

For real applications you want to supply the permissions you actually need, for this example it should be --allow-ffi --allow-read=/dev

---

## API overview

**Core:**

| Export                          | Description                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| `requestInput(pin)`             | Pin as input (no pull).                                                                          |
| `requestInputPullUp(pin)`       | Input with pull-up.                                                                              |
| `requestInputPullDown(pin)`     | Input with pull-down.                                                                            |
| `requestOutput(pin)`            | Pin as output.                                                                                   |
| `GpioLine`                      | `.read()`, `.write(bool)`, `.close()`, `.pin`, `.closed`.                                        |
| `discoverChip()`                | Find Pi GPIO chip; returns `{ path, name, label, lines, fd }`. Caller must close `fd` when done. |
| `sleep(ms)`                     | Resolve after `ms` milliseconds. Use with `await sleep(2000)`.                                   |
| `runWithCleanup(main, cleanup)` | Run async `main`; call `cleanup` on finish, throw, or Ctrl+C.                                    |
| `onExit(cleanup)`               | Run `cleanup` on Ctrl+C, then exit.                                                              |
| `HardwarePwm`                   | Raw hardware PWM (sysfs). See Hardware PWM below.                                                |
| `GPIO_V2_LINE_FLAG_*`           | Constants for line flags (INPUT, OUTPUT, BIAS_*, etc.).                                          |

**Devices:** Higher-level wrappers

| Device              | Purpose                                                         |
| ------------------- | --------------------------------------------------------------- |
| `LED`               | on(), off(), toggle(), blink(onMs, offMs, n?).                  |
| `Button`            | isPressed (pull-up: short to GND = pressed).                    |
| `Servo`             | Position -1..1; min(), center(), max(), detach(). Software PWM. |
| `ServoHw`           | Same as Servo; hardware PWM, reduce idle jitter.                |
| `ContinuousServo`   | forward(), backward(), stop(); value -1..1.                     |
| `ContinuousServoHw` | Same; hardware PWM.                                             |
| `DimmableLed`       | Brightness 0–1; on(), off(), toggle().                          |
| `SpeccedServo`      | setAngle(deg), .angle; minAngle, maxAngle.                      |
| `SpeccedServoHw`    | Same; hardware PWM.                                             |

Options (e.g. `minPulseWidth`, `maxPulseWidth`, `frameWidth`) are documented on the types. Always call `.close()` (or use `runWithCleanup`) when done.

---

## Hardware PWM

Use **ServoHw**, **ContinuousServoHw**, or **SpeccedServoHw** (and optionally `HardwarePwm`) when the output is on a PWM pin for better timing and
reduced idle jitter.

1. **Enable PWM** in `/boot/firmware/config.txt`: add `dtoverlay=pwm` (or `pwm-2chan` on Pi 4). Reboot.
2. **Pins:** pwmchip0 channel 0 → GPIO 18, channel 1 → GPIO 19 on **Pi 3 and Pi 4** (with `pwm`/`pwm-2chan`). On **Pi 5**, PWM is on the RP1
   controller (typically pwmchip2); GPIO 18 is channel 2 on that chip—check your overlay and `pwmchip*` paths.
3. **Run:** Hardware PWM needs sysfs; use `deno run -A your_script.ts`. If you see "device busy", run once:
   `echo 0 | sudo tee /sys/class/pwm/pwmchip0/unexport`.

---

## Pin numbering

Pins are BCM GPIO numbers (e.g. physical pin 11 = GPIO 17 → use `17`).

---

## Permissions

If opening `/dev/gpiochip*` fails, add your user to the `gpio` group:

```sh
sudo usermod -aG gpio $USER
```

Log out and back in (or use `newgrp gpio`).
