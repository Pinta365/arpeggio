import { sleep, SpeccedServoHw } from "../mod.ts";

const servo = new SpeccedServoHw(0, 0, { minAngle: 0, maxAngle: 180 });

servo.center();
await sleep(1000);
servo.setAngle(90);
await sleep(1000);
servo.min();
await sleep(1000);
servo.max();
await sleep(1000);
servo.close();
