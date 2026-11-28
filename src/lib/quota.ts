// Shared by the server (rate-limit.ts) and the counter in the browser,
// which can't import rate-limit.ts because it is server-only
export const IP_DAILY_LIMIT = 5;

// What's left for one person today. `global`: the day's ceiling for everyone was reached
export type Quota = { left: number; global: boolean };
