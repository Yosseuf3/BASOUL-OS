export const safetyDefaults = Object.freeze({ network: false, externalWrites: false, shellControl: false, modelDownloads: false, liveProviders: false });
export function assertSafeEnvironment(env: NodeJS.ProcessEnv) { if (env.R2_ALLOW_EXTERNAL_WRITES === "true") throw new Error("Autonomous external writes are prohibited"); }
