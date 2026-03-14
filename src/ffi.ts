/**
 * Low-level FFI bindings to libc (open, close, ioctl) for GPIO and device access.
 * Set ARPEGGIO_LIBC to override libc path if the default fails (e.g. Alpine/musl).
 */

/** @internal */
function getDefaultLibcPath(): string {
    if (Deno.build.os !== "linux") {
        throw new Error(
            `Unsupported os: ${Deno.build.os}. Set ARPEGGIO_LIBC to your libc path if supported.`,
        );
    }
    const arch = Deno.build.arch as string;
    const triplet: string = arch === "aarch64"
        ? "aarch64-linux-gnu"
        : arch === "arm"
        ? "arm-linux-gnueabihf"
        : arch === "x86_64"
        ? "x86_64-linux-gnu"
        : `${arch}-linux-gnu`;
    return `/lib/${triplet}/libc.so.6`;
}

/** @internal */
function loadLibc(): Deno.DynamicLibrary<typeof libcSymbols> {
    const defaultPath = getDefaultLibcPath();
    try {
        return Deno.dlopen(defaultPath, libcSymbols);
    } catch {
        const override = Deno.env.get("ARPEGGIO_LIBC");
        if (override) return Deno.dlopen(override, libcSymbols);
        throw new Error(
            `Could not open libc at ${defaultPath}. Set ARPEGGIO_LIBC to your libc path (e.g. Alpine/musl: /lib/ld-musl-*.so.1).`,
        );
    }
}

const libcSymbols = {
    open: {
        parameters: ["buffer", "i32"],
        result: "i32",
    },
    close: {
        parameters: ["i32"],
        result: "i32",
    },
    ioctl: {
        parameters: ["i32", "u32", "buffer"],
        result: "i32",
    },
} as const;

const libc = loadLibc();
const encoder = new TextEncoder();

/**
 * Open a file by path with the given flags (e.g. O_RDWR). Returns a file descriptor.
 * @param path - Device or file path (e.g. "/dev/gpiochip0")
 * @param flags - open(2) flags (e.g. O_RDWR | O_CLOEXEC)
 * @returns File descriptor (≥ 0), or throws on error
 */
export function sysOpen(path: string, flags: number): number {
    const pathBuf = encoder.encode(path + "\0");
    const fd = libc.symbols.open(pathBuf, flags);
    if (fd < 0) {
        throw new Error(`open("${path}") failed with fd=${fd}`);
    }
    return fd;
}

/**
 * Close a file descriptor.
 * @param fd - File descriptor from sysOpen
 */
export function sysClose(fd: number): void {
    const ret = libc.symbols.close(fd);
    if (ret < 0) {
        throw new Error(`close(${fd}) failed with ret=${ret}`);
    }
}

/**
 * Perform an ioctl on a file descriptor. Buffer is read and/or written per the request.
 * @param fd - File descriptor
 * @param request - ioctl request code (e.g. GPIO_V2_GET_LINE_IOCTL)
 * @param buf - Buffer for request/response data
 */
export function sysIoctl(fd: number, request: number, buf: Uint8Array): void {
    const ret = libc.symbols.ioctl(
        fd,
        request,
        buf as Uint8Array<ArrayBuffer>,
    );
    if (ret < 0) {
        throw new Error(
            `ioctl(fd=${fd}, req=0x${request.toString(16)}) failed with ret=${ret}`,
        );
    }
}

/** Close the loaded libc handle (e.g. for cleanup). */
export function closeLibc(): void {
    libc.close();
}
