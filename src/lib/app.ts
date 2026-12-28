/**
 * Whether this is the build inside the phone app. Around an import(), write out the comparison instead:
 * only then does each build leave out what the other one needs.
 */
export const inApp = import.meta.env.MODE === 'app';
