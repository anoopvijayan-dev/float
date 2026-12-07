import subprocess, sys
p='src/save/compact.ts'
orig=open('/tmp/t27-compact.bak').read()
muts=[
 ("!old(a.day) || a.topUp > 0 || i === all.length - 1","!old(a.day) || a.topUp > 0"),
 ("for (const e of state.work.escalations) named.add(e.decisionId);",""),
 ("by: 'player',","by: last.by,"),
 ("[...lines.keys()].sort()","[...lines.keys()]"),
]
for a,b in muts:
    assert a in orig, a
    open(p,'w').write(orig.replace(a,b,1))
    r=subprocess.run(['npx','vitest','run','--project','unit','tests/save/compact.test.ts','tests/save/compact.ledger.test.ts'],capture_output=True,text=True)
    status='KILLED' if r.returncode!=0 else 'SURVIVED'
    print(status, '|', a[:70], '->', b[:50], flush=True)
open(p,'w').write(orig)
