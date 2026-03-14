/**
 * Higher-level devices built on arpeggio (LED, Servo, ServoHw, ContinuousServo, DimmableLed, Button, SpeccedServo).
 * Uses software PWM for Servo, ContinuousServo, and DimmableLed. Use ServoHw, ContinuousServoHw, SpeccedServoHw for hardware PWM (reduced jitter).
 */
export { LED } from "./led.ts";
export { Servo, type ServoOptions } from "./servo.ts";
export { ServoHw, type ServoHwOptions } from "./servo_hw.ts";
export { ContinuousServo, type ContinuousServoOptions } from "./continuous_servo.ts";
export { ContinuousServoHw, type ContinuousServoHwOptions } from "./continuous_servo_hw.ts";
export { SpeccedServo, type SpeccedServoOptions } from "./specced_servo.ts";
export { SpeccedServoHw, type SpeccedServoHwOptions } from "./specced_servo_hw.ts";
export { DimmableLed, type DimmableLedOptions } from "./dimmable_led.ts";
export { Button } from "./button.ts";
