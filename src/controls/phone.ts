/** What a phone starts with, until its player saves settings of their own: the low graphics preset (the same numbers as Settings, Graphics, Low), and no more than 60 frames a second on faster screens. */
import type { Settings } from '../core/state';
import { xboxSettings } from './console';
export const isPhone = () => { try { return matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600; } catch { return false; /* no screen: tests */ } };
export const phoneSettings = (): Partial<Settings> => isPhone() ? { quality: 'low', view: 560, fpsCap: 60 } : xboxSettings();
