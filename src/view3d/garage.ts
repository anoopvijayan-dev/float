// The garage, built from procedural boxes and canvas textures (the mock post's look, with nothing
// to download): a concrete floor, block walls, a roller door, a strip light, a pegboard and a
// whiteboard, and one desk per station with a monitor that names it and its number key. Desk
// footprints and screen positions come from stations.ts, so what the player sees is what they
// collide with and what counts as in view.

import {
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  Color,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  SRGBColorSpace,
  Scene,
  type Material,
  type Object3D,
} from 'three';
import { STATIONS } from '../ui/stations.ts';
import { PLACEMENTS, ROOM, type Placement, type StationId } from './stations.ts';

export interface Garage {
  readonly scene: Scene;
  /** Each station's desk, monitor and all, for picking a station by clicking it. */
  readonly stations: ReadonlyMap<StationId, Object3D>;
}

export const mat = (color: number, roughness = 0.85, metalness = 0.05) => new MeshStandardMaterial({ color, roughness, metalness });

export function box(w: number, h: number, d: number, material: Material, x: number, y: number, z: number, parent: Object3D): Mesh {
  const mesh = new Mesh(new BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function canvasTexture(doc: Document, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture | null {
  const canvas = doc.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (g === null) return null;
  draw(g);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export const FONT = '-apple-system, "Segoe UI", Roboto, Arial, sans-serif';

function screenTexture(doc: Document, name: string, key: number): CanvasTexture | null {
  return canvasTexture(doc, 512, 320, (g) => {
    g.fillStyle = '#0d1a24';
    g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#ffcf6e';
    g.font = `bold 40px ${FONT}`;
    g.fillText(`${key}`, 28, 64);
    g.fillStyle = '#e8eef5';
    g.font = `bold 38px ${FONT}`;
    const words = name.split(' ');
    let line = '';
    let y = 140;
    for (const word of words) {
      const next = line === '' ? word : `${line} ${word}`;
      if (g.measureText(next).width > 456 && line !== '') {
        g.fillText(line, 28, y);
        line = word;
        y += 48;
      } else line = next;
    }
    g.fillText(line, 28, y);
    g.fillStyle = '#9fb0c3';
    g.font = `28px ${FONT}`;
    g.fillText('E or click to open', 28, 290);
  });
}

/** A station's desk, with its monitor naming the station and its number key, facing the room. */
export function desk(doc: Document, p: Placement, name: string, key: number): Group {
  const group = new Group();
  group.userData.station = p.id;
  const d = p.desk;
  const w = d.maxX - d.minX;
  const depth = d.maxZ - d.minZ;
  const cx = (d.minX + d.maxX) / 2;
  const cz = (d.minZ + d.maxZ) / 2;
  const wood = mat(0x6b5236, 0.8);
  const steel = mat(0x2b2f33, 0.5, 0.6);
  box(w, 0.05, depth, wood, cx, 0.75, cz, group);
  for (const [lx, lz] of [
    [d.minX + 0.05, d.minZ + 0.05],
    [d.maxX - 0.05, d.minZ + 0.05],
    [d.minX + 0.05, d.maxZ - 0.05],
    [d.maxX - 0.05, d.maxZ - 0.05],
  ]) {
    box(0.05, 0.75, 0.05, steel, lx, 0.375, lz, group);
  }
  // The monitor faces the room: along +z on the back wall, along ∓x on the side walls.
  const t = p.target;
  const faceYaw = Math.atan2(p.stand.x - t.x, p.stand.z - t.z);
  const monitor = new Group();
  monitor.position.set(t.x, t.y, t.z);
  monitor.rotation.y = faceYaw;
  box(0.08, 0.3, 0.08, steel, 0, -0.2, -0.04, monitor);
  box(0.66, 0.44, 0.04, mat(0x15181c, 0.6, 0.2), 0, 0, -0.03, monitor);
  const texture = screenTexture(doc, name, key);
  const screen = new Mesh(
    new PlaneGeometry(0.6, 0.375),
    new MeshStandardMaterial({ color: 0xffffff, map: texture, emissive: new Color(0xffffff), emissiveMap: texture, emissiveIntensity: 0.6, roughness: 0.4 }),
  );
  screen.position.z = 0.0;
  monitor.add(screen);
  group.add(monitor);
  // A keyboard in front of the screen.
  const toward = { x: Math.sin(faceYaw), z: Math.cos(faceYaw) };
  const kb = box(0.42, 0.02, 0.14, mat(0x1d2430), t.x + toward.x * 0.3, 0.785, t.z + toward.z * 0.3, group);
  kb.rotation.y = faceYaw;
  return group;
}

export function buildGarage(doc: Document): Garage {
  const scene = new Scene();
  scene.background = new Color(0x0b0d10);
  const w = ROOM.maxX - ROOM.minX;
  const d = ROOM.maxZ - ROOM.minZ;
  const h = ROOM.height;

  const floor = new Mesh(new PlaneGeometry(w, d), mat(0x2a2c2e, 0.95));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const ceiling = new Mesh(new PlaneGeometry(w, d), mat(0x1c1f22, 1));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = h;
  scene.add(ceiling);
  const line = new Mesh(new PlaneGeometry(0.12, 4), mat(0xb59a3a, 0.9));
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 0.002, 0.6);
  scene.add(line);

  const wall = mat(0x3b4046);
  box(w, h, 0.1, wall, 0, h / 2, ROOM.minZ - 0.05, scene);
  box(0.1, h, d, wall, ROOM.maxX + 0.05, h / 2, 0, scene);
  box(0.1, h, d, wall, ROOM.minX - 0.05, h / 2, 0, scene);
  // The roller door behind the player at the start: ribbed panels.
  for (let i = 0; i < 16; i++) {
    box(w, 0.17, 0.06, mat(i % 2 === 1 ? 0x596068 : 0x50575e, 0.6, 0.4), 0, 0.09 + i * 0.175, ROOM.maxZ + 0.03, scene);
  }

  const peg = canvasTexture(doc, 256, 192, (g) => {
    g.fillStyle = '#8a6d4b';
    g.fillRect(0, 0, 256, 192);
    g.fillStyle = '#5b452e';
    for (let x = 8; x < 256; x += 16) for (let y = 8; y < 192; y += 16) g.fillRect(x - 2, y - 2, 4, 4);
    g.fillStyle = '#c0392b';
    g.fillRect(180, 50, 36, 80);
    g.fillStyle = '#2b2f33';
    g.fillRect(40, 30, 8, 110);
    g.fillRect(90, 30, 14, 70);
  });
  const pegboard = new Mesh(new PlaneGeometry(1.4, 1.05), new MeshStandardMaterial({ map: peg, roughness: 0.9 }));
  pegboard.position.set(-1.2, 1.95, ROOM.minZ + 0.01);
  scene.add(pegboard);

  const wb = canvasTexture(doc, 512, 320, (g) => {
    g.fillStyle = '#eef1f2';
    g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#1d3f8a';
    g.font = `bold 30px ${FONT}`;
    g.fillText('How a payment moves', 24, 50);
    g.font = `24px ${FONT}`;
    ['Card → Me → Network → Issuer', 'Settle by 17:00', 'Reserve ≠ collateral'].forEach((t, i) => g.fillText(t, 24, 120 + i * 60));
  });
  const whiteboard = new Mesh(new PlaneGeometry(1.4, 0.875), new MeshStandardMaterial({ map: wb, roughness: 0.5 }));
  whiteboard.position.set(1.2, 1.95, ROOM.minZ + 0.01);
  scene.add(whiteboard);

  // The strip light.
  box(1.2, 0.04, 0.12, new MeshStandardMaterial({ color: 0xfff4d6, emissive: new Color(0xfff4d6), emissiveIntensity: 1 }), 0, h - 0.03, -0.4, scene);
  scene.add(new HemisphereLight(0xdfe8f5, 0x2a2c2e, 1.1));
  scene.add(new AmbientLight(0xffffff, 0.35));
  const lamp = new PointLight(0xffe6bf, 18, 12, 1.6);
  lamp.position.set(0, h - 0.2, -0.4);
  scene.add(lamp);

  const stations = new Map<StationId, Object3D>();
  PLACEMENTS.forEach((p, i) => {
    const station = STATIONS.find((s) => s.id === p.id);
    const group = desk(doc, p, station?.name ?? p.id, i + 1);
    scene.add(group);
    stations.set(p.id, group);
  });
  return { scene, stations };
}
