import { DimmableLed, sleep } from "../mod.ts";

const led = new DimmableLed(17);

led.value = 0.5;
await sleep(500);
led.on();
await sleep(500);
led.off();
await sleep(500);
led.close();
