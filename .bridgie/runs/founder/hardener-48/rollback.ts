// Rollback path: the build before T27 (6d8de10) reads saves the T27 build writes, compacted.
const [wt, oldRoot] = process.argv.slice(2);
const NEW = { params: await import(`${wt}/src/params/params.ts`), ser: await import(`${wt}/src/save/serialise.ts`) };
const OLD = { params: await import(`${oldRoot}/src/params/params.ts`), ser: await import(`${oldRoot}/src/save/serialise.ts`), val: await import(`${oldRoot}/src/save/validate.ts`), ledger: await import(`${oldRoot}/src/sim/ledger.ts`) };
const { longRunner } = await import(`${wt}/tests/save/compact.play.ts`);
const { balances } = await import(`${wt}/src/sim/ledger.ts`);
let n = 0; const fails: string[] = [];
for (const style of [{ hire: false }, { hire: false, approveAll: true }, { hire: true }, { hire: true, rules: true }]) {
  for (const seed of [1, 2, 3, 4, 5]) {
    const r = longRunner(seed, NEW.params.PARAMS, style);
    for (const day of [20, 45, 90, 181]) {
      const s = r.until(day); if (s.bank.runEnd !== null) break; n++;
      const raw = NEW.ser.serialiseSave(s, { build: 'new', generation: 1 });
      const read = OLD.ser.readSave(raw);
      if (!read.ok) { fails.push(`seed ${seed} day ${day}: ${read.reason}`); continue; }
      const t = OLD.val.trialRun(read.state, OLD.params.PARAMS);
      if (t !== null) fails.push(`seed ${seed} day ${day}: old trialRun ${t}`);
      if (JSON.stringify([...OLD.ledger.balances(read.state.ledger)].map(([k, v]) => [k, String(v)]).sort()) !== JSON.stringify([...balances(s.ledger)].map(([k, v]) => [k, String(v)]).sort())) fails.push(`seed ${seed} day ${day}: balances`);
    }
  }
}
console.log(JSON.stringify({ oldBuild: '6d8de10', savePoints: n, fails }));
