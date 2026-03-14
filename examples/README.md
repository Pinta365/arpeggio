# Package examples

Run these examples with `--allow-all` or `-A` (hardware PWM needs it for sysfs):

In real applications, use the minimum permissions you need (e.g. `--allow-ffi --allow-read=/dev` for GPIO-only; add `--allow-write=/sys` if you use
hardware PWM).

For hardware PWM examples, enable PWM first: add `dtoverlay=pwm` to `/boot/firmware/config.txt` and reboot.
