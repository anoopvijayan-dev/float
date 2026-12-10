import subprocess
muts=[
 ('src/sim/ledger.ts','/tmp/t27-ledger.bak',"if (net > limit || -net > limit) return null;","if (net >= limit || -net > limit) return null;"),
 ('src/sim/ledger.ts','/tmp/t27-ledger.bak',"if (net > limit || -net > limit) return null;","if (net > limit || -net >= limit) return null;"),
 ('src/sim/ledger.ts','/tmp/t27-ledger.bak',"if (net > limit || -net > limit) return null;","if (net > limit) return null;"),
 ('src/sim/ledger.ts','/tmp/t27-ledger.bak',"return lines.length === 0 ? null : lines;","return lines;"),
 ('src/sim/ledger.ts','/tmp/t27-ledger.bak',"else if (found.postings[0].day !== posting.day) throw","else if (false) throw"),
 ('src/sim/ledger.ts','/tmp/t27-ledger.bak',"if (net !== 0n) lines.push","lines.push"),
 ('src/sim/ledger.ts','/tmp/t27-ledger.bak',"const posting: Posting = { id: last.id, seq: last.seq, currency: ledger.currency, day: last.day, minute: last.minute, memo, lines };","const posting: Posting = { id: postings[0].id, seq: postings[0].seq, currency: ledger.currency, day: last.day, minute: last.minute, memo, lines };"),
 ('src/sim/ledger.ts','/tmp/t27-ledger.bak',"for (const account of [...totals.keys()].sort()) {","for (const account of [...totals.keys()]) {"),
 ('src/sim/ledger.ts','/tmp/t27-ledger.bak',"if (folded.size === 0) return ledger;",""),
 ('src/sim/story.ts','/tmp/t27-story.bak',"settledPayments += line.captures;","settledPayments += 1;"),
 ('src/sim/story.ts','/tmp/t27-story.bak',"settledVolume += line.gross;","settledVolume += line.payout;"),
 ('src/sim/story.ts','/tmp/t27-story.bak',"if (!at(b.day, b.minute)) continue;",""),
]
for f,bak,a,b in muts:
    orig=open(bak).read()
    assert a in orig, a
    open(f,'w').write(orig.replace(a,b,1))
    r=subprocess.run(['npx','vitest','run','--project','unit','tests/save/compact.test.ts','tests/save/compact.ledger.test.ts','tests/sim/first-review.test.ts'],capture_output=True,text=True)
    print('KILLED' if r.returncode!=0 else 'SURVIVED','|',f,a[:60],'->',b[:40],flush=True)
    open(f,'w').write(orig)
