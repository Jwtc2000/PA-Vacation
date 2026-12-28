/** The shop at every fuel station in town: the same small store thirteen times, cut to the room each building has. All of it is made up; nothing is taken from the real shops.
 *  Which building belongs to which pumps comes from the map: the nearest building with a fuel sign (or, at two stations, a grocery sign) to each canopy with pumps under it.
 *  Each line: the building's number, the wall with the door (two of its corners as in the map data), how far along it the door is, and the room behind it. */
export const FUEL: { b: number; wall: [number, number, number, number]; at: number; left: number; right: number; deep: number }[] = [
  { b: 19, wall: [-462.35, 730.1, -469.55, 741.93], at: 4.15, left: 3.95, right: 6.95, deep: 8.75 }, // Almost Empty Gas, by canopy 18
  { b: 505, wall: [-191.85, 179.26, -182.89, 165.05], at: 8.4, left: 6.95, right: 6.95, deep: 8.5 }, // Probablysafe Fuel, by canopy 20
  { b: 500, wall: [-29.54, 43.08, -44.92, 33.17], at: 12.81, left: 6.95, right: 2.7, deep: 8.75 }, // Two Stripes Gas, by canopy 352
  { b: 339, wall: [-573.8, -358.14, -585.49, -339.86], at: 10.85, left: 6.95, right: 6.95, deep: 8.75 }, // 77, by canopy 414
  { b: 733, wall: [927.52, 604.11, 933.16, 594.99], at: 5.36, left: 4.95, right: 4.95, deep: 8.75 }, // 77, by canopy 700
  { b: 1130, wall: [1172.75, 608.33, 1195.83, 606.03], at: 11.6, left: 6.95, right: 6.95, deep: 8.75 }, // Clam Fuel, by canopy 810
  { b: 1102, wall: [508.43, 316.14, 503.25, 324.52], at: 4.93, left: 4.45, right: 4.45, deep: 8.75 }, // Quick Mart, by canopy 838
  { b: 1304, wall: [3293.3, 1485.53, 3293.52, 1472.93], at: 6.3, left: 5.95, right: 5.95, deep: 7.25 }, // Almost Empty Gas, by canopy 1303
  { b: 1316, wall: [-347.01, 397.23, -355.25, 392.26], at: 4.81, left: 4.45, right: 4.45, deep: 8.75 }, // Saurus Gas, by canopy 1315
  { b: 1331, wall: [-869.92, -413.75, -873.83, -408.01], at: 3.47, left: 3.2, right: 2.95, deep: 6.75 }, // Card Fuel, by canopy 1332
  { b: 118, wall: [-2940.2, 1294.03, -2958.74, 1293.52], at: 9.28, left: 6.95, right: 6.95, deep: 8.75 }, // Harbor Market, by canopy 1358
  { b: 1333, wall: [-687.15, -339.15, -707.33, -341.34], at: 10.15, left: 6.95, right: 6.95, deep: 8.5 }, // Two Stripes Gas, by canopy 4408
  { b: 9000405, wall: [4291.37, 1544.13, 4291.49, 1554.88], at: 5.38, left: 4.45, right: 4.45, deep: 8.75 }, // 77 on the highway east of town, by canopy 9000402
];
/** Pumps with no building of their own, only a booth under the roof: these belong to the second grocery store, which is the shop to them. */
export const NO_SHOP = [9000198];
/** What the shop inside is called at all of them: the pumps outside keep their own signs. */
export const FUEL_SHOP = { name: 'Fill & Spill', line: 'Snacks, coffee & one squeegee' };
export type FuelId = `fuel${number}`;
export const fuelId = (i: number): FuelId => `fuel${i}`;
export const isFuel = (id: string): id is FuelId => id.startsWith('fuel');
/** The people at the tills, one for each shop in the order above. */
export const FUEL_CLERKS = ['Nadia Okafor', 'Hank Lindqvist', 'Tobias Reyes', 'Lupe Marin', 'Gordy Pell', 'Petra Novak', 'Silas Boone', 'Mavis Tran', 'Ravi Anand', 'Dottie Kowalski', 'Emmett Shaw', 'Joon Park', 'Wilma Trask'];
