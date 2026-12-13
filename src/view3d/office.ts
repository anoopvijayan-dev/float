// The office (R56): the second 3D space, offered at the growth milestone and moved into from the
// garage. It is a larger room built the same way as the garage, from procedural boxes and canvas
// textures: the five stations' desks round the walls, in the same order and with the same number
// keys, the staff board on the right-hand wall, and in the middle a floor of desks, one for each
// member of staff in hiring order. Each person sits facing the back wall; walking up to one (their
// head in reach and near the centre of the view) lets the player press E, click or tap to see their
// queue, rules and recent decisions, and picking them from the staff desks panel moves the player
// beside them (R7). The numbers here are plain arithmetic, so tests check them without WebGL.

import { AmbientLight, Color, Group, HemisphereLight, Mesh, MeshStandardMaterial, PlaneGeometry, PointLight, Scene, type Object3D } from 'three';
import { STATIONS } from '../ui/stations.ts';
import type { Bounds, FloorBox, Pose } from './camera.ts';
import { box, canvasTexture, desk, FONT, mat, type Garage } from './garage.ts';
import type { SeatPose } from './staff.ts';
import { facing, place, PLAYER_RADIUS, type Placement, type Point, type StationId, type Target } from './stations.ts';

/** The office's inside walls, in metres; the floor is y = 0. */
export const OFFICE_ROOM = Object.freeze({ minX: -6, maxX: 6, minZ: -6, maxZ: 6, height: 3 });

// Two desks on the back wall, one on each side wall, and the ledger's on the front wall, to the
// right of the door the player comes in by. Each screen sits at the wall side of its desk.
export const OFFICE_PLACEMENTS: readonly Placement[] = Object.freeze([
  place('authorisation', { minX: -3.0, maxX: -1.4, minZ: -5.9, maxZ: -5.1 }, { x: -2.2, z: -5.6 }, { x: -2.2, z: -4.2 }),
  place('disputes', { minX: 1.4, maxX: 3.0, minZ: -5.9, maxZ: -5.1 }, { x: 2.2, z: -5.6 }, { x: 2.2, z: -4.2 }),
  place('settlement', { minX: 5.1, maxX: 5.9, minZ: -2.2, maxZ: -0.6 }, { x: 5.6, z: -1.4 }, { x: 4.4, z: -1.4 }),
  place('applications', { minX: -5.9, maxX: -5.1, minZ: -2.2, maxZ: -0.6 }, { x: -5.6, z: -1.4 }, { x: -4.4, z: -1.4 }),
  place('ledger', { minX: 2.6, maxX: 4.2, minZ: 5.1, maxZ: 5.9 }, { x: 3.4, z: 5.6 }, { x: 3.4, z: 4.2 }),
]);

/** The staff desks' columns, centre first, and rows, nearest the door first. */
export const DESK_COLUMNS = Object.freeze([0, -1.6, 1.6, -3.2, 3.2]);
export const DESK_ROWS = Object.freeze([2.5, 0.8, -0.9, -2.6]);
/** Desks on the office floor; a hire beyond them shares the desk of the hire this many before them. */
export const OFFICE_DESKS = DESK_COLUMNS.length * DESK_ROWS.length;
/** How far beside a person the player stands to talk to them, and how far behind their chair-side edge. */
export const BESIDE = 0.75;
export const BEHIND = 0.3;
/** The seated head's height and how far it sits from the desk's centre towards the chair. */
export const HEAD_Y = 1.15;
export const HEAD_Z = 0.13;

/** Where the `index`-th person hired sits in the office: facing the back wall (yaw 0). */
export function officeSeat(index: number): SeatPose {
  const i = index % OFFICE_DESKS;
  return { x: DESK_COLUMNS[i % DESK_COLUMNS.length], z: DESK_ROWS[Math.floor(i / DESK_COLUMNS.length)], yaw: 0 };
}

/** The floor a staff desk, its chair and its person take up, which the player cannot walk into. */
export function deskFootprint(seat: SeatPose): FloorBox {
  return { minX: seat.x - 0.3, maxX: seat.x + 0.3, minZ: seat.z - 0.45, maxZ: seat.z + 0.4 };
}

/** The person at a seat, for “in view”: their head. */
export function headOf(seat: SeatPose): Point {
  return { x: seat.x, y: HEAD_Y, z: seat.z + HEAD_Z };
}

/** Where the player stands to talk to the person at a seat: beside their chair, looking at them. */
export function standBeside(seat: SeatPose): Pose {
  return facing(seat.x + BESIDE, seat.z + BEHIND, headOf(seat));
}

/** Each member of staff, in hiring order, as something the player can look at in the office. */
export function staffTargets(ids: readonly string[]): Target<string>[] {
  return ids.map((id, n) => ({ id, target: headOf(officeSeat(n)) }));
}

/** The office for walking: its walls, the stations' desks and a staff desk for each of `staff` hires. */
export function officeBounds(staff: number): Bounds {
  const desks = Array.from({ length: Math.min(staff, OFFICE_DESKS) }, (_, n) => deskFootprint(officeSeat(n)));
  return { room: OFFICE_ROOM, obstacles: [...OFFICE_PLACEMENTS.map((p) => p.desk), ...desks], radius: PLAYER_RADIUS };
}

/** Where the player comes in: by the door at the front, looking across the staff desks to the back wall. */
export const OFFICE_SPAWN: Pose = Object.freeze(facing(-1.6, 5.3, { x: 0, y: 1.1, z: -1 }));

/** Where the staff board hangs in the office: on the right-hand wall, towards the door. */
export const OFFICE_BOARD_SPOT = Object.freeze({ x: OFFICE_ROOM.maxX, y: 1.85, z: 2.4, width: 1.5, height: 0.94 });

export function officePlacement(id: StationId): Placement {
  const found = OFFICE_PLACEMENTS.find((p) => p.id === id);
  if (found === undefined) throw new RangeError(`no station ${JSON.stringify(id)} in the office`);
  return found;
}

/** The back wall's windows: a city at dusk, painted once. */
function windowsTexture(doc: Document) {
  return canvasTexture(doc, 512, 160, (g) => {
    g.fillStyle = '#26364a';
    g.fillRect(0, 0, 512, 160);
    g.fillStyle = '#41566f';
    for (let x = 0; x < 512; x += 37) g.fillRect(x, 60 + ((x * 7) % 50), 28, 160);
    g.fillStyle = '#f2d48a';
    for (let x = 6; x < 512; x += 37) for (let y = 80 + ((x * 7) % 50); y < 160; y += 18) if ((x + y) % 3 !== 0) g.fillRect(x, y, 5, 6);
    g.fillStyle = '#2b2f33';
    for (let x = 0; x <= 512; x += 128) g.fillRect(x - 3, 0, 6, 160);
  });
}

/** The sign by the door. */
function signTexture(doc: Document) {
  return canvasTexture(doc, 512, 128, (g) => {
    g.fillStyle = '#1b2430';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#ffcf6e';
    g.font = `bold 44px ${FONT}`;
    g.fillText('The office', 28, 62);
    g.fillStyle = '#e8eef5';
    g.font = `26px ${FONT}`;
    g.fillText('Walk up to anyone to see their work', 28, 104);
  });
}

function plant(parent: Object3D, x: number, z: number): void {
  box(0.36, 0.4, 0.36, mat(0x7a5a3c), x, 0.2, z, parent);
  box(0.5, 0.7, 0.5, mat(0x3f7a46, 0.9), x, 0.75, z, parent);
}

export function buildOffice(doc: Document): Garage {
  const scene = new Scene();
  scene.background = new Color(0x0b0d10);
  const r = OFFICE_ROOM;
  const w = r.maxX - r.minX;
  const d = r.maxZ - r.minZ;
  const h = r.height;

  const floor = new Mesh(new PlaneGeometry(w, d), mat(0x3a4250, 0.95));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const ceiling = new Mesh(new PlaneGeometry(w, d), mat(0xd9dcdf, 1));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = h;
  scene.add(ceiling);

  const wall = mat(0xc9c4bb);
  box(w, h, 0.1, wall, 0, h / 2, r.minZ - 0.05, scene);
  box(w, h, 0.1, wall, 0, h / 2, r.maxZ + 0.05, scene);
  box(0.1, h, d, wall, r.maxX + 0.05, h / 2, 0, scene);
  box(0.1, h, d, wall, r.minX - 0.05, h / 2, 0, scene);
  // Windows along the back wall, above the station desks.
  const view = windowsTexture(doc);
  const windows = new Mesh(new PlaneGeometry(w - 1, 1.0), new MeshStandardMaterial(view === null ? { color: 0x26364a } : { map: view, emissive: new Color(0xffffff), emissiveMap: view, emissiveIntensity: 0.35 }));
  windows.position.set(0, 2.2, r.minZ + 0.01);
  scene.add(windows);
  // The door the player comes in by, and the sign beside it.
  box(1.0, 2.1, 0.06, mat(0x6b5236, 0.7), -1.6, 1.05, r.maxZ - 0.03, scene);
  const sign = signTexture(doc);
  const plate = new Mesh(new PlaneGeometry(1.2, 0.3), new MeshStandardMaterial(sign === null ? { color: 0x1b2430 } : { map: sign, roughness: 0.6 }));
  plate.position.set(0.2, 2.0, r.maxZ - 0.01);
  plate.rotation.y = Math.PI;
  scene.add(plate);
  plant(scene, -5.5, 5.5);
  plant(scene, 5.5, -5.5);
  plant(scene, -5.5, -5.5);

  // Panel lights in rows across the ceiling, and two lamps that light the room.
  const panel = new MeshStandardMaterial({ color: 0xfff8ea, emissive: new Color(0xfff8ea), emissiveIntensity: 1 });
  for (const x of [-3, 0, 3]) for (const z of [-3, 0, 3]) box(1.0, 0.03, 0.5, panel, x, h - 0.02, z, scene);
  scene.add(new HemisphereLight(0xeef2f8, 0x3a4250, 1.3));
  scene.add(new AmbientLight(0xffffff, 0.45));
  for (const z of [-2.5, 2.5]) {
    const lamp = new PointLight(0xfff1dc, 22, 14, 1.6);
    lamp.position.set(0, h - 0.25, z);
    scene.add(lamp);
  }

  const stations = new Map<StationId, Object3D>();
  OFFICE_PLACEMENTS.forEach((p, i) => {
    const station = STATIONS.find((s) => s.id === p.id);
    const group: Group = desk(doc, p, station?.name ?? p.id, i + 1);
    scene.add(group);
    stations.set(p.id, group);
  });
  return { scene, stations };
}
