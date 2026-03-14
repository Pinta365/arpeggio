/**
 * Pack/unpack GPIO v2 kernel structs (gpiochip_info, gpio_v2_line_request, gpio_v2_line_values).
 */

import { GPIO_MAX_NAME_SIZE, SIZEOF_GPIO_V2_LINE_REQUEST, SIZEOF_GPIO_V2_LINE_VALUES, SIZEOF_GPIOCHIP_INFO } from "./constants.ts";

// ─── gpiochip_info (68 bytes) ────────────────────────────────────────────────
//   0: char name[32]
//  32: char label[32]
//  64: __u32 lines
// ─────────────────────────────────────────────────────────────────────────────

const CHIPINFO_LABEL_OFFSET = 32;
const CHIPINFO_LINES_OFFSET = 64;

const decoder = new TextDecoder();

/** Allocate a buffer for GPIO_GET_CHIPINFO_IOCTL. */
export function createChipInfoBuf(): Uint8Array {
    return new Uint8Array(SIZEOF_GPIOCHIP_INFO);
}

/** Read the chip label (e.g. "pinctrl-bcm2711") from a chipinfo buffer. */
export function readChipInfoLabel(buf: Uint8Array): string {
    const slice = buf.subarray(
        CHIPINFO_LABEL_OFFSET,
        CHIPINFO_LABEL_OFFSET + GPIO_MAX_NAME_SIZE,
    );
    const nullIdx = slice.indexOf(0);
    return decoder.decode(nullIdx >= 0 ? slice.subarray(0, nullIdx) : slice);
}

/** Read the chip name from a chipinfo buffer. */
export function readChipInfoName(buf: Uint8Array): string {
    const slice = buf.subarray(0, GPIO_MAX_NAME_SIZE);
    const nullIdx = slice.indexOf(0);
    return decoder.decode(nullIdx >= 0 ? slice.subarray(0, nullIdx) : slice);
}

/** Read the number of GPIO lines from a chipinfo buffer. */
export function readChipInfoLines(buf: Uint8Array): number {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    return dv.getUint32(CHIPINFO_LINES_OFFSET, true);
}

// ─── gpio_v2_line_request (592 bytes) ────────────────────────────────────────
//    0: __u32 offsets[64]           (256 bytes)
//  256: char consumer[32]           (32 bytes)
//  288: gpio_v2_line_config config  (272 bytes)
//       config layout:
//         288 +  0: __aligned_u64 flags        (8 bytes)
//         288 +  8: __u32 num_attrs             (4 bytes)
//         288 + 12: __u32 padding[5]            (20 bytes)
//         288 + 32: config_attribute attrs[10]  (240 bytes)
//  560: __u32 num_lines             (4 bytes)
//  564: __u32 event_buffer_size     (4 bytes)
//  568: __u32 padding[5]            (20 bytes)
//  588: __s32 fd                    (4 bytes)
// ─────────────────────────────────────────────────────────────────────────────

const LINEREQ_OFFSETS_OFFSET = 0;
const LINEREQ_CONSUMER_OFFSET = 256;
const LINEREQ_CONFIG_FLAGS_OFFSET = 288;
const LINEREQ_NUM_LINES_OFFSET = 560;
const LINEREQ_FD_OFFSET = 588;

const encoder = new TextEncoder();

/**
 * Build a gpio_v2_line_request buffer for one line.
 * @param pin - GPIO line offset
 * @param flags - gpio_v2_line_flag bits (e.g. GPIO_V2_LINE_FLAG_OUTPUT)
 * @param consumer - Consumer label string
 */
export function createLineRequestBuf(
    pin: number,
    flags: bigint,
    consumer: string,
): Uint8Array {
    const buf = new Uint8Array(SIZEOF_GPIO_V2_LINE_REQUEST);
    const dv = new DataView(buf.buffer);
    dv.setUint32(LINEREQ_OFFSETS_OFFSET, pin, true);
    const consumerBytes = encoder.encode(consumer);
    const len = Math.min(consumerBytes.length, GPIO_MAX_NAME_SIZE - 1);
    buf.set(consumerBytes.subarray(0, len), LINEREQ_CONSUMER_OFFSET);
    dv.setBigUint64(LINEREQ_CONFIG_FLAGS_OFFSET, flags, true);
    dv.setUint32(LINEREQ_NUM_LINES_OFFSET, 1, true);

    return buf;
}

/** Read the line fd from a gpio_v2_line_request response buffer. */
export function readLineRequestFd(buf: Uint8Array): number {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    return dv.getInt32(LINEREQ_FD_OFFSET, true);
}

// ─── gpio_v2_line_values (16 bytes) ──────────────────────────────────────────
//   0: __aligned_u64 bits  (8 bytes)
//   8: __aligned_u64 mask  (8 bytes)
// ─────────────────────────────────────────────────────────────────────────────

const LINEVALS_BITS_OFFSET = 0;
const LINEVALS_MASK_OFFSET = 8;

/**
 * Build a gpio_v2_line_values buffer for GET/SET_VALUES ioctls.
 * @param mask - Bit mask of lines to affect
 * @param bits - Bit values (1 = high, 0 = low)
 */
export function createLineValuesBuf(
    mask: bigint,
    bits: bigint,
): Uint8Array {
    const buf = new Uint8Array(SIZEOF_GPIO_V2_LINE_VALUES);
    const dv = new DataView(buf.buffer);
    dv.setBigUint64(LINEVALS_BITS_OFFSET, bits, true);
    dv.setBigUint64(LINEVALS_MASK_OFFSET, mask, true);
    return buf;
}

/** Read the line values bits from a gpio_v2_line_values buffer. */
export function readLineValuesBits(buf: Uint8Array): bigint {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    return dv.getBigUint64(LINEVALS_BITS_OFFSET, true);
}
