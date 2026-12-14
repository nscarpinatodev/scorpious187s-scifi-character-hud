/*
 * A stand-in for the Outgunned system's roll code (systems/outgunned/module/apps/checks.mjs),
 * for the harness: it keeps what it was asked to roll, and rolls nothing.
 */
export const OutgunnedChecks = {
	async startCheck(options) {
		(globalThis.__ogChecks ??= []).push(options);
	},
};
