import { LED, sleep } from "../mod.ts";

const led = new LED(17);

led.on();
await sleep(500);
led.off();
led.close();
