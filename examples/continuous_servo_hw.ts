import { ContinuousServoHw, sleep } from "../mod.ts";

const servo = new ContinuousServoHw(0, 0);

servo.forward();
await sleep(1000);
servo.stop();
await sleep(500);
servo.backward();
await sleep(1000);
servo.stop();

servo.close();
