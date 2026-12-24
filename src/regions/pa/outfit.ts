import { manifest, type Look } from '../../npc/chars';

/** A look with its outfit picked by name, for people with a part in a story. */
export const wear = (l: Omit<Look, 'outfit'>, outfit: string): Look => ({ ...l, outfit: Math.max(0, manifest?.shapes[l.shape]?.findIndex(o => o.name === outfit) ?? 0) });
