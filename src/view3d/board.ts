// The staff board on the garage wall (R55): while at least one station is staffed, a board hangs on
// the right-hand wall, past the settlement desk towards the roller door, showing each staffed
// station's backlog, items worked today, decisions by rule, money lost by mistake kind and open
// incidents in short lines. It is a low-detail mirror of the staff board panel, drawn from the same
// model (ui/panels/board.ts); clicking or tapping it opens that panel. Built from a plane and a
// canvas texture, as the garage is; `wallLines` is plain text so tests can check it without WebGL.

import { CanvasTexture, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type Object3D } from 'three';
import { formatMoney } from '../ui/format.ts';
import type { BoardModel, RuleTally } from '../ui/panels/board.ts';
import { ROOM } from './stations.ts';

/** Where a board hangs: its middle and size, in metres, on a space's right-hand wall, facing the room. */
export interface BoardSpot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
}

/** Where the board hangs in the garage: on the right-hand wall (x = ROOM.maxX). */
export const BOARD_SPOT: BoardSpot = Object.freeze({ x: ROOM.maxX, y: 1.85, z: 1.9, width: 1.5, height: 0.94 });
/** How many stations' rows the board has room for: every station staff can work. */
export const WALL_ROWS_MAX = 4;

export interface WallLine {
  readonly text: string;
  readonly heading: boolean;
}

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;

/** The decisions per rule number and the fallback, whoever made them: “Rule 1: 4 (1 mistake) · fallback: 2”. */
function rulesLine(byRule: readonly RuleTally[]): string {
  if (byRule.length === 0) return 'No decisions yet';
  const merged = new Map<string, { decisions: number; mistakes: number }>();
  for (const t of byRule) {
    const m = merged.get(t.short) ?? { decisions: 0, mistakes: 0 };
    merged.set(t.short, { decisions: m.decisions + t.decisions, mistakes: m.mistakes + t.mistakes });
  }
  const number = (s: string) => (s === 'Fallback' ? Number.MAX_SAFE_INTEGER : Number(s.slice(5)));
  return [...merged.entries()]
    .sort(([a], [b]) => number(a) - number(b))
    .map(([s, m]) => `${s === 'Fallback' ? 'fallback' : s}: ${m.decisions}${m.mistakes > 0 ? ` (${plural(m.mistakes, 'mistake')})` : ''}`)
    .join(' · ')
    .replace(/^fallback/, 'Fallback');
}

/** What the wall board shows: four lines per staffed station; nothing while none is staffed. */
export function wallLines(model: BoardModel | null): WallLine[] {
  if (model === null) return [];
  return model.rows.slice(0, WALL_ROWS_MAX).flatMap((row) => [
    { text: row.name, heading: true },
    { text: `Backlog ${row.backlog} · worked today ${row.workedToday} · open incidents ${row.openIncidents.length}`, heading: false },
    { text: rulesLine(row.byRule), heading: false },
    { text: `Lost: ${row.losses.map((l) => `${l.name} ${formatMoney(l.lost)}`).join(' · ')}`, heading: false },
  ]);
}

const FONT = '-apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const CANVAS_W = 1024;
const CANVAS_H = 640;

function paint(g: CanvasRenderingContext2D, lines: readonly WallLine[]): void {
  g.fillStyle = '#f4f6f7';
  g.fillRect(0, 0, CANVAS_W, CANVAS_H);
  g.fillStyle = '#1b2430';
  g.font = `bold 40px ${FONT}`;
  g.textBaseline = 'alphabetic';
  g.fillText('Staff board', 28, 52);
  let y = 96;
  for (const line of lines) {
    g.fillStyle = line.heading ? '#1d3f8a' : '#1b2430';
    g.font = line.heading ? `bold 30px ${FONT}` : `24px ${FONT}`;
    if (line.heading) y += 8;
    g.fillText(line.text, 28, y, CANVAS_W - 56);
    y += line.heading ? 34 : 30;
  }
}

/** The board in a scene, kept in step with the staff board model. */
export class WallBoard {
  private readonly mesh: Mesh;
  private readonly canvas: HTMLCanvasElement;
  private readonly texture: CanvasTexture | null;
  private drawn: string | null = null;

  constructor(doc: Document, parent: Object3D, spot: BoardSpot = BOARD_SPOT) {
    this.canvas = doc.createElement('canvas');
    this.canvas.width = CANVAS_W;
    this.canvas.height = CANVAS_H;
    const g = this.canvas.getContext('2d');
    this.texture = g === null ? null : new CanvasTexture(this.canvas);
    if (this.texture !== null) this.texture.colorSpace = SRGBColorSpace;
    const material = new MeshStandardMaterial(this.texture === null ? { color: 0xf4f6f7, roughness: 0.6 } : { map: this.texture, roughness: 0.6 });
    this.mesh = new Mesh(new PlaneGeometry(spot.width, spot.height), material);
    // Just off the wall, facing into the room (−x).
    this.mesh.position.set(spot.x - 0.01, spot.y, spot.z);
    this.mesh.rotation.y = -Math.PI / 2;
    this.mesh.name = 'staff-board';
    this.mesh.userData.board = true;
    this.mesh.visible = false;
    const group = new Group();
    group.add(this.mesh);
    parent.add(group);
  }

  /** Shows the lines, or hides the board with none; true when anything drawn changed. */
  sync(lines: readonly WallLine[]): boolean {
    const key = JSON.stringify(lines);
    if (key === this.drawn) return false;
    this.drawn = key;
    this.mesh.visible = lines.length > 0;
    const g = this.canvas.getContext('2d');
    if (g !== null && lines.length > 0) {
      paint(g, lines);
      if (this.texture !== null) this.texture.needsUpdate = true;
    }
    return true;
  }

  /** The board's mesh, for picking; a hidden board is never hit. */
  get object(): Object3D {
    return this.mesh;
  }

  get visible(): boolean {
    return this.mesh.visible;
  }
}
