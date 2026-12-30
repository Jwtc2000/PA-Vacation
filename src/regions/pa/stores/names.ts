/** What the stores you can walk into are called. This is the one place to rename them: the signs outside, the signs inside, the map and the menus all read it.
 *  All of them are made up. Keep it that way: no real store's name, logo or slogan (CONTRIBUTING-PA.md rule 14). */
import { SHOPS } from '../../../pa/brands';
import { FUEL, FUEL_SHOP, fuelId, type FuelId } from './fuel';
export type StoreId = 'grocery' | 'grocery2' | 'natural' | 'general' | 'hardware' | 'drugs' | 'bigbox' | 'tools' | 'cafe' | 'diner' | 'theater' | 'library' | 'sealife' | 'nightbar' | 'tavern' | 'taproom' | 'temple' | 'corner' | 'rental' | 'donuts' | FuelId;
export const STORE_NAMES: Record<StoreId, { /** On the sign over the door. */ name: string; /** Under it. */ line: string }> = {
  grocery: { name: 'Probablysafe', line: 'Food. Almost certainly.' },
  grocery2: { name: 'Probablysafer', line: 'The other one. More parking.' },
  natural: { name: 'Granola Acres', line: 'Natural foods & strong opinions' },
  general: { name: 'Everything & Bait', line: 'General store. Mostly bait.' },
  hardware: { name: 'Righty Tighty', line: 'Hardware & lumber' },
  drugs: { name: 'Sniffles', line: 'Drugs, cards & one umbrella' },
  bigbox: { name: 'Wall-to-Wall', line: 'So much store' },
  tools: { name: 'Good Enough Tools', line: 'It only has to work once' },
  cafe: { name: 'The Daily Drizzle', line: 'Coffee for the weather we have' },
  diner: { name: SHOPS['Rain Barrel Diner'].n, line: 'Breakfast until the fog lifts' },
  theater: { name: 'Geoduck Theater', line: 'One screen. Three short films. Popcorn.' },
  library: { name: 'Public Library', line: 'Quiet, mostly' },
  nightbar: { name: 'Bar Ate', line: 'One less than you expected' },
  tavern: { name: 'The Missed Ferry', line: 'Tavern. Next sailing: another round.' },
  taproom: { name: 'The Barking Seal', line: 'Twenty-three taps & a small stage' },
  // the lost corner at Front and Laurel (corner.ts)
  corner: { name: 'Corner Table Restaurant', line: 'Family dining in front, low light in back' },
  rental: { name: 'Shoestring Truck Rental', line: 'Trucks, storage & whatever is under the tarp' },
  donuts: { name: 'Crack o’ Dawn Doughnuts', line: 'Open until the last one' },
  temple: { name: 'Masonic Temple', line: 'Ballroom for rent. Bring your own band.' },
  sealife: { name: 'Marine Life Center', line: 'Touch gently. They were here first.' },
};
FUEL.forEach((_, i) => { STORE_NAMES[fuelId(i)] = FUEL_SHOP; });
/** The coffee counter inside the grocery stores. */
export const KIOSK = 'Bean There';
/** The counters inside the grocery stores that have a till of their own. */
export const COUNTERS = { kiosk: KIOSK, deli: 'The Deli Counter', bakery: 'Rise & Whine Bakery', floral: 'Sorry Flowers', rx: 'Pharmacy, Probably', cellar: 'The Grown-Up Aisle', lounge: 'The Low Light Lounge' } as const;
