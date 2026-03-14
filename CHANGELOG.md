# Changelog

## 0.0.1 (test release)

- GPIO: requestInput, requestOutput, requestInputPullUp/PullDown, GpioLine read/write/close
- Chip discovery for Pi 3/4/5 (pinctrl-bcm2835, pinctrl-bcm2711, rp1-gpio)
- sleep(ms) helper (await sleep(2000))
- Software PWM (50 Hz, Temporal-based timing)
- Devices: LED, Servo, ContinuousServo, DimmableLed, Button, SpeccedServo
- Hardware PWM (sysfs): HardwarePwm, ServoHw, ContinuousServoHw, SpeccedServoHw
- runWithCleanup / onExit for SIGINT cleanup
