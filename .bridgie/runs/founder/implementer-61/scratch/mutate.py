import subprocess, sys, shutil
W='/home/user/float/.bridgie/worktrees/founder/T27/'
C=W+'src/save/compact.ts'
M=[
 (C,"c.outcome !== null && old(c.outcome.day) &&","c.outcome !== null &&"),
 (C,"(c.recovery.fromNextBatch === 0 || c.recovery.batchId !== null)","c.recovery.fromNextBatch === 0"),
 (C,"(c.recovery.fromNextBatch === 0 || c.recovery.batchId !== null)","c.recovery.batchId !== null"),
 (C,"(old(c.recovery.day) && (","(true && ("),
 (C,"holdRemaining(state.reserves, h) === 0 && old(","true && old("),
 (C,"=== 0 && old(lastUse.get(h.id) ?? h.takenDay)","=== 0"),
 (C,"!done(h) || named.has(h.id)","!done(h)"),
 (C,"l.payout - l.recovered > 0","l.payout - l.recovered >= 0"),
 (C,"l.payoutPostingId === null && l.payout","l.payout"),
 (C,"named.has(l.merchantId) || withheld(l)","withheld(l)"),
 (C,"named.has(l.merchantId) || withheld(l)","named.has(l.merchantId)"),
 (C,"if (merchants.length > 0) kept.set","if (true) kept.set"),
 (C,"seqOf(line.payoutPostingId) > seqOf(paid)","seqOf(line.payoutPostingId) < seqOf(paid)"),
 (C,"state.appliedCommandIds.length > KEPT_COMMAND_IDS","state.appliedCommandIds.length >= KEPT_COMMAND_IDS"),
 (C,"KEPT_COMMAND_IDS = 256","KEPT_COMMAND_IDS = 257"),
 (C,"posting.memo.startsWith(`Day ${posting.day} totals`) && ",""),
 (C,"payoutPostingId: paidAt.get(id) ?? null","payoutPostingId: null"),
 (C,"const paymentIds = b.paymentIds.filter((id) => keptPayments.has(id));","const paymentIds = b.paymentIds;"),
 (C,"const merchants = b.merchants.filter(stays);","const merchants = b.merchants;"),
 (C,"if (b === last && carried !== null) out.push(carried);","if (b === last && carried !== null && false) out.push(carried);"),
 (C,"for (const c of state.disputes.items) if (!done(c)) named.add(c.paymentId);","for (const c of state.disputes.items) named.add(c.paymentId);"),
 (W+'src/save/serialise.ts',"options.compact === false ? state :",""),
 (W+'src/save/code.ts',"length <= MAX_UNPACKED_BYTES","length < MAX_UNPACKED_BYTES"),
 (W+'src/save/code.ts',"code.length <= MAX_CODE_LENGTH","code.length < MAX_CODE_LENGTH"),
]
sel = [int(a) for a in sys.argv[1:]] if len(sys.argv)>1 else range(len(M))
for i in sel:
    f,a,b=M[i]
    src=open(f).read()
    assert src.count(a)==1,(i,a)
    open(f,'w').write(src.replace(a,b))
    try:
        r=subprocess.run(['npx','vitest','run','--project','unit','tests/save/compact.test.ts','tests/save/compact.sweep.test.ts','tests/save/compact.code.test.ts','tests/save/compact.size.test.ts','--bail','1'],cwd=W,capture_output=True,text=True,timeout=400)
        out=r.stdout+r.stderr
        res='KILLED' if r.returncode!=0 else 'SURVIVED'
    except subprocess.TimeoutExpired:
        res='KILLED(timeout)'
    finally:
        open(f,'w').write(src)
    print(i,res,a[:70],flush=True)
