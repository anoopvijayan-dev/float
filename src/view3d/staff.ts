// Staff at their desks in the garage (R47): each hire gets a small desk with a laptop and a chair
// beside the station they work, and sits at it, with a name card on the desk. The first person at a
// station sits just past the end of the station's desk, against its wall; each one after them a
// desk further out into the room. Built from procedural boxes and
// a canvas texture, as the garage is; `seatFor` is plain arithmetic so tests can check it without
// WebGL.

import { BoxGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, SphereGeometry, type Material, type Object3D } from 'three';
import { placement, type StationId } from './stations.ts';

export interface StaffSeat {
  readonly id: string;
  readonly name: string;
  readonly station: StationId;
}

export interface SeatPose {
  readonly x: number;
  readonly z: number;
  /** The way the person faces: towards the wall their station is on. */
  readonly yaw: number;
}

/** How far along the wall from the station's screen the staff desks stand: past the station desk's end. */
export const ALONG = 1.1;
/** How far out from the wall the first staff desk stands, and how much further each next one. */
export const OUT = 0.45;
export const OUT_STEP = 0.65;

/**
 * Where the `index`-th person at `station` sits: along the wall from the station's screen, past the
 * end of its desk, and out into the room, a desk further for each one before them.
 */
export function seatFor(station: StationId, index: number): SeatPose {
  const p = placement(station);
  const dx = p.stand.x - p.target.x;
  const dz = p.stand.z - p.target.z;
  const length = Math.hypot(dx, dz);
  const ox = dx / length;
  const oz = dz / length;
  // Along the wall: the out direction turned a quarter.
  const ax = -oz;
  const az = ox;
  const out = OUT + OUT_STEP * index;
  return { x: p.target.x + ox * out + ax * ALONG, z: p.target.z + oz * out + az * ALONG, yaw: Math.atan2(ox, oz) };
}

const mat = (color: number) => new MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05 });

function box(w: number, h: number, d: number, material: Material, x: number, y: number, z: number, parent: Object3D): Mesh {
  const mesh = new Mesh(new BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function nameCard(doc: Document, name: string): CanvasTexture | null {
  const canvas = doc.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const g = canvas.getContext('2d');
  if (g === null) return null;
  g.fillStyle = '#f4efe6';
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#1b2430';
  g.font = 'bold 28px -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(name, 128, 34, 240);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Shirt colours, picked by the person's place in the hiring order. */
const SHIRTS = [0x3f7cac, 0xb5523b, 0x5b8c5a, 0x8a6bb0, 0xc9a227] as const;

/** One person's desk, chair and figure, facing +z in its own frame (the room), with the wall behind. */
function buildDesk(doc: Document, seat: StaffSeat, n: number): Group {
  const group = new Group();
  group.name = `staff:${seat.id}`;
  group.userData.staff = seat.id;
  const wood = mat(0x8b6a48);
  // The desk, between the person and the wall, with a laptop on it.
  box(0.5, 0.04, 0.4, wood, 0, 0.72, -0.25, group);
  for (const [x, z] of [
    [-0.22, -0.08],
    [0.22, -0.08],
    [-0.22, -0.42],
    [0.22, -0.42],
  ] as const) {
    box(0.03, 0.7, 0.03, wood, x, 0.35, z, group);
  }
  const laptop = mat(0x2a2f36);
  box(0.3, 0.015, 0.2, laptop, 0, 0.75, -0.22, group);
  const screen = box(0.3, 0.2, 0.012, laptop, 0, 0.85, -0.33, group);
  screen.rotation.x = -0.25;
  const texture = nameCard(doc, seat.name);
  const card = new Mesh(new BoxGeometry(0.22, 0.055, 0.01), texture === null ? mat(0xf4efe6) : new MeshStandardMaterial({ map: texture, roughness: 0.9 }));
  card.position.set(0, 0.77, -0.07);
  group.add(card);
  // The chair, on the room side.
  const chair = mat(0x30343b);
  box(0.4, 0.05, 0.4, chair, 0, 0.45, 0.15, group);
  box(0.4, 0.45, 0.05, chair, 0, 0.7, 0.35, group);
  // The person, seated, facing the desk.
  const shirt = mat(SHIRTS[n % SHIRTS.length]);
  const body = new Mesh(new CylinderGeometry(0.16, 0.18, 0.55, 12), shirt);
  body.position.set(0, 0.75, 0.15);
  group.add(body);
  const head = new Mesh(new SphereGeometry(0.11, 16, 12), mat(0xd9a77c));
  head.position.set(0, 1.15, 0.13);
  group.add(head);
  return group;
}

/** Where a seat's desk stands: given the seat, how many at its station come before it, and how many hires before it. */
export type SeatPlacer = (seat: StaffSeat, atStation: number, hired: number) => SeatPose;

/** In the garage, beside the station they work. */
export const GARAGE_SEATS: SeatPlacer = (seat, atStation) => seatFor(seat.station, atStation);

/** The staff desks in a scene, kept in step with the staff hired. */
export class StaffDesks {
  private readonly root = new Group();
  private readonly doc: Document;
  private readonly placer: SeatPlacer;
  private drawn = '';

  constructor(doc: Document, parent: Object3D, placer: SeatPlacer = GARAGE_SEATS) {
    this.doc = doc;
    this.placer = placer;
    this.root.name = 'staff';
    parent.add(this.root);
  }

  /** Puts a desk in for each seat, in hiring order; true when anything changed. */
  sync(seats: readonly StaffSeat[]): boolean {
    const key = seats.map((s) => `${s.id}@${s.station}`).join('|');
    if (key === this.drawn) return false;
    this.drawn = key;
    for (const child of [...this.root.children]) this.root.remove(child);
    const atStation = new Map<StationId, number>();
    seats.forEach((seat, n) => {
      const index = atStation.get(seat.station) ?? 0;
      atStation.set(seat.station, index + 1);
      const pose = this.placer(seat, index, n);
      const desk = buildDesk(this.doc, seat, n);
      desk.position.set(pose.x, 0, pose.z);
      desk.rotation.y = pose.yaw;
      this.root.add(desk);
    });
    return true;
  }

  /** Every desk, for picking a member of staff by clicking them. */
  get object(): Object3D {
    return this.root;
  }

  /** The seats drawn now, by id, in hiring order. */
  get ids(): string[] {
    return this.root.children.map((c) => c.userData.staff as string);
  }
}
