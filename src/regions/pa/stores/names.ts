/** What the stores you can walk into are called. This is the one place to rename them: the signs outside, the signs inside, the map and the menus all read it.
 *  All of them are made up. Keep it that way: no real store's name, logo or slogan (CONTRIBUTING-PA.md rule 14). */
export type StoreId = 'grocery' | 'natural' | 'general' | 'hardware' | 'drugs' | 'bigbox' | 'tools' | 'cafe';
export const STORE_NAMES: Record<StoreId, { /** On the sign over the door. */ name: string; /** Under it. */ line: string }> = {
  grocery: { name: 'Probablysafe', line: 'Food. Almost certainly.' },
  natural: { name: 'Granola Acres', line: 'Natural foods & strong opinions' },
  general: { name: 'Everything & Bait', line: 'General store. Mostly bait.' },
  hardware: { name: 'Righty Tighty', line: 'Hardware & lumber' },
  drugs: { name: 'Sniffles', line: 'Drugs, cards & one umbrella' },
  bigbox: { name: 'Wall-to-Wall', line: 'So much store' },
  tools: { name: 'Good Enough Tools', line: 'It only has to work once' },
  cafe: { name: 'The Daily Drizzle', line: 'Coffee for the weather we have' },
};
/** The coffee counter inside the grocery store. */
export const KIOSK = 'Bean There';
