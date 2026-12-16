// Bangladesh has a fixed UTC+6 offset with no daylight saving.
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

/** A Date whose UTC fields read as Dhaka wall-clock time. */
export const toDhaka = (date = new Date()) => new Date(date.getTime() + DHAKA_OFFSET_MS);
export const fromDhaka = (date: Date) => new Date(date.getTime() - DHAKA_OFFSET_MS);
export const dayKey = (date: Date) => date.toISOString().slice(0, 10);
export const todayInDhaka = () => dayKey(toDhaka());
