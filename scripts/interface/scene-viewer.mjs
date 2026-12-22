import { MOD, S } from '../constants.mjs';

/** Scorpious187's Compendium Scene Viewer: a window with a whole scene in it, without going there. */
const VIEWER = 'scorpious187s-compendium-scene-viewer';

/** What the viewer offers, for a GM while it is active, or null. It opens for no one else. */
export function sceneViewer() {
	const mod = game.user?.isGM ? game.modules?.get(VIEWER) : null;
	return mod?.active && typeof mod.api?.openPreview === 'function' ? mod.api : null;
}

/**
 * Add the preview to what a click in the Scenes tab can do, for those it opens for. The settings
 * are registered before Foundry says who the user is, so this waits for setup.
 */
export function offerPreviewOnClick() {
	if (!sceneViewer()) return;
	const config = game.settings.settings.get(`${MOD}.${S.sceneClick}`);
	if (config) config.choices = { ...config.choices, preview: 'SFH.Settings.SceneClickPreview' };
}
