// The office (R56) as plain numbers: the same five stations round bigger walls, a desk on the floor
// for each member of staff in hiring order, the player coming in at the door, and walking up to a
// person putting them, and nobody else, in view. Nothing here needs WebGL; the drawn office is
// driven in tests/e2e/office.spec.ts.
import { describe, expect, it } from 'vitest';
import { promptText } from '../../src/ui/overlay.ts';
import { STATIONS } from '../../src/ui/stations.ts';
import { EYE_HEIGHT, resolveCollision, walk, type FloorBox } from '../../src/view3d/camera.ts';
import { BEHIND, BESIDE, DESK_COLUMNS, DESK_ROWS, HEAD_Y, HEAD_Z, OFFICE_BOARD_SPOT, OFFICE_DESKS, OFFICE_PLACEMENTS, OFFICE_ROOM, OFFICE_SPAWN, deskFootprint, headOf, officeBounds, officePlacement, officeSeat, staffTargets, standBeside } from '../../src/view3d/office.ts';
import { PLACEMENTS, PLAYER_RADIUS, REACH, facing, stationInView, type Target } from '../../src/view3d/stations.ts';

const overlaps = (a: FloorBox, b: FloorBox, gap = 0) => a.minX < b.maxX + gap && b.minX < a.maxX + gap && a.minZ < b.maxZ + gap && b.minZ < a.maxZ + gap;
const inside = (x: number, z: number, b: FloorBox, r: number) => x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r;
const ids = (n: number) => Array.from({ length: n }, (_, i) => `staff-${i + 1}`);

describe('the office floor plan (R56)', () => {
  it('has the five stations in the list’s order, so the number keys and the list pick the same ones as in the garage', () => {
    expect(OFFICE_PLACEMENTS.map((p) => p.id)).toEqual(STATIONS.map((s) => s.id));
    expect(OFFICE_PLACEMENTS.map((p) => p.id)).toEqual(PLACEMENTS.map((p) => p.id));
    expect(officePlacement('ledger')).toBe(OFFICE_PLACEMENTS[4]);
    expect(() => officePlacement('nowhere' as 'ledger')).toThrow('no station "nowhere" in the office');
  });

  it('is bigger than the garage: 12 m by 12 m, 3 m high', () => {
    expect(OFFICE_ROOM).toEqual({ minX: -6, maxX: 6, minZ: -6, maxZ: 6, height: 3 });
  });

  it('seats hires in order: the row by the door first, centre column first, then out to each side', () => {
    expect(officeSeat(0)).toEqual({ x: 0, z: 2.5, yaw: 0 });
    expect(officeSeat(1)).toEqual({ x: -1.6, z: 2.5, yaw: 0 });
    expect(officeSeat(2)).toEqual({ x: 1.6, z: 2.5, yaw: 0 });
    expect(officeSeat(4)).toEqual({ x: 3.2, z: 2.5, yaw: 0 });
    expect(officeSeat(5)).toEqual({ x: 0, z: 0.8, yaw: 0 });
    expect(officeSeat(OFFICE_DESKS - 1)).toEqual({ x: 3.2, z: -2.6, yaw: 0 });
    expect(OFFICE_DESKS).toBe(20);
    expect(OFFICE_DESKS).toBe(DESK_COLUMNS.length * DESK_ROWS.length);
    // Every desk on the floor is a different place.
    expect(new Set(Array.from({ length: OFFICE_DESKS }, (_, i) => JSON.stringify(officeSeat(i)))).size).toBe(OFFICE_DESKS);
    // A hire beyond them shares the desk of the hire twenty before.
    expect(officeSeat(OFFICE_DESKS)).toEqual(officeSeat(0));
    expect(officeSeat(OFFICE_DESKS + 3)).toEqual(officeSeat(3));
  });

  it('no staff desk touches a station’s desk, a wall or another staff desk, with room for the player to pass', () => {
    const desks = Array.from({ length: OFFICE_DESKS }, (_, i) => deskFootprint(officeSeat(i)));
    const r = PLAYER_RADIUS;
    for (const [i, d] of desks.entries()) {
      expect(d.minX).toBeGreaterThan(OFFICE_ROOM.minX + 2 * r);
      expect(d.maxX).toBeLessThan(OFFICE_ROOM.maxX - 2 * r);
      expect(d.minZ).toBeGreaterThan(OFFICE_ROOM.minZ + 2 * r);
      expect(d.maxZ).toBeLessThan(OFFICE_ROOM.maxZ - 2 * r);
      for (const p of OFFICE_PLACEMENTS) expect(overlaps(d, p.desk, 2 * r)).toBe(false);
      for (const [j, e] of desks.entries()) if (j !== i) expect(overlaps(d, e, 2 * r)).toBe(false);
    }
  });

  it('a desk’s footprint covers the desk in front of the person and the chair behind them', () => {
    expect(deskFootprint({ x: 1, z: 2, yaw: 0 })).toEqual({ minX: 0.7, maxX: 1.3, minZ: 1.55, maxZ: 2.4 });
  });

  it('counts a staff desk as something to walk round only for the hires there are, up to the desks on the floor', () => {
    expect(officeBounds(0).obstacles).toEqual(OFFICE_PLACEMENTS.map((p) => p.desk));
    expect(officeBounds(3).obstacles).toHaveLength(OFFICE_PLACEMENTS.length + 3);
    expect(officeBounds(3).obstacles.at(-1)).toEqual(deskFootprint(officeSeat(2)));
    expect(officeBounds(OFFICE_DESKS + 4).obstacles).toHaveLength(OFFICE_PLACEMENTS.length + OFFICE_DESKS);
    expect(officeBounds(1)).toMatchObject({ room: OFFICE_ROOM, radius: PLAYER_RADIUS });
  });

  it('every station’s standing spot is clear and within reach of its screen, looking at it', () => {
    const bounds = officeBounds(OFFICE_DESKS);
    for (const p of OFFICE_PLACEMENTS) {
      expect(resolveCollision(p.stand.x, p.stand.z, bounds)).toEqual({ x: p.stand.x, z: p.stand.z });
      expect(stationInView(p.stand, OFFICE_PLACEMENTS)).toBe(p.id);
    }
  });

  it('the player comes in at the door, clear of everything, with nothing in reach', () => {
    const bounds = officeBounds(OFFICE_DESKS);
    expect(resolveCollision(OFFICE_SPAWN.x, OFFICE_SPAWN.z, bounds)).toEqual({ x: OFFICE_SPAWN.x, z: OFFICE_SPAWN.z });
    expect(OFFICE_SPAWN.z).toBeGreaterThan(DESK_ROWS[0] + 1);
    const everything: Target<string>[] = [...OFFICE_PLACEMENTS, ...staffTargets(ids(OFFICE_DESKS))];
    expect(stationInView(OFFICE_SPAWN, everything)).toBeNull();
  });

  it('the staff board hangs on the right-hand wall, clear of the settlement desk', () => {
    expect(OFFICE_BOARD_SPOT.x).toBe(OFFICE_ROOM.maxX);
    const settlement = officePlacement('settlement').desk;
    expect(OFFICE_BOARD_SPOT.z - OFFICE_BOARD_SPOT.width / 2).toBeGreaterThan(settlement.maxZ);
    expect(OFFICE_BOARD_SPOT.z + OFFICE_BOARD_SPOT.width / 2).toBeLessThan(OFFICE_ROOM.maxZ);
  });
});

describe('walking up to a member of staff (R56)', () => {
  it('their head is what counts as them, above the chair', () => {
    expect(headOf({ x: 1, z: 2, yaw: 0 })).toEqual({ x: 1, y: HEAD_Y, z: 2 + HEAD_Z });
    expect(HEAD_Y).toBeLessThan(EYE_HEIGHT);
  });

  it('the spot beside each person is clear, within reach, and puts them in view, and nobody else, with every desk taken', () => {
    const all = ids(OFFICE_DESKS);
    const targets: Target<string>[] = [...OFFICE_PLACEMENTS, ...staffTargets(all)];
    const bounds = officeBounds(OFFICE_DESKS);
    for (let n = 0; n < OFFICE_DESKS; n++) {
      const stand = standBeside(officeSeat(n));
      expect(stand.x).toBeCloseTo(officeSeat(n).x + BESIDE, 10);
      expect(stand.z).toBeCloseTo(officeSeat(n).z + BEHIND, 10);
      expect(resolveCollision(stand.x, stand.z, bounds)).toEqual({ x: stand.x, z: stand.z });
      const head = headOf(officeSeat(n));
      expect(Math.hypot(head.x - stand.x, head.y - EYE_HEIGHT, head.z - stand.z)).toBeLessThan(REACH);
      expect(stationInView(stand, targets)).toBe(all[n]);
    }
  });

  it('walking towards a person from the door brings them into view before any desk stops the player', () => {
    const bounds = officeBounds(1);
    const target = staffTargets(['staff-1']);
    const stand = standBeside(officeSeat(0));
    // Back off towards the door, still facing them: out of reach, then walk in again.
    let pose = facing(stand.x, stand.z + 2.5, headOf(officeSeat(0)));
    expect(stationInView(pose, target)).toBeNull();
    for (let i = 0; i < 40 && stationInView(pose, target) === null; i++) pose = walk(pose, { forward: 1, strafe: 0 }, 50, bounds);
    expect(stationInView(pose, target)).toBe('staff-1');
    expect(inside(pose.x, pose.z, deskFootprint(officeSeat(0)), PLAYER_RADIUS)).toBe(false);
  });

  it('a person behind the player, or across the room, is not in view', () => {
    const target = staffTargets(['staff-1']);
    const stand = standBeside(officeSeat(0));
    expect(stationInView({ ...stand, yaw: stand.yaw + Math.PI }, target)).toBeNull();
    expect(stationInView({ ...OFFICE_SPAWN, x: 0, z: -4.5 }, target)).toBeNull();
  });

  it('the prompt names them and how to see their queue, rules and recent decisions, by keys or by touch', () => {
    const near = { locked: true, inView: 'Ada Ashcombe', person: true, hasWork: true, panel: null };
    expect(promptText(near)).toBe('Ada Ashcombe: press E or click to see their queue, rules and recent decisions.');
    expect(promptText({ ...near, touch: true })).toBe('Ada Ashcombe: tap them to see their queue, rules and recent decisions.');
    // A station in view says what it always said.
    expect(promptText({ ...near, person: false, inView: 'Disputes' })).toBe('Disputes: press E or click to open it.');
    expect(promptText({ ...near, person: false, inView: 'Disputes', touch: true })).toBe('Disputes: tap it to open it.');
    // An open panel wins over whoever is in view.
    expect(promptText({ ...near, panel: 'Staff desks' })).toBe('Staff desks is open: keys are its shortcuts. Close it, or click the view, to walk again.');
    expect(promptText({ ...near, panel: 'Staff desks', touch: true })).toBe('Staff desks is open. Close it, or tap the view, to walk again.');
  });
});
