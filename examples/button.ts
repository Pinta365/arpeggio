import { Button, sleep } from "../mod.ts";

const btn = new Button(27);

for (let i = 0; i < 5; i++) {
    console.log("pressed:", btn.isPressed);
    await sleep(500);
}
btn.close();
