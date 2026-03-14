import { ServoHw, sleep } from "../mod.ts";

const servo = new ServoHw(0, 0);

servo.center();
await sleep(1000);
servo.min();
await sleep(1000);
servo.max();
await sleep(1000);
servo.center();
await sleep(1000);

servo.close();
