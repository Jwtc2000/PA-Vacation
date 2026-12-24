/** Port Angeles' working waterfront: what harbour.ts adds to its boats and docks. Everything here hangs in the harbour's group, whose zero is the water. */
import * as THREE from 'three';
import { Logs } from './logs';
import { mill } from './mill';
import { station } from './station';
import { DECKS } from './yard';
import { yardworks, type Solid } from './yardworks';

export class Works {
  readonly g = new THREE.Group(); readonly solids: Solid[]; private logs: Logs;
  constructor(ground: (x: number, z: number) => number, sea: number) {
    this.logs = new Logs(DECKS, ground); this.logs.g.position.y = -sea; const y = yardworks(ground, sea); const s = station(ground, sea), p = mill(ground, sea); this.g.add(this.logs.g, y.m, ...s.m, ...p.m); this.solids = [...this.logs.solids(), ...y.solids, ...s.solids, ...p.solids];
  }
  /** A few times a second: which of it is drawn in full. */
  sort(x: number, z: number) { this.logs.sort(x, z); }
}
