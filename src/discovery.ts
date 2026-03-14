import { GPIO_GET_CHIPINFO_IOCTL, KNOWN_CHIP_LABELS, O_RDWR } from "./constants.ts";
import { sysClose, sysIoctl, sysOpen } from "./ffi.ts";
import { createChipInfoBuf, readChipInfoLabel, readChipInfoLines, readChipInfoName } from "./structs.ts";

/** GPIO chip device info; fd is open and must be closed by the caller. */
export interface ChipInfo {
    /** Device path (e.g. "/dev/gpiochip0"). */
    path: string;
    /** Kernel chip name. */
    name: string;
    /** Chip label (e.g. "pinctrl-bcm2711"). */
    label: string;
    /** Number of GPIO lines. */
    lines: number;
    /** Open file descriptor for ioctls; caller must close. */
    fd: number;
}

/**
 * Scan /dev/gpiochip* and return the chip whose label best matches a known
 * Raspberry Pi GPIO controller. Priority: Pi 5 > Pi 4 > Pi 3/Zero.
 *
 * Returns the chip info with an **open** fd -- caller must close it.
 */
export function discoverChip(): ChipInfo {
    const entries: string[] = [];
    for (const entry of Deno.readDirSync("/dev")) {
        if (entry.name.startsWith("gpiochip")) {
            entries.push(`/dev/${entry.name}`);
        }
    }
    entries.sort();

    let bestMatch: ChipInfo | null = null;
    let bestPriority: number = KNOWN_CHIP_LABELS.length;

    for (const path of entries) {
        let fd: number;
        try {
            fd = sysOpen(path, O_RDWR);
        } catch {
            continue;
        }

        try {
            const infoBuf = createChipInfoBuf();
            sysIoctl(fd, GPIO_GET_CHIPINFO_IOCTL, infoBuf);

            const label = readChipInfoLabel(infoBuf);
            const priority = KNOWN_CHIP_LABELS.indexOf(
                label as (typeof KNOWN_CHIP_LABELS)[number],
            );

            if (priority >= 0 && priority < bestPriority) {
                if (bestMatch) sysClose(bestMatch.fd);
                bestMatch = {
                    path,
                    name: readChipInfoName(infoBuf),
                    label,
                    lines: readChipInfoLines(infoBuf),
                    fd,
                };
                bestPriority = priority;
                if (priority === 0) break;
            } else {
                sysClose(fd);
            }
        } catch {
            sysClose(fd);
        }
    }

    if (!bestMatch) {
        throw new Error(
            `No compatible GPIO chip found. Expected one of: ${KNOWN_CHIP_LABELS.join(", ")}. ` +
                `Scanned: ${entries.join(", ")}`,
        );
    }

    return bestMatch;
}
