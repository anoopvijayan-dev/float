// Where each hire's desk stands in the garage (R47): beside their station, past the end of its
// desk, inside the room and clear of every station desk, each next one further out into the room.
import { describe, expect, it } from 'vitest';
import { ALONG, OUT, OUT_STEP, seatFor } from '../../src/view3d/staff.ts';
import { PLACEMENTS, ROOM, placement, type StationId } from '../../src/view3d/stations.ts';

const STAFFED: StationId[] = ['authorisation', 'disputes', 'settlement', 'applications'];
const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-9);

describe('staff seats', () => {
  it('puts the first person at the authorisation queue past the end of its desk, facing the room', () => {
    const seat = seatFor('authorisation', 0);
    // The screen is at (−1.2, −2.6) on the back wall; along the wall is −x, out is +z.
    close(seat.x, -1.2 - ALONG);
    close(seat.z, -2.6 + OUT);
    close(seat.yaw, 0);
  });

  it('puts each next person a step further out into the room', () => {
    const a = seatFor('settlement', 0);
    const b = seatFor('settlement', 1);
    // Settlement's screen is on the right wall: out is −x.
    close(a.x - b.x, OUT_STEP);
    close(a.z, b.z);
    close(a.yaw, -Math.PI / 2);
  });

  it('keeps every seat inside the room and off every station desk, for the first two at each station', () => {
    for (const station of STAFFED) {
      for (const index of [0, 1]) {
        const s = seatFor(station, index);
        expect(s.x > ROOM.minX + 0.3 && s.x < ROOM.maxX - 0.3 && s.z > ROOM.minZ + 0.3 && s.z < ROOM.maxZ - 0.3, `${station} ${index}`).toBe(true);
        for (const p of PLACEMENTS) {
          const inside = s.x > p.desk.minX && s.x < p.desk.maxX && s.z > p.desk.minZ && s.z < p.desk.maxZ;
          expect(inside, `${station} ${index} on ${p.id}`).toBe(false);
        }
      }
    }
  });

  it('seats each station’s people apart from every other station’s', () => {
    const seats = STAFFED.map((s) => seatFor(s, 0));
    for (let i = 0; i < seats.length; i++) for (let j = i + 1; j < seats.length; j++) expect(Math.hypot(seats[i].x - seats[j].x, seats[i].z - seats[j].z)).toBeGreaterThan(0.6);
    expect(placement('authorisation').id).toBe('authorisation');
  });
});
