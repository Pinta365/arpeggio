/**
 * Linux GPIO character device constants (ioctl codes, line flags, struct sizes).
 * Matches kernel uapi for gpio.h / gpio-v2.
 */

// Linux ioctl direction bits
const _IOC_NRSHIFT = 0;
const _IOC_TYPESHIFT = 8;
const _IOC_SIZESHIFT = 16;
const _IOC_DIRSHIFT = 30;
const _IOC_WRITE = 1;
const _IOC_READ = 2;

/** ioctl request codes (verified on aarch64 RPi kernel 6.12). */
export const GPIO_GET_CHIPINFO_IOCTL = 0x8044B401;
export const GPIO_V2_GET_LINE_IOCTL = 0xC250B407;
export const GPIO_V2_LINE_GET_VALUES_IOCTL = 0xC010B40E;
export const GPIO_V2_LINE_SET_VALUES_IOCTL = 0xC010B40F;

/** open(2) flags. */
export const O_RDWR = 2;
export const O_CLOEXEC = 0x80000;

/** gpio_v2_line_flag bit positions. */
export const GPIO_V2_LINE_FLAG_USED = 1n << 0n;
export const GPIO_V2_LINE_FLAG_ACTIVE_LOW = 1n << 1n;
export const GPIO_V2_LINE_FLAG_INPUT = 1n << 2n;
export const GPIO_V2_LINE_FLAG_OUTPUT = 1n << 3n;
export const GPIO_V2_LINE_FLAG_EDGE_RISING = 1n << 4n;
export const GPIO_V2_LINE_FLAG_EDGE_FALLING = 1n << 5n;
export const GPIO_V2_LINE_FLAG_OPEN_DRAIN = 1n << 6n;
export const GPIO_V2_LINE_FLAG_OPEN_SOURCE = 1n << 7n;
export const GPIO_V2_LINE_FLAG_BIAS_PULL_UP = 1n << 8n;
export const GPIO_V2_LINE_FLAG_BIAS_PULL_DOWN = 1n << 9n;
export const GPIO_V2_LINE_FLAG_BIAS_DISABLED = 1n << 10n;

/** Max length of chip name / label / consumer strings. */
export const GPIO_MAX_NAME_SIZE = 32;
export const GPIO_V2_LINES_MAX = 64;
export const GPIO_V2_LINE_NUM_ATTRS_MAX = 10;

/** Struct sizes in bytes (verified via sizeof on aarch64). */
export const SIZEOF_GPIOCHIP_INFO = 68;
export const SIZEOF_GPIO_V2_LINE_VALUES = 16;
export const SIZEOF_GPIO_V2_LINE_CONFIG = 272;
export const SIZEOF_GPIO_V2_LINE_REQUEST = 592;

/** Known GPIO chip labels for Raspberry Pi discovery (priority order: Pi 5 > Pi 4 > Pi 3). */
export const KNOWN_CHIP_LABELS = [
    "rp1-gpio", // Pi 5
    "pinctrl-bcm2711", // Pi 4
    "pinctrl-bcm2835", // Pi 3 / Pi Zero 2 / Pi 4 (some DT configs)
] as const;
