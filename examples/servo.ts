import { Servo, sleep } from "../mod.ts";

const servo = new Servo(18);

servo.center();
await sleep(1000);
servo.min();
await sleep(1000);
servo.max();
await sleep(1000);
servo.center();
await sleep(1000);

servo.close();
