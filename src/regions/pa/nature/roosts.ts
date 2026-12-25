/** Where the wild birds of birds.ts live. Plain numbers, because the server reads them too: a bird's first photo pays only near one of its places (server/book.js). */
import { GLADES as D } from './ground';

/** A place: x, z, and 1 where the water is deep all round, such as beside a pier. */
export type Site = [number, number, 1?];
export const ROOSTS = {
  harlequin: [[240, -2643], [-1797, -2367]],
  bufflehead: [[-525, -489], [-888, -2526]],
  scoter: [[1932, 141], [150, -162]],
  guillemot: [[214, -262, 1], [-997, -2478]],
  cormorant: [[-318, -418], [226, -250, 1]],
  oyster: [[240, -2643], [-1797, -2367]],
  dunlin: [[166, -146], [-2830, -1881]],
  goose: [[-3299, 330], [-500, -455]],
  kingfisher: [[-525, -489], [1932, 141]],
  jay: [D.jay, [-3640, 262]],
  thrush: [D.thrush, D.deep],
  owl: [D.owl, [-3650, 262]],
  camp: [D.camp, D.rim],
  grouse: [D.hill, D.high],
  raven: [D.raven, D.top],
} satisfies Record<string, Site[]> as Record<string, Site[]>;
