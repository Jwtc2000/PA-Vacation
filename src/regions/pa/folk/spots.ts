/** Where the locals (cast.ts) spend their day: real public places and doorsteps around downtown Port Angeles, as spots on open ground. tests/pa_folk.test.ts checks every one of them. */
export interface Place {
  /** After "at", or after "in" where `in` is set. */ n: string; /** What people standing here look towards. */ look?: [number, number]; /** Where to stand, one person each. */ at: [number, number][];
  /** Benches: one person each. Whoever finds theirs taken stands in front of it. */ seat?: [number, number][]; /** The way in for those who go inside. */ door?: [number, number]; /** Open ground to cross between the mapped paths and here. */ via?: [number, number][];
}
export const PLACES = {
  pier: { n: 'City Pier', look: [190, -330], at: [[176, -246], [179, -250.5], [172, -249]], seat: [[193.4, -249.6], [195.2, -239.4], [191.2, -231.6]], via: [[130, -232.5], [147, -231], [160, -236]] },
  plaza: { n: 'the plaza by the marine life center', look: [128, -215], at: [[118, -196], [120.5, -196], [116, -194.5]], door: [141.4, -225.1] },
  beach: { n: 'Hollywood Beach', look: [120, -190], at: [[128, -143], [130.5, -143], [126, -141.5]], seat: [[121.1, -144], [112.9, -165.6]] },
  picnic: { n: 'the tables by Hollywood Beach', look: [110, -175], at: [[100, -158], [98, -156.5]], seat: [[104.5, -174.8], [88.8, -166.7]] },
  landing: { n: 'the ferry landing', look: [-60, -300], at: [[-93.2, -242.1], [-91.9, -244.2], [-94.7, -240.1]] },
  trail: { n: 'the waterfront trail', look: [-180, -400], at: [[-190, -343], [-187.5, -343]], seat: [[-187.42, -347.66], [-156.46, -328.49], [-202.9, -357.25]] },
  pebble: { n: 'Pebble Beach Park', look: [-335, -400], at: [[-337, -368], [-334.5, -368], [-336.2, -365.6]] },
  estuary: { n: 'the benches by Pebble Beach Park', look: [-425, -410], at: [[-420, -376], [-417.5, -376]], seat: [[-417, -371], [-409, -375.5]] },
  fountain: { n: 'the fountain at the foot of the big stairs', look: [-217, -66], at: [[-211.5, -54], [-213.2, -51.6], [-216, -52.5]], seat: [[-217.1, -56.4]] },
  stairs: { n: 'the top of the big stairs', look: [-200, -90], at: [[-233, -33]], seat: [[-224.7, -30.2], [-230.7, -33]] },
  cafe: { n: 'the coffee shop on First Street', look: [-272, -130], at: [[-282, -116], [-284.9, -117.3]], seat: [[-279.4, -115.9]] },
  natural: { n: 'the natural food store', look: [-345, -150], at: [[-359.3, -141.6], [-358.2, -139.6]] },
  post: { n: 'the old Federal Building', look: [-325, -165], at: [[-331, -147], [-328.7, -146]], door: [-332.4, -145] },
  corner: { n: 'Front and Laurel', look: [-160, -165], at: [[-146.9, -154], [-145.9, -156.1]] },
  first: { n: 'First and Laurel', look: [-215, -90], at: [[-202.2, -99], [-203.7, -96.7]] },
  books: { n: 'the bookshop on Laurel Street', look: [-220, -65], at: [[-208, -56.8]], door: [-206.6, -55.8] },
  bakery: { n: 'the bakery on Lincoln Street', look: [-50, -14], at: [[-62.3, -23.9]], door: [-63.4, -22.2] },
  diner: { n: 'the diner on Front Street', look: [-35, -115], at: [[-40, -103]], door: [-43.2, -101.9] },
  pub: { n: 'the pub on Front Street', look: [-60, -132], at: [[-65.8, -118.7], [-68.3, -118.7]], door: [-69, -117.4] },
  theater: { n: 'the old theater on First Street', look: [-92, -20], at: [[-101, -5.3], [-98.7, -3.7]], door: [-102.3, -4.2] },
  laurel: { n: 'the bench halfway down First Street', look: [-130, -65], at: [[-135.7, -47]], seat: [[-138.4, -48.3]] },
  veterans: { n: 'Veterans Memorial Park', look: [-150, 198], at: [[-158, 184], [-160, 185.5]], seat: [[-162.8, 188.6], [-156.8, 173.6]] },
  museum: { n: 'the old Carnegie library', look: [-150, 162], at: [[-134, 150], [-132.3, 148.2]], door: [-132.3, 146.8] },
  court: { n: 'the courthouse', look: [-170, 225], at: [[-186, 236.5], [-185, 234.1]], door: [-193, 254] },
  james: { n: 'James Viewpoint', look: [-380, -200], at: [[-410, -95], [-407.5, -95]] },
  haynes: { n: 'Haynes Viewpoint', look: [290, -40], at: [[257, 57.7], [259.5, 58]] },
} satisfies Record<string, Place>;
export type PlaceId = keyof typeof PLACES;
