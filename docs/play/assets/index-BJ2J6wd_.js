(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();function e(e,t){return(e.clock.day-1)*t.clock.realMsPerBusinessDay+e.clock.msIntoDay}function t(t,n,r){let i=!1,a=0,o=null,s=s=>{if(!i)return!1;let c=t.state;if(a=e(c,n),c===o)return!0;let l=r(c,s);return l&&(o=c),l};return t.subscribe((t,r)=>{if(!i)return;if(r.some(e=>e.type===`dayEnded`)){s(`day end`);return}let o=e(t,n);o<a?a=o:o-a>=6e4&&s(`interval`)}),{start(){i=!0,o=null,a=e(t.state,n)},saveNow:s,get active(){return i}}}var n=512,r=`float.founder.resume`,i=e=>e.length>2e3?`${e.slice(0,1999)}…`:e;function a(e){try{return String(e)}catch{return``}}function o(e,t){try{return e[t]}catch{return}}function s(e){let t=typeof e==`object`&&e?o(e,`message`):void 0;if(typeof e==`object`&&e&&typeof t==`string`){let n=o(e,`name`),r=o(e,`stack`),a=typeof n==`string`&&n!==``?t===``?n:`${n}: ${t}`:t;return i([a,...(typeof r==`string`?r.split(`
`):[]).map(e=>e.trim()).filter((e,t)=>e!==``&&(t!==0||e!==a)).slice(0,8).map(e=>`  ${e}`)].join(`
`))}let n=a(e);return n===``?`Unknown error`:i(n)}var c=[[`Edge`,/\bEdg(?:e|A|iOS)?\/([\d.]+)/],[`Opera`,/\bOPR\/([\d.]+)/],[`Samsung Internet`,/\bSamsungBrowser\/([\d.]+)/],[`Firefox`,/\b(?:Firefox|FxiOS)\/([\d.]+)/],[`Chrome`,/\b(?:Headless)?(?:Chrome|CriOS)\/([\d.]+)/],[`Safari`,/\bVersion\/([\d.]+)[^]*\bSafari\//],[`WebKit`,/\bAppleWebKit\/([\d.]+)/]];function l(e){let t=e.slice(0,n);for(let[e,n]of c){let r=n.exec(t);if(r===null)continue;let i=/\bLinkedIn(?:App)?\b/.test(t)?` (LinkedIn in-app browser)`:``;return`${e} ${r[1]}${i}`}return`Unknown browser`}function u(e){return[`Error: ${e.error}`,`Build: ${e.build}`,`Browser: ${e.browser}`,`Seed: ${e.seed??`not known`}`].join(`
`)}function d(e){return e.startsWith(`ResizeObserver loop`)}function f(e,t){let n=!1,r=e=>{n||(n=!0,t(e))},i=e=>{let{message:t,error:n}=e,i=typeof t==`string`?t:``;d(i)||r(n??i)},a=e=>r(e.reason);return e.addEventListener(`error`,i),e.addEventListener(`unhandledrejection`,a),()=>{e.removeEventListener(`error`,i),e.removeEventListener(`unhandledrejection`,a)}}function p(e){if(e===null)return!1;try{return e.setItem(r,`1`),!0}catch{return!1}}function m(e){if(e===null)return!1;try{let t=e.getItem(r)===`1`;return e.removeItem(r),t}catch{return!1}}var h=[`cafe`,`electronics`,`subscriptions`],g=[`fraud`,`goodsNotReceived`,`notAsDescribed`,`duplicate`,`creditNotProcessed`],_=g.filter(e=>e!==`fraud`),v=[`threeDsResult`,`proofOfDelivery`,`productDescription`,`transactionRecords`,`refundRecords`,`cardholderCorrespondence`],y=[`standard`,`earlyWarning`,`excessive`],b=[`paymentsAnalyst`,`disputesAnalyst`,`settlementAnalyst`,`underwriter`];function x(e){if(typeof e==`object`&&e){for(let t of Object.values(e))x(t);Object.freeze(e)}return e}var S=x({version:12,clock:{openMinute:540,cutoffMinute:1020,realMsPerBusinessDay:12e4,compressionDaysPerGameDay:10},money:{currency:`GBP`,startingCashPence:5e5},payments:{interchangeAndSchemeBps:90,chargebackFeePence:2e3,domesticCardBps:8500,crossBorder:{genuineBps:800,fraudBps:4500},threeDsAuthenticated:{genuineBps:6e3,fraudBps:1500},threeDsAttempted:{genuineBps:2500,fraudBps:2500},newCard:{genuineBps:1500,fraudBps:5500},newCardDays:30,maxCardAgeDays:3650,highVelocity:{genuineBps:600,fraudBps:4e3},highVelocityFrom:4,maxVelocity:12,largeAmount:{genuineBps:700,fraudBps:4500},largeAmountMultipleBps:2e4,riskScore:{crossBorder:20,notAuthenticated:25,attempted:10,newCard:15,highVelocity:15,largeAmount:10,fraudUplift:15,noise:15}},merchants:{monthsTrading:{min:3,max:60},satisfactionStart:80,falseDeclinePenalty:5,latePayoutPenalty:10,leaveBelowSatisfaction:30,types:{cafe:{name:`Café`,riskCategory:`low`,mscBps:150,averageTicketPence:650,paymentsPerDay:6,startingCount:1,fraudBps:{minBps:50,maxBps:200},disputeBps:{minBps:10,maxBps:40},refundBps:{minBps:50,maxBps:150},failureBps:{minBps:5,maxBps:20}},electronics:{name:`Online electronics shop`,riskCategory:`high`,mscBps:240,averageTicketPence:18e3,paymentsPerDay:4,startingCount:1,fraudBps:{minBps:400,maxBps:1200},disputeBps:{minBps:50,maxBps:150},refundBps:{minBps:200,maxBps:500},failureBps:{minBps:10,maxBps:40}},subscriptions:{name:`Subscription box`,riskCategory:`medium`,mscBps:200,averageTicketPence:3500,paymentsPerDay:4,startingCount:0,fraudBps:{minBps:150,maxBps:400},disputeBps:{minBps:100,maxBps:300},refundBps:{minBps:100,maxBps:300},failureBps:{minBps:10,maxBps:30}}}},reserves:{rollingHoldDays:9,fixedHoldBps:2e3,fixedReleaseAfterDays:12,failedReleaseAfterDays:12,maxRollingBps:5e3,maxFixedTargetPence:2e6,choices:[{kind:`rolling`,bps:0},{kind:`rolling`,bps:500},{kind:`rolling`,bps:1e3},{kind:`rolling`,bps:2e3},{kind:`fixed`,targetPence:25e3},{kind:`fixed`,targetPence:1e5},{kind:`fixed`,targetPence:5e5}],starting:{cafe:{kind:`fixed`,targetPence:25e3},electronics:{kind:`rolling`,bps:1e3},subscriptions:{kind:`rolling`,bps:500}}},disputes:{windowDays:12,fraudDelayDays:{min:1,max:6},nonFraudDelayDays:{min:2,max:12},nonFraudReasonWeights:{goodsNotReceived:4,notAsDescribed:3,duplicate:1,creditNotProcessed:2},evidenceDays:3,fightResolveDays:{min:2,max:4},supplyBps:{proofOfDelivery:6e3,productDescription:7e3,transactionRecords:8e3,refundRecords:5e3,cardholderCorrespondence:4e3},baseWinBps:{fraud:500,goodsNotReceived:1e3,notAsDescribed:1500,duplicate:1e3,creditNotProcessed:1e3},answerBps:{fraud:{threeDsResult:1e4,proofOfDelivery:1500,productDescription:0,transactionRecords:500,refundRecords:0,cardholderCorrespondence:1500},goodsNotReceived:{threeDsResult:0,proofOfDelivery:6e3,productDescription:0,transactionRecords:0,refundRecords:0,cardholderCorrespondence:2e3},notAsDescribed:{threeDsResult:0,proofOfDelivery:0,productDescription:4500,transactionRecords:0,refundRecords:1e3,cardholderCorrespondence:2500},duplicate:{threeDsResult:0,proofOfDelivery:0,productDescription:0,transactionRecords:6500,refundRecords:1500,cardholderCorrespondence:500},creditNotProcessed:{threeDsResult:0,proofOfDelivery:0,productDescription:1500,transactionRecords:0,refundRecords:5e3,cardholderCorrespondence:1500}}},refunds:{delayDays:{min:1,max:5}},bank:{monitoringPeriodDays:3,earlyWarningBps:65,excessiveBps:90,minChargebacks:5,collateralVolumeDays:3,collateralBps:{standard:1e3,earlyWarning:2e3,excessive:3e3},collateralMinPence:5e4,finePence:1e5,terminateAfterExcessive:2},tutorial:{settlementPromptMinute:900,chargebackDelayDays:1},staff:{unlockByDay:3,candidatesPerRole:{min:2,max:3},maxSkill:5,salaryNoisePence:5e3,payPeriodDays:3,roles:{paymentsAnalyst:{name:`Payments analyst`,station:`authorisation`,salaryBasePence:4e4,salaryPerSkillPence:15e3,capacityBase:20,capacityPerSkill:10},disputesAnalyst:{name:`Disputes analyst`,station:`disputes`,salaryBasePence:45e3,salaryPerSkillPence:15e3,capacityBase:4,capacityPerSkill:2},settlementAnalyst:{name:`Settlement and reconciliation analyst`,station:`settlement`,salaryBasePence:45e3,salaryPerSkillPence:15e3,capacityBase:1,capacityPerSkill:1},underwriter:{name:`Underwriter`,station:`applications`,salaryBasePence:5e4,salaryPerSkillPence:2e4,capacityBase:2,capacityPerSkill:1}}},work:{maxRules:8,maxConditions:3,slipBaseBps:800,slipPerSkillBps:150,overloadSlipBps:2e3,maxSlipBps:5e3,judgementBaseBps:3e3,judgementPerSkillBps:600,fightFromBps:5e3,settlementRunMinute:960},incidents:{coachCostPence:3e4,coachDays:2,firstMistakeChargebackDays:1},onboarding:{firstApplicationDay:2,everyDays:2,openDays:3,maxMerchants:8,typeWeights:{cafe:2,electronics:1,subscriptions:2},unsoundBps:{cafe:1500,electronics:4e3,subscriptions:3e3},unsoundRateMultipleBps:3e4,newBusinessMonths:12,newBusiness:{soundBps:2e3,unsoundBps:6e3},websiteConcerns:{soundBps:1e3,unsoundBps:5500},directorFlagged:{soundBps:500,unsoundBps:4e3},businessDaysPerMonth:21,onePersonItemsPerDay:30}}),C=1e4;function w(e){return typeof e==`number`&&Number.isSafeInteger(e)}function T(e,t=`amount`){if(!w(e))throw RangeError(`${t} must be a whole number of pence (got ${String(e)})`);return e}function E(e,t,n){if(T(e,`value`),!Number.isSafeInteger(t))throw RangeError(`numerator must be a whole number (got ${t})`);if(!Number.isSafeInteger(n)||n<=0)throw RangeError(`denominator must be a positive whole number (got ${n})`);let r=BigInt(e)*BigInt(t),i=BigInt(n),a=r<0n,o=a?-r:r,s=o/i;return o%i*2n>=i&&(s+=1n),T(Number(a?-s:s),`result`)}function D(e,t){if(!Number.isSafeInteger(t))throw RangeError(`rate must be a whole number of basis points (got ${t})`);return E(e,t,C)}var O=[`cash`,`founderCapital`,`networkSettlement`,`collateral`,`margin`,`interchangeAndSchemeFees`,`chargebackFees`,`chargebackLosses`,`fines`,`salaries`,`coaching`,`founderLoan`,`returnedToCardholders`],k=[`unsettled`,`reserve`],A=/^merchant:([a-z0-9-]{1,32}):(unsettled|reserve)$/;function j(e,t){let n=`merchant:${e}:${t}`;if(!ee(n))throw RangeError(`bad merchant id ${JSON.stringify(e)}`);return n}function ee(e){return typeof e==`string`?O.includes(e)||A.test(e):!1}var M=class extends Error{name=`LedgerError`},N=Object.freeze({currency:`GBP`,postings:Object.freeze([]),nextSeq:1});function te(e){if(e.lines.length<2)throw new M(`a posting needs at least two lines`);if(e.memo.trim()===``)throw new M(`a posting needs a memo`);let t=0n;for(let n of e.lines){if(!ee(n.account))throw new M(`unknown account ${JSON.stringify(n.account)}`);try{T(n.amount,`amount on ${n.account}`)}catch(e){throw new M(e.message)}if(n.amount===0)throw new M(`zero line on ${n.account}`);t+=BigInt(n.amount)}if(t!==0n)throw new M(`posting does not balance: lines sum to ${t} pence`)}function P(e,t){te(t);let n={id:`p${e.nextSeq}`,seq:e.nextSeq,currency:e.currency,day:t.day,minute:t.minute,memo:t.memo,lines:t.lines.map(e=>({account:e.account,amount:e.amount}))};return{ledger:{currency:e.currency,postings:[...e.postings,n],nextSeq:e.nextSeq+1},posting:n}}function F(e,t){let n=0n;for(let r of e.postings)for(let e of r.lines)e.account===t&&(n+=BigInt(e.amount));return ie(n,`balance of ${t}`)}function ne(e){let t=new Map;for(let n of e.postings)for(let e of n.lines)t.set(e.account,(t.get(e.account)??0n)+BigInt(e.amount));let n=new Map;for(let[e,r]of t)n.set(e,ie(r,`balance of ${e}`));return n}var re=BigInt(2**53-1);function ie(e,t){if(e>re||e<-re)throw RangeError(`${t} must be a whole number of pence (got ${e}, beyond the safe range)`);return Number(e)}function ae(e){let t=0n;for(let n of e.postings)for(let e of n.lines)t+=BigInt(e.amount);return t}function oe(e,t,n=2**53-1){let r=new Map;for(let n of e.postings){let e=t(n);if(e===null)continue;let i=r.get(e.key);if(i===void 0)r.set(e.key,{memo:e.memo,postings:[n]});else if(i.postings[0].day!==n.day)throw new M(`fold group ${JSON.stringify(e.key)} spans more than one business day`);else i.postings.push(n)}let i=new Map,a=new Set;for(let{memo:t,postings:o}of r.values()){let r=se(o,n);if(r===null)continue;let s=o[o.length-1],c={id:s.id,seq:s.seq,currency:e.currency,day:s.day,minute:s.minute,memo:t,lines:r};te(c),i.set(s.id,c);for(let e of o)e!==s&&a.add(e.id)}if(i.size===0)return e;let o=[];for(let t of e.postings)a.has(t.id)||o.push(i.get(t.id)??t);return{currency:e.currency,postings:o,nextSeq:e.nextSeq}}function se(e,t){let n=new Map;for(let t of e)for(let e of t.lines)n.set(e.account,(n.get(e.account)??0n)+BigInt(e.amount));let r=BigInt(Math.min(t,2**53-1)),i=[];for(let e of[...n.keys()].sort()){let t=n.get(e);if(t>r||-t>r)return null;t!==0n&&i.push({account:e,amount:Number(t)})}return i.length===0?null:i}var ce=4294967296;function le(e){return typeof e==`number`&&Number.isInteger(e)&&e>=0&&e<ce}function ue(e){let t=e+0x9e3779b9|0;return t=Math.imul(t^t>>>16,0x85ebca6b),t=Math.imul(t^t>>>13,0xc2b2ae35),(t^t>>>16)>>>0}function de(e){if(!le(e))throw RangeError(`seed must be an integer from 0 to 2^32 - 1 (got ${String(e)})`);let t=ue(e),n=ue(t),r=ue(n),i={s:[t,n,r,ue(r)]};for(let e=0;e<12;e++)i=fe(i).rng;return i}function fe(e){let[t,n,r,i]=e.s,a=(t+n|0)+i|0;return i=i+1|0,t=n^n>>>9,n=r+(r<<3)|0,r=r<<21|r>>>11,r=r+a|0,{value:a>>>0,rng:{s:[t>>>0,n>>>0,r>>>0,i>>>0]}}}function pe(e,t){if(!Number.isInteger(t)||t<1||t>ce)throw RangeError(`n must be an integer from 1 to 2^32 (got ${t})`);let n=ce-ce%t,r=e;for(;;){let e=fe(r);if(e.value<n)return{value:e.value%t,rng:e.rng};r=e.rng}}function me(e,t,n){if(!Number.isInteger(t)||!Number.isInteger(n)||n<t)throw RangeError(`need integers with min <= max (got ${t}, ${n})`);let r=pe(e,n-t+1);return{value:t+r.value,rng:r.rng}}function he(e,t){if(!Number.isInteger(t)||t<0||t>1e4)throw RangeError(`bps must be an integer from 0 to 10000 (got ${t})`);let n=pe(e,1e4);return{value:n.value<t,rng:n.rng}}var ge=[`IE`,`FR`,`DE`,`NL`,`ES`,`IT`,`PL`,`RO`,`US`,`BR`,`NG`,`IN`],_e=[`GB`,...ge],ve=[`Bramble`,`Marlow`,`Quillon`,`Juniper`,`Tallowby`,`Embervale`,`Saffronet`,`Wrenfield`,`Cobbleway`,`Larchmere`],ye={cafe:[`Coffee House`,`Espresso Bar`,`Tea Rooms`],electronics:[`Gadget Depot`,`Circuit Store`,`Tech Outlet`],subscriptions:[`Box Club`,`Monthly Crate`,`Parcel Club`]};function be(e,t){let n=pe(e,t.length);return{value:t[n.value],rng:n.rng}}function xe(e,t,n){let r=ye[t],i=[];for(let e of ve)for(let t of r)n.has(`${e} ${t}`)||i.push(`${e} ${t}`);if(i.length===0)throw RangeError(`no free merchant name left for type ${t}`);return be(e,i)}function Se(e,t){return be(e,_e.filter(e=>e!==t))}function I(e){return be(e,ge)}function Ce(e){let t=pe(e,1e4);return{value:String(t.value).padStart(4,`0`),rng:t.rng}}var we=[`Ada`,`Bilal`,`Cerys`,`Dev`,`Elif`,`Femi`,`Greta`,`Hamish`,`Ines`,`Jonah`,`Kiran`,`Lowri`,`Mateo`,`Niamh`,`Oskar`,`Priya`],Te=[`Ashcombe`,`Brindlow`,`Carrowmere`,`Dunholt`,`Elsworth`,`Fenwray`,`Gallowfield`,`Hartlebury`,`Ivelton`,`Kestrow`,`Lanyard`,`Morrowby`];function L(e,t){let n=[];for(let e of we)for(let r of Te)t.has(`${e} ${r}`)||n.push(`${e} ${r}`);if(n.length===0)throw RangeError(`no free person name left`);return be(e,n)}var Ee=Object.freeze({day:1,msIntoDay:0});function R(e,t){let n=t.cutoffMinute-t.openMinute;return t.openMinute+Math.floor(e.msIntoDay*n/t.realMsPerBusinessDay)}function z(e,t){return t.realMsPerBusinessDay-e.msIntoDay}function De(e,t,n){if(!Number.isSafeInteger(t)||t<0)throw RangeError(`elapsed time must be whole milliseconds, 0 or more (got ${t})`);if(t>30*n.realMsPerBusinessDay)throw RangeError(`elapsed time must be at most 30 business days (got ${t} ms)`);let r=[],{day:i,msIntoDay:a}=e,o=t;for(;o>=n.realMsPerBusinessDay-a;)o-=n.realMsPerBusinessDay-a,r.push({type:`dayEnded`,day:i}),i+=1,a=0,r.push({type:`dayStarted`,day:i});return a+=o,r.length===0&&t===0?{clock:e,events:r}:{clock:{day:i,msIntoDay:a},events:r}}var Oe=Object.freeze({holds:Object.freeze([]),uses:Object.freeze([]),changes:Object.freeze([]),nextHoldSeq:1});function ke(e,t){return 0-F(e,j(t,`reserve`))}function Ae(e,t,n){for(let[r,i]of[[`total`,e],[`unsettled`,t],[`reserve`,n]])if(!Number.isSafeInteger(i)||i<0)throw RangeError(`${r} must be a whole number of pence, 0 or more (got ${i})`);let r=Math.min(e,t),i=Math.min(e-r,n);return{fromUnsettled:r,fromReserve:i,fromCash:e-r-i}}function je(e,t){let n=0;for(let r of e.uses)r.holdId===t.id&&(n+=r.amount);return t.amount-n}function Me(e,t,n,r,i){if(n===0)return e;if(!(n>0))throw RangeError(`a reserve use must be above zero (got ${n})`);let a=n,o=[];for(let n of e.reserves.holds){if(a===0)break;if(n.merchantId!==t||n.releasedDay!==null)continue;let s=Math.min(a,je(e.reserves,n));s<=0||(o.push({holdId:n.id,merchantId:t,chargebackId:r,amount:s,day:i}),a-=s)}if(a>0)throw RangeError(`the reserve held from ${t} cannot cover ${n}`);return{...e,reserves:{...e.reserves,uses:[...e.reserves.uses,...o]}}}function Ne(e,t,n,r){return t<=0?0:e.kind===`rolling`?D(t,e.bps):Math.min(D(t,r.fixedHoldBps),Math.max(0,e.targetPence-n))}function Pe(e,t,n){return t.failedDay===null?e.releaseDay===null?t.leftDay===null?null:t.leftDay+n.fixedReleaseAfterDays:e.releaseDay:t.failedDay+n.failedReleaseAfterDays}function Fe(e,t,n,r,i,a){if(!(n>0))throw RangeError(`a reserve hold must be above zero (got ${n})`);let{ledger:o,posting:s}=P(e.ledger,{day:r.day,minute:r.minute,memo:`Reserve hold from ${t.name}'s payout, batch ${r.batchId}`,lines:[{account:j(t.id,`unsettled`),amount:n},{account:j(t.id,`reserve`),amount:-n}]}),c=t.reserve.kind,l={id:`hold-${e.reserves.nextHoldSeq}`,merchantId:t.id,kind:c,amount:n,batchId:r.batchId,takenDay:r.day,postingId:s.id,releaseDay:c===`rolling`?r.day+i.reserves.rollingHoldDays:null,releasedDay:null,releasePostingId:null};return a.push({type:`reserveHeld`,holdId:l.id,merchantId:t.id,amount:n,batchId:r.batchId,releaseDay:l.releaseDay,postingId:s.id}),{...e,ledger:o,reserves:{...e.reserves,holds:[...e.reserves.holds,l],nextHoldSeq:e.reserves.nextHoldSeq+1}}}function Ie(e,t){return t.failedDay!==null||e.releaseDay===null}function Le(e){let t=new Set;for(let n of e.disputes.items)(n.status===`open`||n.status===`fighting`)&&t.add(n.merchantId);return t}function Re(e,t,n){let r=[],i=new Map(e.merchants.map(e=>[e.id,e])),a=Le(e),o=e.ledger,s=!1,c=e.reserves.holds.map(c=>{if(c.releasedDay!==null)return c;let l=i.get(c.merchantId);if(l===void 0)throw RangeError(`hold ${c.id} is for unknown merchant ${c.merchantId}`);let u=Pe(c,l,n.reserves);if(u===null||u>t||a.has(l.id)&&Ie(c,l))return c;let d=je(e.reserves,c);if(d===0)return c;let f=P(o,{day:t,minute:n.clock.openMinute,memo:`Reserve release to ${l.name}: hold ${c.id} from day ${c.takenDay}`,lines:[{account:j(l.id,`reserve`),amount:d},{account:`cash`,amount:-d}]});return o=f.ledger,s=!0,r.push({type:`reserveReleased`,holdId:c.id,merchantId:l.id,amount:d,postingId:f.posting.id}),{...c,releasedDay:t,releasePostingId:f.posting.id}});return s?{state:{...e,ledger:o,reserves:{...e.reserves,holds:c}},events:r}:{state:e,events:r}}function ze(e){if(typeof e!=`object`||!e)return!1;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function Be(e,t){if(!ze(e))return`reserve must be a setting`;if(e.kind===`rolling`){if(Object.keys(e).length!==2||!Object.hasOwn(e,`bps`))return`a rolling reserve takes only a share in basis points`;let n=e.bps;return!Number.isSafeInteger(n)||n<0||n>t.maxRollingBps?`a rolling reserve's share must be a whole number of basis points from 0 to ${t.maxRollingBps}`:{kind:`rolling`,bps:n}}if(e.kind===`fixed`){if(Object.keys(e).length!==2||!Object.hasOwn(e,`targetPence`))return`a fixed reserve takes only a target in pence`;let n=e.targetPence;return!Number.isSafeInteger(n)||n<=0||n>t.maxFixedTargetPence?`a fixed reserve's target must be a whole number of pence from 1 to ${t.maxFixedTargetPence}`:{kind:`fixed`,targetPence:n}}return`reserve kind must be rolling or fixed`}function Ve(e,t){return e.kind===`rolling`?t.kind===`rolling`&&e.bps===t.bps:t.kind===`fixed`&&e.targetPence===t.targetPence}function He(e,t,n){if(typeof t!=`string`||t.length===0||t.length>32)return`merchant id must be 1 to 32 characters`;let r=e.merchants.find(e=>e.id===t);return r===void 0?`no merchant ${t}`:r.status===`active`?Ve(r.reserve,n)?`${r.name}'s reserve is already set so`:null:`${r.name} has ${r.status}`}function Ue(e,t,n,r){let i=He(e,t,n);if(i!==null)throw RangeError(i);let a=e.merchants.find(e=>e.id===t),o={merchantId:t,day:e.clock.day,minute:R(e.clock,r.clock),from:a.reserve,to:n};return{state:{...e,merchants:e.merchants.map(e=>e.id===t?{...e,reserve:n}:e),reserves:{...e.reserves,changes:[...e.reserves.changes,o]}},events:[{type:`reserveChanged`,merchantId:t,from:a.reserve,to:n}]}}function We(e,t){return e.reserves.changes.filter(e=>e.merchantId===t).length}function Ge(e,t){return e.types[t]}function Ke(e,t){return me(e,t.minBps,t.maxBps)}function qe(e,t,n){let r=Ge(t,n.type),i=e,a=xe(i,n.type,n.takenNames);i=a.rng;let o=me(i,t.monthsTrading.min,t.monthsTrading.max);i=o.rng;let s=Ke(i,r.fraudBps);i=s.rng;let c=Ke(i,r.disputeBps);i=c.rng;let l=Ke(i,r.refundBps);i=l.rng;let u=Ke(i,r.failureBps);return i=u.rng,{merchant:{id:n.id,name:a.value,type:n.type,monthsTrading:o.value,firstPaymentDay:n.firstPaymentDay,satisfaction:t.satisfactionStart,status:`active`,leftDay:null,failedDay:null,reserve:n.reserve,profile:{fraudBps:s.value,disputeBps:c.value,refundBps:l.value,failureBps:u.value}},rng:i}}function Je(e,t,n){let r=[],i=new Set,a=e;for(let e of h)for(let o=0;o<t.types[e].startingCount;o++){let o=qe(a,t,{id:`m${r.length+1}`,type:e,firstPaymentDay:1,takenNames:i,reserve:n.starting[e]});a=o.rng,i.add(o.merchant.name),r.push(o.merchant)}return{merchants:r,rng:a}}function Ye(e,t){let n=Math.min(100,Math.max(0,e.satisfaction+t));return n===e.satisfaction?e:{...e,satisfaction:n}}function Xe(e,t,n){let r=[],i=e.merchantRng,a=n.merchants.leaveBelowSatisfaction,o=e.merchants.map(o=>{if(o.status!==`active`||o.firstPaymentDay>t)return o;let s=he(i,o.profile.failureBps);if(i=s.rng,s.value){let i=0-F(e.ledger,j(o.id,`unsettled`));return r.push({type:`merchantFailed`,merchantId:o.id,day:t,withheld:Math.max(0,i),reserveHeld:ke(e.ledger,o.id),reserveReleaseDay:t+n.reserves.failedReleaseAfterDays}),{...o,status:`failed`,failedDay:t}}return o.satisfaction<a?(r.push({type:`merchantLeft`,merchantId:o.id,day:t,satisfaction:o.satisfaction,threshold:a}),{...o,status:`left`,leftDay:t}):o});return r.length===0&&i===e.merchantRng?{state:e,events:r}:{state:{...e,merchantRng:i,merchants:r.length===0?e.merchants:o},events:r}}var Ze=e=>de((e^0x6a09e667)>>>0);function Qe(e,t,n){return{rng:Ze(e),enabled:t,applications:[],nextDay:n.onboarding.firstApplicationDay,nextId:1}}function $e(e){return e.onboarding??{rng:Ze(e.seed),enabled:!0,applications:[],nextDay:1,nextId:1}}function et(e){return $e(e).applications.filter(e=>e.status===`pending`)}function tt(e,t){return $e(e).applications.find(e=>e.id===t)}function nt(e,t){return Math.min(1e4,E(e,t.onboarding.unsoundRateMultipleBps,1e4))}function rt(e,t){let n=e.profile;return e.truth.sound?n:{fraudBps:nt(n.fraudBps,t),disputeBps:nt(n.disputeBps,t),refundBps:n.refundBps,failureBps:nt(n.failureBps,t)}}function it(e,t){let n=t.merchants.types[e];return n.paymentsPerDay*n.averageTicketPence*t.onboarding.businessDaysPerMonth}function at(e){return e.merchants.filter(e=>e.status===`active`).length+et(e).length}function ot(e,t,n){return he(e,t?n.soundBps:n.unsoundBps)}function st(e,t){return ve.some(n=>ye[e].some(e=>!t.has(`${n} ${e}`)))}function ct(e,t,n){let r=n.onboarding,i=new Set([...e.merchants.map(e=>e.name),...et(e).map(e=>e.name)]),a=h.filter(e=>r.typeWeights[e]>0&&st(e,i)),o=a.reduce((e,t)=>e+r.typeWeights[t],0);if(o===0)return null;let s=$e(e).rng,c=pe(s,o);s=c.rng;let l=c.value,u=a.find(e=>(l-=r.typeWeights[e])<0),d=he(s,r.unsoundBps[u]);s=d.rng;let f=!d.value,p=ot(s,f,r.newBusiness);s=p.rng;let m=n.merchants.monthsTrading,g=p.value?{min:m.min,max:r.newBusinessMonths-1}:{min:r.newBusinessMonths,max:m.max},_=me(s,g.min,g.max);s=_.rng;let v=ot(s,f,r.websiteConcerns);s=v.rng;let y=ot(s,f,r.directorFlagged);s=y.rng;let b=qe(s,n.merchants,{id:`applicant`,type:u,firstPaymentDay:t+1,takenNames:i,reserve:n.reserves.starting[u]});s=b.rng;let x=n.merchants.types[u];return{application:{id:`app-${$e(e).nextId}`,name:b.merchant.name,type:u,arrivedDay:t,expiresDay:t+r.openDays,signals:{monthsTrading:_.value,websiteCheck:v.value?`concerns`:`consistent`,directorCheck:y.value?`flagged`:`clear`,expectedMonthlyVolumePence:it(u,n),averageTicketPence:x.averageTicketPence},truth:{sound:f},profile:b.merchant.profile,status:`pending`,decision:null},rng:s}}function lt(e,t){let n=$e(e);return{...e,onboarding:{...n,applications:n.applications.map(e=>e.id===t.id?t:e)}}}function ut(e,t){if(typeof t!=`string`)return`application id must be text`;let n=tt(e,t);return n===void 0?`no application ${t.slice(0,32)}`:n.status===`pending`?null:`application ${n.id} is already ${n.status}`}function dt(e,t,n,r,i){let a=ut(e,t);if(a!==null)throw RangeError(a);let o=tt(e,t),s=e.clock.day,c={id:`m${e.merchants.length+1}`,name:o.name,type:o.type,monthsTrading:o.signals.monthsTrading,firstPaymentDay:s+1,satisfaction:i.merchants.satisfactionStart,status:`active`,leftDay:null,failedDay:null,reserve:n,profile:rt(o,i)},l={day:s,minute:R(e.clock,i.clock),by:r,action:`approve`,reserve:n,merchantId:c.id};return{state:lt({...e,merchants:[...e.merchants,c]},{...o,status:`approved`,decision:l}),events:[{type:`applicationApproved`,applicationId:t,merchantId:c.id,by:r,firstPaymentDay:c.firstPaymentDay}]}}function ft(e,t,n,r){let i=ut(e,t);if(i!==null)throw RangeError(i);let a=tt(e,t),o={day:e.clock.day,minute:R(e.clock,r.clock),by:n,action:`decline`,reserve:null,merchantId:null};return{state:lt(e,{...a,status:`declined`,decision:o}),events:[{type:`applicationDeclined`,applicationId:t,by:n}]}}function pt(e,t,n){return dt(e,t.id,n.reserves.starting[t.type],`preApproved`,n)}function mt(e,t,n){let r=$e(e);if(t<r.nextDay)return{state:e,events:[]};let i=t+n.onboarding.everyDays;if(at(e)>=n.onboarding.maxMerchants)return{state:{...e,onboarding:{...r,nextDay:i}},events:[]};let a=ct(e,t,n);if(a===null)return{state:{...e,onboarding:{...r,nextDay:i}},events:[]};let o={...e,onboarding:{...r,rng:a.rng,nextDay:i,nextId:r.nextId+1,applications:[...r.applications,a.application]}},s=[{type:`applicationArrived`,applicationId:a.application.id,day:t}];if(r.enabled)return{state:o,events:s};let c=pt(o,a.application,n);return{state:c.state,events:[...s,...c.events]}}function ht(e,t){let n=[],r=$e(e),i=r.applications.map(e=>e.status!==`pending`||e.expiresDay>t?e:(n.push({type:`applicationWithdrawn`,applicationId:e.id,day:t}),{...e,status:`withdrawn`}));return n.length===0?{state:e,events:n}:{state:{...e,onboarding:{...r,applications:i}},events:n}}function gt(e,t,n){let r=$e(e);if(r.enabled===t)return{state:e,events:[]};let i={...e,onboarding:{...r,enabled:t}},a=[];if(!t)for(let e of et(i)){let t=pt(i,e,n);i=t.state,a.push(...t.events)}return{state:i,events:a}}function _t(e,t){return t!==`applications`||$e(e).enabled}function vt(e,t,n){return _t(e,n.staff.roles[t].station)}var yt=[`reviewPayment`,`respondChargeback`,`runSettlement`];function bt(e){return{rng:de((e^0x5be0cd19)>>>0),jobs:{reviewPayment:!1,respondChargeback:!1,runSettlement:!1},unlocked:null,prompt:!1,candidates:[],members:[],former:[],nextId:1}}function xt(e){return e.staff.members.length>0||e.staff.former.length>0}function St(e,t,n){let r=n.staff.roles[e];return{salaryPence:r.salaryBasePence+r.salaryPerSkillPence*(t-1),capacity:r.capacityBase+r.capacityPerSkill*(t-1)}}function Ct(e,t){return new Set([...e.members.map(e=>e.name),...e.candidates.filter(e=>e.role!==t).map(e=>e.name)])}function wt(e,t,n){let r=n.staff,i=Ct(e,t),a=e.rng,o=e.nextId,s=me(a,r.candidatesPerRole.min,r.candidatesPerRole.max);a=s.rng;let c=[];for(let e=0;e<s.value;e++){let e=L(a,i),s=me(e.rng,1,r.maxSkill),l=me(s.rng,-r.salaryNoisePence,r.salaryNoisePence);a=l.rng,i.add(e.value);let u=St(t,s.value,n);c.push({id:`staff-${o++}`,role:t,name:e.value,skill:s.value,salaryPence:u.salaryPence+l.value,capacity:u.capacity})}let l=e.candidates.filter(e=>e.role!==t);return{...e,rng:a,nextId:o,candidates:[...l,...c]}}function Tt(e,t,n,r){if(e.staff.unlocked!==null)return{state:e,events:[]};let i={...e.staff,unlocked:{...t,why:n},prompt:!xt(e)};for(let t of b)vt(e,t,r)&&(i=wt(i,t,r));return{state:{...e,staff:i},events:[{type:`hiringUnlocked`,why:n,...t}]}}function Et(e,t,n,r){let i=e.staff.jobs[t]?e.staff.jobs:{...e.staff.jobs,[t]:!0},a=i===e.staff.jobs?e:{...e,staff:{...e.staff,jobs:i}};return yt.every(e=>i[e])?Tt(a,n,`coreJobs`,r):{state:a,events:[]}}function Dt(e,t,n){return t<n.staff.unlockByDay?{state:e,events:[]}:Tt(e,{day:t,minute:n.clock.cutoffMinute},`dayEnd`,n)}function Ot(e,t,n){if(typeof t!=`string`)return`candidate id must be text`;if(e.staff.unlocked===null)return`hiring has not unlocked yet`;let r=e.staff.candidates.find(e=>e.id===t);return r===void 0?`no candidate ${t}`:vt(e,r.role,n)?null:`the ${n.staff.roles[r.role].name} role has no queue: merchants arrive pre-approved`}function kt(e,t,n,r){let i=Ot(e,t,r);if(i!==null)throw RangeError(i);let a=e.staff.candidates.find(e=>e.id===t),o={...a,hiredDay:n.day,hiredMinute:n.minute},s=wt({...e.staff,prompt:!1,members:[...e.staff.members,o]},a.role,r);return{state:{...e,staff:s},events:[{type:`staffHired`,staffId:o.id,role:o.role,salaryPence:o.salaryPence}]}}function At(e){if(!e.staff.prompt)throw RangeError(`no hiring prompt is showing`);return{state:{...e,staff:{...e.staff,prompt:!1}},events:[{type:`hirePromptDismissed`}]}}var jt=Object.freeze({assessments:Object.freeze([]),reviews:Object.freeze([]),founderLoans:Object.freeze([]),deferredTermination:null,runEnd:null}),Mt=e=>y.indexOf(e),Nt=(e,t)=>Mt(e)>=Mt(t)?e:t;function Pt(e,t){if(!Number.isSafeInteger(e)||e<1)throw RangeError(`day must be a whole number from 1 (got ${e})`);return Ft(Math.floor((e-1)/t.monitoringPeriodDays)+1,t)}function Ft(e,t){let n=t.monitoringPeriodDays;return{period:e,fromDay:(e-1)*n+1,toDay:e*n}}function It(e,t,n){if(e<n.minChargebacks)return`standard`;let r=n=>e*C>=n*t;return r(n.excessiveBps)?`excessive`:r(n.earlyWarningBps)?`earlyWarning`:`standard`}function Lt(e,t,n){let r=e=>e>=t.fromDay&&e<=t.toDay,i=0;for(let t of e.disputes.items)r(t.arrivedDay)&&(i+=1);let a=0;for(let t of e.settlement.batches)r(t.day)&&(a+=t.paymentIds.length);return{...t,chargebacks:i,settled:a,ratioBps:a===0?null:E(i,C,a),applies:i>=n.bank.minChargebacks,band:It(i,a,n.bank)}}function Rt(e,t){return Lt(e,Pt(e.clock.day,t.bank),t)}function zt(e){return F(e.ledger,`collateral`)}function Bt(e,t){let n=t.bank,r=e.clock.day,i=Math.max(1,r-n.collateralVolumeDays+1),a=0;for(let t of e.settlement.batches)if(!(t.day<i||t.day>r))for(let e of t.merchants)a+=e.gross;let o=Rt(e,t).band,s=e.bank.reviews[e.bank.reviews.length-1],c=s===void 0?`standard`:s.band,l=Nt(o,c),u=n.collateralBps[l],d=D(a,u);return{fromDay:i,toDay:r,volume:a,ratioBand:o,reviewBand:c,band:l,bps:u,byVolume:d,minimum:n.collateralMinPence,required:Math.max(d,n.collateralMinPence)}}function Vt(e,t){if(e===void 0)return[{kind:`first`}];let n=[];return Mt(t.band)>Mt(e.band)&&n.push({kind:`band`,from:e.band,to:t.band,source:t.reviewBand===t.band&&Mt(t.reviewBand)>Mt(t.ratioBand)?`review`:`ratio`}),t.volume>e.volume&&n.push({kind:`volume`,from:e.volume,to:t.volume}),n}function Ht(e,t,n,r){let i=Bt(e,r),a=zt(e),o=Math.max(0,i.required-a),s=e.bank.assessments[e.bank.assessments.length-1],c=o>0?Vt(s,i):[],l=`Collateral top-up to the sponsor bank at ${t}`,u=e=>({...i,...n,batchId:t,heldBefore:a,topUp:o,postingId:e,reasons:c});if(o===0)return{state:$t(e,{assessments:[...e.bank.assessments,u(null)]}),events:[]};let d=Yt(e,o,n,l);e=d.state;let f=F(e.ledger,`cash`);if(f<o)return Zt($t(e,{assessments:[...e.bank.assessments,u(null)]}),`cashShortfall`,n,{what:`collateral`,memo:l,amount:o,cashBefore:f,postingId:null},null);let p=P(e.ledger,{...n,memo:l,lines:[{account:`collateral`,amount:o},{account:`cash`,amount:-o}]});return{state:$t({...e,ledger:p.ledger},{assessments:[...e.bank.assessments,u(p.posting.id)]}),events:[...d.events,{type:`collateralToppedUp`,batchId:t,required:i.required,heldBefore:a,amount:o,postingId:p.posting.id,reasons:c}]}}function Ut(e,t,n){return e===`standard`?`pass`:e===`earlyWarning`?`warning`:t>=n.terminateAfterExcessive?`termination`:`fine`}function Wt(e,t,n){let r=n.bank,i=Pt(t,r);if(i.toDay!==t)return{state:e,events:[]};let a=Lt(e,i,n),o=e.bank.reviews[e.bank.reviews.length-1],s=a.band===`excessive`?(o?.excessiveInARow??0)+1:0,c=Ut(a.band,s,r),l=xt(e),u=e.bank.deferredTermination,d=l&&u!==null&&c!==`pass`&&c!==`termination`,f=c===`termination`&&!l?`terminationDeferred`:d?`termination`:c,p=d?u:null,m=f===`pass`?null:f===`terminationDeferred`?u??i.period:u,h=n.clock.cutoffMinute,g={earlyWarningBps:r.earlyWarningBps,excessiveBps:r.excessiveBps,minChargebacks:r.minChargebacks,terminateAfterExcessive:r.terminateAfterExcessive},_=f===`fine`?r.finePence:0,v=e=>({...a,day:t,minute:h,outcome:f,excessiveInARow:s,thresholds:g,fine:_,finePostingId:e,deferredFrom:p});e=$t(e,{deferredTermination:m});let y=e=>({type:`bankReviewed`,period:e.period,outcome:f,chargebacks:e.chargebacks,settled:e.settled,ratioBps:e.ratioBps,band:e.band,fine:_,postingId:e.finePostingId}),b={day:t,minute:h};if(f===`termination`){let t=v(null),n=Zt($t(e,{reviews:[...e.bank.reviews,t]}),`terminated`,b,null,t.period);return{state:n.state,events:[y(t),...n.events]}}if(_===0){let t=v(null);return{state:$t(e,{reviews:[...e.bank.reviews,t]}),events:[y(t)]}}let x=`Sponsor bank fine for monitoring period ${i.period}: chargeback ratio excessive`,S=Yt(e,_,b,x);e=S.state;let C=F(e.ledger,`cash`);if(C<_){let t=v(null),n=Zt($t(e,{reviews:[...e.bank.reviews,t]}),`cashShortfall`,b,{what:`fine`,memo:x,amount:_,cashBefore:C,postingId:null},null);return{state:n.state,events:[y(t),...n.events]}}let w=P(e.ledger,{...b,memo:x,lines:[{account:`fines`,amount:_},{account:`cash`,amount:-_}]}),T=v(w.posting.id);return{state:$t({...e,ledger:w.ledger},{reviews:[...e.bank.reviews,T]}),events:[...S.events,y(T)]}}var Gt=e=>{let t=0;for(let n of e.lines)n.account===`cash`&&(t+=n.amount);return t};function Kt(e){let t=new Map;for(let n of e.settlement.batches)for(let e of n.merchants)e.postingId!==null&&t.set(e.postingId,n.id);let n=[],r,i=0;for(let a of e.ledger.postings){let e=Gt(a),o=t.get(a.id);if(o===void 0&&e===0)continue;let s={postingId:a.id,seq:a.seq,day:a.day,minute:a.minute,memo:a.memo,change:e};if(o!==void 0&&o===r){i+=1;let t=n[n.length-1];n[n.length-1]={...s,memo:`Settlement ${o}: ${i} merchant lines netted`,change:t.change+e}}else r=o,i=1,n.push(s)}return n}function qt(e,t){if(t.bank.runEnd!==null||t===e)return{state:t,events:[]};if(!xt(t))return Xt(e,t);let n=e.ledger.nextSeq,r=0,i=null;for(let e of Kt(t)){if(r>=0&&r+e.change<0){let a={what:`posting`,memo:e.memo,amount:-e.change,cashBefore:r,postingId:e.postingId},o={day:e.day,minute:e.minute};if(e.seq>=n)return Zt(t,`cashShortfall`,o,a,null);i={debit:a,at:o}}r+=e.change}return r<0&&i!==null?Zt(t,`cashShortfall`,i.at,i.debit,null):{state:t,events:[]}}function Jt(e,t,n,r){if(xt(e))throw RangeError(`the founder lends only before the first hire`);let i=P(e.ledger,{...n,memo:`Founder loan to cover ${r}`,lines:[{account:`cash`,amount:t},{account:`founderLoan`,amount:-t}]}),a={...n,amount:t,postingId:i.posting.id,covers:r};return{state:$t({...e,ledger:i.ledger},{founderLoans:[...e.bank.founderLoans,a]}),events:[{type:`founderLoanDrawn`,amount:t,postingId:i.posting.id}]}}function Yt(e,t,n,r){let i=t-F(e.ledger,`cash`);return i<=0||xt(e)?{state:e,events:[]}:Jt(e,i,n,`“${r}”`)}function Xt(e,t){let n=F(t.ledger,`cash`);if(n>=0)return{state:t,events:[]};let r=0,i;for(let n of Kt(t))i===void 0&&n.seq>=e.ledger.nextSeq&&r>=0&&r+n.change<0&&(i=n),r+=n.change;let a=i??Kt(t)[Kt(t).length-1];return Jt(t,-n,{day:a.day,minute:a.minute},`“${a.memo}”`)}function Zt(e,t,n,r,i){if(e.bank.runEnd!==null)throw RangeError(`the run has already ended`);if(!xt(e))throw RangeError(`the run cannot end before the first hire`);return{state:$t(e,{runEnd:{...n,cause:t,debit:r,period:i,chain:Qt(e,t,n,r)}}),events:[{type:`runEnded`,cause:t,...n}]}}function Qt(e,t,n,r){let i=e=>({kind:`review`,period:e.period,day:e.day,minute:e.minute});if(t===`terminated`){let t=e.bank.reviews,n=t.length;for(;n>0&&t[n-1].outcome!==`pass`;)--n;return t.slice(n).map(i).slice(-20)}let a=Math.max(1,n.day-1),o=[],s=0;for(let t of Kt(e))s+=t.change,t.day<a||t.change>=0||o.push({kind:`posting`,postingId:t.postingId,day:t.day,minute:t.minute,memo:t.memo,cashChange:t.change,cashAfter:s});for(let t of e.bank.reviews){if(t.day<a||t.outcome===`pass`)continue;let e=o.findIndex(e=>e.day>t.day||e.day===t.day&&e.minute>t.minute||e.kind===`posting`&&e.postingId===t.finePostingId);o.splice(e===-1?o.length:e,0,i(t))}return r!==null&&r.postingId===null&&o.push({kind:`uncovered`,...n,debit:r}),o.slice(-20)}function $t(e,t){return{...e,bank:{...e.bank,...t}}}var en=`A refund is the merchant choosing to give a customer their money back. It comes out of the merchant’s own funds and goes back to the cardholder in the next settlement batch, with no chargeback fee, and it does not count towards your chargeback ratio. A chargeback is the cardholder’s bank taking the money back: it costs a fee, counts towards the ratio, and if it is lost it is recovered from the merchant’s unsettled funds, then its reserve, and only then from your cash.`;function tn(e){return{rng:de((e^0xbb67ae85)>>>0),scheduled:[],items:[],nextSeq:1}}function nn(e,t,n){if(t.status!==`captured`||t.decision===null)throw RangeError(`payment ${t.id} is not captured`);if(t.truth.fraudulent||t.truth.disputed)return e;let r=e.merchants.find(e=>e.id===t.merchantId);if(r===void 0)throw RangeError(`no merchant ${t.merchantId}`);let i=he(e.refunds.rng,r.profile.refundBps);if(!i.value)return{...e,refunds:{...e.refunds,rng:i.rng}};let a=me(i.rng,n.refunds.delayDays.min,n.refunds.delayDays.max);if(a.value<1)throw RangeError(`refund delay ${a.value} is the day of approval`);let o=t.decision.day,s={paymentId:t.id,approvedDay:o,refundDay:o+a.value};return{...e,refunds:{...e.refunds,rng:a.rng,scheduled:[...e.refunds.scheduled,s]}}}function rn(e,t,n,r){if(t.status!==`captured`)throw RangeError(`payment ${t.id} is not captured`);if(e.refunds.items.some(e=>e.paymentId===t.id))throw RangeError(`payment ${t.id} is already refunded`);if(e.disputes.items.some(e=>e.paymentId===t.id))throw RangeError(`payment ${t.id} is already charged back`);let i=e.merchants.find(e=>e.id===t.merchantId),a=t.signals.amount,o=`refund-${e.refunds.nextSeq}`,{ledger:s,posting:c}=P(e.ledger,{...n,memo:`Refund ${o} of ${t.id} by ${i.name}: back to the cardholder in the next settlement, no fee`,lines:[{account:j(i.id,`unsettled`),amount:a},{account:`networkSettlement`,amount:-a}]}),l={id:o,paymentId:t.id,merchantId:i.id,amount:a,...n,postingId:c.id,batchId:null};return r.push({type:`refundMade`,refundId:o,paymentId:t.id,merchantId:i.id,amount:a,postingId:c.id}),{...e,ledger:s,refunds:{...e.refunds,items:[...e.refunds.items,l],nextSeq:e.refunds.nextSeq+1}}}function an(e,t,n){let r=e.refunds.scheduled.filter(e=>e.refundDay<=t);if(r.length===0)return{state:e,events:[]};let i=[],a={...e,refunds:{...e.refunds,scheduled:e.refunds.scheduled.filter(e=>e.refundDay>t)}};for(let e of r){let r=a.payments.items.find(t=>t.id===e.paymentId);if(r===void 0)throw RangeError(`no payment ${e.paymentId}`);a.merchants.find(e=>e.id===r.merchantId)?.status!==`failed`&&(a=rn(a,r,{day:t,minute:n.clock.openMinute},i))}return{state:a,events:i}}function on(e,t){return e.refunds.items.filter(e=>e.merchantId===t&&e.batchId===null)}var sn=Object.freeze({batches:Object.freeze([]),missed:Object.freeze([]),lastRunDay:null,nextBatchSeq:1});function cn(e){let t=new Set;for(let n of e.settlement.batches)for(let e of n.paymentIds)t.add(e);let n=e.payments.items.filter(e=>e.status===`captured`&&!t.has(e.id)),r=e=>Number((e.capturePostingId??`p0`).slice(1));return n.sort((e,t)=>r(e)-r(t))}var ln={refunds:0,recoveries:0,carried:0};function un(e,t,n,r,i=ln){let a=t.reduce((e,t)=>e+t.signals.amount,0),o=D(a,Ge(r.merchants,e.type).mscBps),s=D(a,r.payments.interchangeAndSchemeBps),{refunds:c,recoveries:l,carried:u}=i,d=u+a-c-l-o,f=e.status===`failed`,p=f?0:Ne(e.reserve,d,n,r.reserves);return{merchantId:e.id,captures:t.length,gross:a,msc:o,interchange:s,margin:o-s,refunds:c,recoveries:l,carried:u,reserveHold:p,payout:f?0:Math.max(0,d-p)}}function dn(e,t){let n=[];for(let r of e.settlement.batches)if(r.paidDay===null)for(let e of r.merchants)e.merchantId===t&&e.payout-e.recovered>0&&n.push({batchId:r.id,amount:e.payout-e.recovered});return n}function fn(e,t){return e.disputes.items.filter(e=>e.merchantId===t&&e.recovery!==null&&e.recovery.fromNextBatch>0&&e.recovery.batchId===null)}function pn(e,t,n){let r=e.merchants.find(e=>e.id===t);if(r===void 0)throw RangeError(`no merchant ${t}`);let i=0-F(e.ledger,j(t,`unsettled`)),a=dn(e,t).reduce((e,t)=>e+t.amount,0),o=D(cn(e).filter(e=>e.merchantId===t).reduce((e,t)=>e+t.signals.amount,0),Ge(n.merchants,r.type).mscBps),s=Math.max(0,i-a-o);return{payouts:a,nextBatch:s,total:a+s}}function mn(e,t,n,r){let i=pn(e,t,r);if(!(n>=0)||n>i.total)throw RangeError(`${t}'s unsettled funds cannot cover ${n}`);let a=Math.min(n,i.payouts),o=a;if(a===0)return{state:e,fromPayouts:0,fromNextBatch:n};let s=e.settlement.batches.map(e=>{if(e.paidDay!==null||a===0)return e;let n=!1,r=e.merchants.map(e=>{if(e.merchantId!==t||a===0)return e;let r=Math.min(a,e.payout-e.recovered);return r<=0?e:(a-=r,n=!0,{...e,recovered:e.recovered+r})});return n?{...e,merchants:r}:e});return{state:{...e,settlement:{...e.settlement,batches:s}},fromPayouts:o,fromNextBatch:n-o}}function hn(e,t){let n=cn(e),r=[];for(let i of e.merchants){let a=n.filter(e=>e.merchantId===i.id),o=on(e,i.id).reduce((e,t)=>e+t.amount,0),s=fn(e,i.id).reduce((e,t)=>e+(t.recovery?.fromNextBatch??0),0);if(a.length===0&&o===0&&s===0)continue;let c=a.reduce((e,t)=>e+t.signals.amount,0),l=0-F(e.ledger,j(i.id,`unsettled`))-dn(e,i.id).reduce((e,t)=>e+t.amount,0)-c+o+s;r.push(un(i,a,ke(e.ledger,i.id),t,{refunds:o,recoveries:s,carried:l}))}return r}function gn(e){return e.settlement.lastRunDay===e.clock.day?`settlement already ran on day ${e.clock.day}; later captures go in the next business day's batch`:null}var _n=e=>e.filter(e=>e.amount!==0);function vn(e,t,n=`player`){let r=gn(e);if(r!==null)throw RangeError(r);let i=e.clock.day,a=R(e.clock,t.clock),o=`batch-${e.settlement.nextBatchSeq}`,s=cn(e),c=hn(e,t),l=[],u=[],d=e,f=[];for(let e of c){let n=d.merchants.find(t=>t.id===e.merchantId),r=j(n.id,`unsettled`),s=_n([{account:`networkSettlement`,amount:e.refunds-e.gross},{account:`cash`,amount:e.gross-e.interchange-e.refunds},{account:r,amount:e.msc},{account:`margin`,amount:-e.margin}]),c=null;if(s.length>0){let t=P(d.ledger,{day:i,minute:a,memo:`Settlement ${o}: ${n.name}, ${e.captures} capture${e.captures===1?``:`s`}${e.refunds>0?`, ${yn(on(d,n.id).length,`refund`)} netted`:``}`,lines:s});d={...d,ledger:t.ledger},c=t.posting.id}let l=null;e.reserveHold>0&&(d=Fe(d,n,e.reserveHold,{batchId:o,day:i,minute:a},t,u),l=d.reserves.holds[d.reserves.holds.length-1].id),f.push({...e,recovered:0,postingId:c,holdId:l,payoutPostingId:null})}d=bn(d,new Set(c.map(e=>e.merchantId)),o);let p={id:o,day:i,minute:a,by:n,paymentIds:s.map(e=>e.id),merchants:f,payoutDay:i+1,paidDay:null};return l.push({type:`settlementRan`,batchId:o,day:i,payoutDay:p.payoutDay,captures:s.length,payout:f.reduce((e,t)=>e+t.payout,0),margin:f.reduce((e,t)=>e+t.margin,0)}),l.push(...u),d={...d,settlement:{...d.settlement,batches:[...d.settlement.batches,p],lastRunDay:i,nextBatchSeq:d.settlement.nextBatchSeq+1}},{state:d,events:l}}var yn=(e,t)=>`${e} ${t}${e===1?``:`s`}`;function bn(e,t,n){let r=e.refunds.items.map(e=>e.batchId===null&&t.has(e.merchantId)?{...e,batchId:n}:e),i=e.disputes.items.map(e=>e.recovery!==null&&e.recovery.fromNextBatch>0&&e.recovery.batchId===null&&t.has(e.merchantId)?{...e,recovery:{...e.recovery,batchId:n}}:e);return{...e,refunds:{...e.refunds,items:r},disputes:{...e.disputes,items:i}}}function xn(e,t,n){let r=[],i=e.ledger,a=!1,o=e.settlement.batches.map(o=>{if(o.paidDay!==null||o.payoutDay>t)return o;a=!0;let s=o.merchants.map(a=>{let s=a.payout-a.recovered;if(s<=0)return a;let c=e.merchants.find(e=>e.id===a.merchantId);if(c.status===`failed`)return r.push({type:`payoutWithheld`,batchId:o.id,merchantId:c.id,amount:s}),a;let l=P(i,{day:t,minute:n.clock.openMinute,memo:`Payout to ${c.name} for ${o.id}${a.recovered>0?`, less chargeback recoveries`:``}`,lines:[{account:j(c.id,`unsettled`),amount:s},{account:`cash`,amount:-s}]});return i=l.ledger,r.push({type:`payoutPaid`,batchId:o.id,merchantId:c.id,amount:s,postingId:l.posting.id}),{...a,payoutPostingId:l.posting.id}});return{...o,merchants:s,paidDay:t}});return a?{state:{...e,ledger:i,settlement:{...e.settlement,batches:o}},events:r}:{state:e,events:r}}function Sn(e,t,n){if(e.settlement.lastRunDay===t)return{state:e,events:[]};let r=new Set(e.merchants.filter(e=>e.status===`failed`).map(e=>e.id)),i=hn(e,n).filter(e=>e.captures>0&&!r.has(e.merchantId));if(i.length===0)return{state:e,events:[]};let a=[],o=i.map(e=>({merchantId:e.merchantId,payout:e.payout})),s={day:t,merchants:o,total:o.reduce((e,t)=>e+t.payout,0)};a.push({type:`payoutsDelayed`,day:t,earliestPayoutDay:t+2,merchants:o,total:s.total});let c=new Set(o.map(e=>e.merchantId)),l=e.merchants.map(e=>{if(!c.has(e.id))return e;let r=Ye(e,-n.merchants.latePayoutPenalty);return r!==e&&a.push({type:`merchantSatisfactionChanged`,merchantId:e.id,from:e.satisfaction,to:r.satisfaction,cause:`latePayout`,day:t}),r});return{state:{...e,merchants:l,settlement:{...e.settlement,missed:[...e.settlement.missed,s]}},events:a}}var Cn=Object.freeze({fraud:`Fraud: the cardholder says they did not make it`,goodsNotReceived:`Goods not received`,notAsDescribed:`Not as described`,duplicate:`Duplicate processing`,creditNotProcessed:`Credit not processed`}),wn=Object.freeze({threeDsResult:`3-D Secure authentication result`,proofOfDelivery:`Proof of delivery or collection`,productDescription:`Product description and terms shown at checkout`,transactionRecords:`Records showing separate transactions`,refundRecords:`Refund and returns records`,cardholderCorrespondence:`Correspondence with the cardholder`});function Tn(e){return e.charAt(0).toLowerCase()+e.slice(1)}var En=`lost by default: deadline missed`;function Dn(e){return{rng:de((e^0x6a09e667)>>>0),scheduled:[],items:[],nextSeq:1}}function On(e,t,n){let r=n.baseWinBps[e];for(let i of t)r+=n.answerBps[e][i];return Math.min(C,r)}function kn(e,t){return me(e,t.min,t.max)}function An(e,t){let n=pe(e,_.reduce((e,n)=>e+t.nonFraudReasonWeights[n],0)),r=n.value;for(let e of _)if(r-=t.nonFraudReasonWeights[e],r<0)return{value:e,rng:n.rng};throw RangeError(`reason weights do not add up`)}function jn(e,t,n){if(t.status!==`captured`||t.decision===null)throw RangeError(`payment ${t.id} is not captured`);if(!t.truth.fraudulent&&!t.truth.disputed)return e;let r=n.disputes,i=e.disputes.rng,a=`fraud`;if(!t.truth.fraudulent){let e=An(i,r);a=e.value,i=e.rng}let o=kn(i,a===`fraud`?r.fraudDelayDays:r.nonFraudDelayDays);if(i=o.rng,o.value<1||o.value>r.windowDays)throw RangeError(`chargeback delay ${o.value} is outside windowDays`);let s=t.decision.day,c={paymentId:t.id,reason:a,approvedDay:s,arrivalDay:s+o.value};return{...e,disputes:{...e.disputes,rng:i,scheduled:[...e.disputes.scheduled,c]}}}function Mn(e,t,n){let r=[],i=e;for(let e of v){if(e===`threeDsResult`){t.signals.threeDs===`authenticated`&&r.push(e);continue}let a=he(i,n.supplyBps[e]);i=a.rng,a.value&&r.push(e)}return{value:r,rng:i}}function Nn(e,t){let n=e.payments.items.find(e=>e.id===t);if(n===void 0)throw RangeError(`no payment ${t}`);return n}function Pn(e,t){return e.merchants.find(e=>e.id===t)?.name??t}function Fn(e,t,n){let r=e.disputes.scheduled.filter(e=>e.arrivalDay<=t);if(r.length===0)return{state:e,events:[]};let i=[],a=n.clock.openMinute,o=n.payments.chargebackFeePence,{ledger:s}=e,{rng:c,nextSeq:l}=e.disputes,u=[...e.disputes.items];for(let d of r){let r=Nn(e,d.paymentId),f=r.decision;if(r.status!==`captured`||f===null)throw RangeError(`chargeback on payment ${r.id}, which is not captured`);let p=`cb-${l}`;l+=1;let m=r.signals.amount,h=P(s,{day:t,minute:a,memo:`Chargeback ${p} on ${r.id} for ${Pn(e,r.merchantId)}: ${Cn[d.reason]}`,lines:[{account:`chargebackLosses`,amount:m},{account:`chargebackFees`,amount:o},{account:`cash`,amount:-(m+o)}]});s=h.ledger;let g=Mn(c,r,n.disputes);c=g.rng;let _={id:p,paymentId:r.id,merchantId:r.merchantId,reason:d.reason,amount:m,fee:o,approvedBy:{by:f.by,day:f.day,minute:f.minute},heldBy:`player`,arrivedDay:t,deadlineDay:t+n.disputes.evidenceDays,debitPostingId:h.posting.id,available:g.value,status:`open`,response:null,outcome:null,recovery:null};u.push(_),i.push({type:`chargebackArrived`,chargebackId:p,paymentId:r.id,merchantId:r.merchantId,reason:d.reason,amount:m,fee:o,deadlineDay:_.deadlineDay,postingId:h.posting.id})}let d=e.disputes.scheduled.filter(e=>e.arrivalDay>t);return{state:{...e,ledger:s,disputes:{rng:c,scheduled:d,items:u,nextSeq:l}},events:i}}function In(e){return e.disputes.items.filter(e=>e.status===`open`)}function Ln(e,t){if(!Array.isArray(e)||e.length>v.length)return`evidence must be a list of evidence kinds`;if(e.length===0)return`a fight needs at least one piece of evidence`;let n=new Set;for(let r of e){if(typeof r!=`string`||!v.includes(r))return`evidence must be a list of evidence kinds`;let e=r;if(n.has(e))return`${wn[e]} is given twice`;if(!t.available.includes(e))return`the merchant cannot supply ${Tn(wn[e])}`;n.add(e)}return v.filter(e=>n.has(e))}function Rn(e,t){if(typeof t!=`string`)return`chargeback id must be text`;if(t.length===0||t.length>32)return`chargeback id must be 1 to 32 characters`;let n=e.disputes.items.find(e=>e.id===t);return n===void 0?`no chargeback ${t}`:n.status===`open`?e.clock.day>n.deadlineDay?`chargeback ${t}'s deadline has passed`:null:`chargeback ${t} has already been responded to`}function zn(e,t){return{...e,disputes:{...e.disputes,items:e.disputes.items.map(e=>e.id===t.id?t:e)}}}function Bn(e,t,n,r,i){let a=e.disputes.items.find(e=>e.id===t);if(a===void 0)throw RangeError(`no chargeback ${t}`);if(a.recovery!==null)throw RangeError(`chargeback ${t} is already recovered`);if(a.status!==`accepted`&&a.status!==`lost`&&a.status!==`lostByDefault`)throw RangeError(`chargeback ${t} is not lost`);let o=a.merchantId,s=a.amount+a.fee,c=Ae(s,pn(e,o,r).total,Math.max(0,ke(e.ledger,o))),l=mn(e,o,c.fromUnsettled,r),u=Me(l.state,o,c.fromReserve,t,n.day),d=c.fromUnsettled+c.fromReserve,f=null;if(d>0){let r=Math.min(a.amount,d),i=[{account:j(o,`unsettled`),amount:c.fromUnsettled},{account:j(o,`reserve`),amount:c.fromReserve},{account:`chargebackLosses`,amount:-r},{account:`chargebackFees`,amount:-(d-r)}],s=P(u.ledger,{...n,memo:`Recovery of ${t} from ${Pn(e,o)}: unsettled funds, then reserve`,lines:i.filter(e=>e.amount!==0)});u={...u,ledger:s.ledger},f=s.posting.id}let p={total:s,...c,fromPayouts:l.fromPayouts,fromNextBatch:l.fromNextBatch,batchId:null,...n,postingId:f},m=u.disputes.items.find(e=>e.id===t);return i.push({type:`chargebackRecovered`,chargebackId:t,merchantId:o,total:s,...c,postingId:f}),zn(u,{...m,recovery:p})}function Vn(e,t,n,r=`player`){let i=Rn(e,t);if(i!==null)throw RangeError(i);let a=e.disputes.items.find(e=>e.id===t),o={day:e.clock.day,minute:R(e.clock,n.clock)},s={...a,heldBy:r,status:`accepted`,response:{action:`accept`,by:r,...o,evidence:[],winBps:0,resolveDay:null},outcome:{result:`accepted`,...o,text:`accepted`,heldBy:r,returnPostingId:null}},c=[{type:`chargebackAccepted`,chargebackId:t,by:r}];return{state:Bn(zn(e,s),t,o,n,c),events:c}}function Hn(e,t,n,r,i=`player`){let a=Rn(e,t);if(a!==null)throw RangeError(a);let o=e.disputes.items.find(e=>e.id===t),s=i!==`player`&&n.length===0?[]:Ln(n,o);if(typeof s==`string`)throw RangeError(s);let c=kn(e.disputes.rng,r.disputes.fightResolveDays),l=e.clock.day,u=On(o.reason,s,r.disputes),d=l+c.value,f={...o,heldBy:i,status:`fighting`,response:{action:`fight`,by:i,day:l,minute:R(e.clock,r.clock),evidence:s,winBps:u,resolveDay:d}};return{state:zn({...e,disputes:{...e.disputes,rng:c.rng}},f),events:[{type:`chargebackFought`,chargebackId:t,by:i,evidence:s,winBps:u,resolveDay:d}]}}function Un(e,t,n){let r=e.disputes.items.filter(e=>e.status===`fighting`&&(e.response?.resolveDay??1/0)<=t);if(r.length===0)return{state:e,events:[]};let i=[],a=n.clock.openMinute,{ledger:o}=e,{rng:s}=e.disputes,c=new Map,l=[];for(let e of r){let n=he(s,e.response.winBps);if(s=n.rng,n.value){let n=P(o,{day:t,minute:a,memo:`Chargeback ${e.id} on ${e.paymentId} won: amount returned, fee kept by the network`,lines:[{account:`cash`,amount:e.amount},{account:`chargebackLosses`,amount:-e.amount}]});o=n.ledger,c.set(e.id,{...e,status:`won`,outcome:{result:`won`,day:t,minute:a,text:`won`,heldBy:e.heldBy,returnPostingId:n.posting.id}}),i.push({type:`chargebackWon`,chargebackId:e.id,amountReturned:e.amount,postingId:n.posting.id})}else c.set(e.id,{...e,status:`lost`,outcome:{result:`lost`,day:t,minute:a,text:`lost`,heldBy:e.heldBy,returnPostingId:null}}),i.push({type:`chargebackLost`,chargebackId:e.id}),l.push(e.id)}let u=e.disputes.items.map(e=>c.get(e.id)??e),d={...e,ledger:o,disputes:{...e.disputes,rng:s,items:u}};for(let e of l)d=Bn(d,e,{day:t,minute:a},n,i);return{state:d,events:i}}function Wn(e,t,n){let r=[],i=n.clock.cutoffMinute,a=[],o=e.disputes.items.map(e=>e.status!==`open`||e.deadlineDay>t?e:(a.push(e.id),r.push({type:`chargebackLostByDefault`,chargebackId:e.id,heldBy:e.heldBy,deadlineDay:e.deadlineDay}),{...e,status:`lostByDefault`,outcome:{result:`lostByDefault`,day:t,minute:i,text:En,heldBy:e.heldBy,returnPostingId:null}}));if(a.length===0)return{state:e,events:r};let s={...e,disputes:{...e.disputes,items:o}};for(let e of a)s=Bn(s,e,{day:t,minute:i},n,r);return{state:s,events:r}}var Gn=Object.freeze({scheduled:Object.freeze([]),items:Object.freeze([]),nextSeq:1});function Kn(e,t){return E(e,t.largeAmountMultipleBps,1e4)}function qn(e,t,n){return{crossBorder:e.cardCountry!==e.ipCountry,notAuthenticated:e.threeDs===`notAuthenticated`,attempted:e.threeDs===`attempted`,newCard:e.cardAgeDays<n.newCardDays,highVelocity:e.velocity24h>=n.highVelocityFrom,largeAmount:e.amount>=Kn(t,n)}}function Jn(e,t,n,r){let i=r.riskScore,a=n;return e.crossBorder&&(a+=i.crossBorder),e.notAuthenticated&&(a+=i.notAuthenticated),e.attempted&&(a+=i.attempted),e.newCard&&(a+=i.newCard),e.highVelocity&&(a+=i.highVelocity),e.largeAmount&&(a+=i.largeAmount),t&&(a+=i.fraudUplift),Math.min(99,Math.max(0,a))}var Yn=class{rng;constructor(e){this.rng=e}chance(e){let t=he(this.rng,e);return this.rng=t.rng,t.value}between(e,t){let n=me(this.rng,e,t);return this.rng=n.rng,n.value}below(e){let t=pe(this.rng,e);return this.rng=t.rng,t.value}take(e){let t=e(this.rng);return this.rng=t.rng,t.value}},Xn=(e,t)=>t?e.fraudBps:e.genuineBps;function Zn(e,t,n,r,i){let a=new Yn(e),o=a.chance(t.profile.fraudBps),s=!o&&a.chance(t.profile.disputeBps),c=Kn(n.averageTicketPence,r),l=a.chance(Xn(r.largeAmount,o))?a.between(c,2*c):a.between(Math.max(1,Math.floor(n.averageTicketPence/4)),c-1),u=a.chance(Xn(r.crossBorder,o)),d=a.chance(r.domesticCardBps)?`GB`:a.take(I),f=u?a.take(e=>Se(e,d)):d,p=a.below(1e4),m=Xn(r.threeDsAuthenticated,o),h=p<m?`authenticated`:p<m+Xn(r.threeDsAttempted,o)?`attempted`:`notAuthenticated`,g=a.chance(Xn(r.newCard,o))?a.between(0,r.newCardDays-1):a.between(r.newCardDays,r.maxCardAgeDays),_=a.chance(Xn(r.highVelocity,o))?a.between(r.highVelocityFrom,r.maxVelocity):a.between(1,r.highVelocityFrom-1),v=a.take(Ce),y=a.between(-r.riskScore.noise,r.riskScore.noise),b={amount:l,cardAgeDays:g,cardCountry:d,ipCountry:f,threeDs:h,velocity24h:_},x=Jn(qn(b,n.averageTicketPence,r),o,y,r);return{payment:{id:i.id,merchantId:t.id,day:i.day,arrivalMs:i.arrivalMs,signals:{...b,cardLast4:v,riskScore:x},truth:{fraudulent:o,disputed:s},status:`pending`,decision:null,capturePostingId:null},rng:a.rng}}function Qn(e){return{min:Math.ceil(e/2),max:e+Math.floor(e/2)}}function $n(e,t,n){let r=new Yn(e.rng),i=[];for(let a of e.merchants){if(a.status!==`active`||a.firstPaymentDay>t)continue;let e=Ge(n.merchants,a.type),o=Qn(e.paymentsPerDay),s=r.between(o.min,o.max);for(let t=0;t<s;t++)i.push({merchant:a,type:e})}for(let e=i.length-1;e>0;e--){let t=r.below(e+1);[i[e],i[t]]=[i[t],i[e]]}let a=i.length===0?0:Math.floor(n.clock.realMsPerBusinessDay/i.length),o=e.payments.nextSeq,s=[];for(let[e,c]of i.entries()){let i=e*a+r.below(a),l=Zn(r.rng,c.merchant,c.type,n.payments,{id:`pay-${o}`,day:t,arrivalMs:i});r.rng=l.rng,o+=1,s.push(l.payment)}return{...e,rng:r.rng,payments:{...e.payments,scheduled:[...e.payments.scheduled,...s],nextSeq:o}}}function er(e,t,n){let{scheduled:r}=e.payments,i=0;for(;i<r.length&&r[i].arrivalMs<t;)i++;if(i===0)return e;let a=r.slice(0,i);for(let e of a)n.push({type:`paymentArrived`,paymentId:e.id,merchantId:e.merchantId});return{...e,payments:{...e.payments,scheduled:r.slice(i),items:[...e.payments.items,...a]}}}function tr(e){return e.payments.items.filter(e=>e.status===`pending`||e.status===`held`)}function nr(e,t){let n=e.merchants.find(e=>e.id===t);if(n===void 0)throw RangeError(`no merchant ${t}`);return n}function rr(e,t,n){let r=Ge(n.merchants,t.type),i=e.signals.amount;return{approveEarns:D(i,r.mscBps)-D(i,n.payments.interchangeAndSchemeBps),approveRiskIfFraud:i+n.payments.chargebackFeePence,declineEarns:0,declineSatisfactionCostIfGenuine:n.merchants.falseDeclinePenalty}}function ir(e,t,n){if(typeof t!=`string`)return`payment id must be text`;if(t.length===0||t.length>32)return`payment id must be 1 to 32 characters`;let r=e.payments.items.find(e=>e.id===t);return r===void 0?`no payment ${t} in the queue`:r.status!==`pending`&&r.status!==`held`?`payment ${t} is already decided`:n===`hold`&&r.status===`held`?`payment ${t} is already held`:null}function ar(e,t){return{...e,payments:{...e.payments,items:e.payments.items.map(e=>e.id===t.id?t:e)}}}function or(e,t,n,r,i,a,o=`player`){let s=ar(e,{...t,status:`declined`,decision:{action:`decline`,by:o,reason:n,...r}});if(a.push({type:`paymentDeclined`,paymentId:t.id,merchantId:t.merchantId,reason:n}),!t.truth.fraudulent&&n!==`merchantStopped`){let e=nr(s,t.merchantId),n=Ye(e,-i.merchants.falseDeclinePenalty);n!==e&&(s={...s,merchants:s.merchants.map(t=>t.id===e.id?n:t)},a.push({type:`merchantSatisfactionChanged`,merchantId:e.id,from:e.satisfaction,to:n.satisfaction,cause:`falseDecline`,paymentId:t.id}))}return s}function sr(e,t,n,r,i=`player`){let a=ir(e,t,n);if(a!==null)throw RangeError(a);let o=e.payments.items.find(e=>e.id===t),s={day:e.clock.day,minute:R(e.clock,r.clock)},c=[];if(n===`hold`)return c.push({type:`paymentHeld`,paymentId:t,merchantId:o.merchantId}),{state:ar(e,{...o,status:`held`}),events:c};if(n===`decline`)return{state:or(e,o,`decided`,s,r,c,i),events:c};let l=nr(e,o.merchantId),u=o.signals.amount,{ledger:d,posting:f}=P(e.ledger,{...s,memo:`Capture ${o.id} for ${l.name}`,lines:[{account:`networkSettlement`,amount:u},{account:j(l.id,`unsettled`),amount:-u}]});c.push({type:`paymentCaptured`,paymentId:t,merchantId:l.id,amount:u,postingId:f.id});let p={...o,status:`captured`,decision:{action:`approve`,by:i,reason:`decided`,...s},capturePostingId:f.id};return{state:ar({...e,ledger:d},p),events:c}}function cr(e,t,n){let r=[],i=e;for(let a of e.payments.items)a.status===`held`&&(i=or(i,a,`abandoned`,{day:t,minute:n.clock.cutoffMinute},n,r));return{state:i,events:r}}function lr(e,t,n,r){let i=[],a=e;for(let o of e.payments.items)o.status!==`pending`&&o.status!==`held`||!t.has(o.merchantId)||(a=or(a,o,`merchantStopped`,n,r,i));return{state:a,events:i}}var ur=[`authorisation`,`disputes`,`settlement`,`applications`],dr={authorisation:[`approve`,`decline`,`escalate`],disputes:[`accept`,`fight`,`escalate`],settlement:[`run`,`escalate`],applications:[`approve`,`decline`,`escalate`]},fr=[`lt`,`le`,`gt`,`ge`,`eq`,`ne`],pr=[`eq`,`ne`],mr=Object.freeze({rules:Object.freeze([]),fallback:Object.freeze({action:`judgement`})}),hr=1e10,gr=[{value:`yes`,label:`yes`},{value:`no`,label:`no`}],_r=[{value:`fraud`,label:`fraud`},{value:`goodsNotReceived`,label:`goods not received`},{value:`notAsDescribed`,label:`not as described`},{value:`duplicate`,label:`duplicate processing`},{value:`creditNotProcessed`,label:`credit not processed`}],vr=[{value:`low`,label:`low`},{value:`medium`,label:`medium`},{value:`high`,label:`high`}],yr={cafe:`café`,electronics:`online electronics shop`,subscriptions:`subscription box`},br={authorisation:[{id:`amount`,kind:`number`,label:`the amount`,unit:`money`,min:0,max:hr},{id:`riskScore`,kind:`number`,label:`the risk score`,unit:`score`,min:0,max:99},{id:`crossBorder`,kind:`choice`,label:`card country differs from IP country`,options:gr},{id:`threeDs`,kind:`choice`,label:`the 3-D Secure result`,options:[{value:`authenticated`,label:`authenticated`},{value:`attempted`,label:`attempted only`},{value:`notAuthenticated`,label:`not authenticated`}]},{id:`cardAgeDays`,kind:`number`,label:`the card’s age`,unit:`days`,min:0,max:1e5},{id:`velocity24h`,kind:`number`,label:`payments on the card in 24 hours`,unit:`count`,min:0,max:1e3},{id:`merchantMonths`,kind:`number`,label:`the merchant’s months trading`,unit:`months`,min:0,max:1e4},{id:`merchantRisk`,kind:`choice`,label:`the merchant’s risk category`,options:vr}],disputes:[{id:`reason`,kind:`choice`,label:`the reason`,options:_r},{id:`amount`,kind:`number`,label:`the amount`,unit:`money`,min:0,max:hr},{id:`winChance`,kind:`number`,label:`the win chance with the best evidence`,unit:`percent`,min:0,max:1e4},{id:`threeDsEvidence`,kind:`choice`,label:`a 3-D Secure result to send`,options:gr},{id:`daysToDeadline`,kind:`number`,label:`business days to the deadline`,unit:`days`,min:0,max:1e3}],settlement:[{id:`capturesWaiting`,kind:`number`,label:`the captures waiting`,unit:`count`,min:0,max:1e6},{id:`amountWaiting`,kind:`number`,label:`the amount waiting`,unit:`money`,min:0,max:hr}],applications:[{id:`businessType`,kind:`choice`,label:`the business type`,options:h.map(e=>({value:e,label:yr[e]}))},{id:`riskCategory`,kind:`choice`,label:`the risk category`,options:vr},{id:`monthsTrading`,kind:`number`,label:`the months trading`,unit:`months`,min:0,max:1e4},{id:`websiteCheck`,kind:`choice`,label:`the website and stock check`,options:[{value:`consistent`,label:`consistent`},{value:`concerns`,label:`raised concerns`}]},{id:`directorCheck`,kind:`choice`,label:`the director check`,options:[{value:`clear`,label:`clear`},{value:`flagged`,label:`flagged`}]},{id:`expectedMonthlyVolume`,kind:`number`,label:`the expected monthly volume`,unit:`money`,min:0,max:hr},{id:`averageTicket`,kind:`number`,label:`the average ticket`,unit:`money`,min:0,max:hr}]};function xr(e,t){return br[e].find(e=>e.id===t)}function Sr(e){return e.kind===`number`?fr:pr}function Cr(e,t){let n=t[e.signal];if(n===void 0)return!1;let r=e.value;switch(e.comparison){case`eq`:return n===r;case`ne`:return n!==r;case`lt`:return typeof n==`number`&&typeof r==`number`&&n<r;case`le`:return typeof n==`number`&&typeof r==`number`&&n<=r;case`gt`:return typeof n==`number`&&typeof r==`number`&&n>r;case`ge`:return typeof n==`number`&&typeof r==`number`&&n>=r}}function wr(e,t){return e.conditions.every(e=>Cr(e,t))}function Tr(e,t){for(let[n,r]of e.rules.entries())if(wr(r,t))return{source:{kind:`rule`,index:n},action:r.action};return{source:{kind:`fallback`},action:e.fallback.action}}function Er(e){if(typeof e!=`object`||!e)return!1;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function Dr(e,t){return Object.keys(e).every(e=>t.includes(e))&&t.every(t=>Object.hasOwn(e,t))}function Or(e,t,n){if(!Er(e)||!Dr(e,[`signal`,`comparison`,`value`]))return`${n} must have a signal, a comparison and a value`;let r=typeof e.signal==`string`?xr(t,e.signal):void 0;if(r===void 0)return`${n} tests a signal the ${t} station does not show`;if(typeof e.comparison!=`string`||!Sr(r).includes(e.comparison))return`${n} compares ${r.label} in a way it cannot be compared`;let i=e.value;if(r.kind===`number`){if(typeof i!=`number`||!Number.isSafeInteger(i)||i<r.min||i>r.max)return`${n} needs a whole number from ${r.min} to ${r.max} for ${r.label}`}else if(typeof i!=`string`||!r.options.some(e=>e.value===i))return`${n} needs one of ${r.label}’s options`;return{signal:r.id,comparison:e.comparison,value:i}}var kr=(e,t)=>typeof t==`string`&&dr[e].includes(t);function Ar(e,t,n){let r=n.work;if(!Er(e)||!Dr(e,[`rules`,`fallback`])||!Array.isArray(e.rules))return`rules must be a list of rules and a fallback`;if(e.rules.length>r.maxRules)return`at most ${r.maxRules} rules, then the fallback`;let i=[];for(let[n,a]of e.rules.entries()){let e=`rule ${n+1}`;if(!Er(a)||!Dr(a,[`conditions`,`action`]))return`${e} must have conditions and an action`;if(!Array.isArray(a.conditions)||a.conditions.length===0)return`${e} needs at least one condition`;if(a.conditions.length>r.maxConditions)return`${e} has more than ${r.maxConditions} conditions`;let o=[];for(let[n,r]of a.conditions.entries()){let i=Or(r,t,`${e}, condition ${n+1},`);if(typeof i==`string`)return i;o.push(i)}if(!kr(t,a.action))return`${e} has an action the ${t} station does not offer`;i.push({conditions:o,action:a.action})}let a=e.fallback;return!Er(a)||!Dr(a,[`action`])?`the fallback must have an action`:a.action!==`judgement`&&!kr(t,a.action)?`the fallback has an action the ${t} station does not offer`:{rules:i,fallback:{action:a.action}}}var jr={lt:`is less than`,le:`is at most`,gt:`is more than`,ge:`is at least`,eq:`is`,ne:`is not`},Mr=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function Nr(e,t,n){if(e.kind===`choice`)return e.options.find(e=>e.value===t)?.label??String(t);let r=t;switch(e.unit){case`money`:return n.money(r);case`percent`:return n.percent(r);case`days`:return Mr(r,`day`);case`months`:return Mr(r,`month`);case`count`:case`score`:return r.toLocaleString(`en-GB`)}}function Pr(e){return jr[e]}function Fr(e,t,n){let r=xr(t,e.signal);return r===void 0?`${e.signal} ${jr[e.comparison]} ${String(e.value)}`:`${r.label} ${jr[e.comparison]} ${Nr(r,e.value,n)}`}var Ir={authorisation:{approve:`approve it`,decline:`decline it`,escalate:`escalate it to me`,judgement:`use your judgement`},disputes:{accept:`accept it`,fight:`fight it with the best evidence the merchant can supply`,escalate:`escalate it to me`,judgement:`use your judgement`},settlement:{run:`run settlement`,escalate:`escalate it to me`,judgement:`use your judgement`},applications:{approve:`approve it with its type’s standard reserve`,decline:`decline it`,escalate:`escalate it to me`,judgement:`use your judgement`}};function Lr(e,t){return Ir[e][t]??t}var Rr={authorisation:`payment`,disputes:`chargeback`,settlement:`day’s settlement batch`,applications:`merchant application`};function zr(e,t,n){return`If ${e.conditions.map(e=>Fr(e,t,n)).join(` and `)}, ${Lr(t,e.action)}.`}function Br(e,t,n){return`${n?`For any ${Rr[t]} no rule matches`:`For every ${Rr[t]}`}, ${Lr(t,e)}.`}function Vr(e,t){return Br(e.fallback.action,t,e.rules.length>0)}function Hr(e,t,n){return[...e.rules.map((e,r)=>`${r+1}. ${zr(e,t,n)}`),Vr(e,t)]}var Ur=[`chargedBack`,`falseDecline`,`chargebackAccepted`,`deadlineMissed`,`payoutsDelayed`,`soundDeclined`,`unsoundApproved`],Wr=Object.freeze({chargedBack:`lost`,falseDecline:`forgone`,chargebackAccepted:`lost`,deadlineMissed:`lost`,payoutsDelayed:`delayed`,soundDeclined:`forgone`,unsoundApproved:`lost`}),Gr=[`editRule`,`coach`,`move`,`takeBack`,`hire`,`letGo`],Kr=Object.freeze({items:Object.freeze([]),coaching:Object.freeze([]),leavers:Object.freeze([]),benched:Object.freeze([]),nextId:1}),qr=e=>e!==`player`,Jr=(e,t)=>JSON.stringify(e.source)===JSON.stringify(t.source)&&JSON.stringify(e.rule)===JSON.stringify(t.rule)&&JSON.stringify(e.fallback)===JSON.stringify(t.fallback);function Yr(e,t,n,r,i){return e.incidents.items.find(e=>e.status===`open`&&e.staffId===t&&e.mistake===n&&e.station===r&&(n!==`yourRule`||i!==null&&Jr(e,i)))}function Xr(e,t,n,r,i,a,o){let s=e.incidents,c=Yr(e,t,r,n,i);if(c!==void 0){o.push({type:`incidentCostAdded`,incidentId:c.id,cause:a.cause,amount:a.amount});let t=s.items.map(e=>e===c?{...e,costs:[...e.costs,a]}:e);return{...e,incidents:{...s,items:t}}}let l={id:`inc-${s.nextId}`,staffId:t,station:n,mistake:r,source:i?.source??null,rule:i?.rule??null,fallback:i?.fallback??null,day:a.day,minute:a.minute,costs:[a],status:`open`,response:null};return o.push({type:`incidentRaised`,incidentId:l.id,staffId:t,mistake:r,cause:a.cause,amount:a.amount}),{...e,incidents:{...s,items:[...s.items,l],nextId:s.nextId+1}}}function Zr(e,t,n){let r=!1,i=e.incidents.items.map(e=>e.costs.some(t)?(r=!0,{...e,costs:e.costs.map(e=>t(e)?n(e):e)}):e);return r?{...e,incidents:{...e.incidents,items:i}}:e}function Qr(e,t,n){for(let r=e.work.decisions.length-1;r>=0;r--){let i=e.work.decisions[r];if(i.station===t&&i.itemId===n)return i}}var $r=new Set([`chargedBack`,`unsoundApproved`]);function ei(e,t){let n=$e(e).applications.find(e=>e.decision?.merchantId===t);if(n===void 0||n.truth.sound)return;let r=Qr(e,`applications`,n.id);return r!==void 0&&r.done===`approve`&&r.mistake!==null?r:void 0}var ti=(e,t)=>e===void 0?t:{day:e.day,minute:e.minute};function ni(e,t,n){let r=[];if(e.staff.members.length===0&&e.staff.former.length===0)return{state:e,events:r};let i=new Map(e.ledger.postings.map(e=>[e.id,e])),a={day:e.clock.day,minute:R(e.clock,n.clock)},o=e;for(let e of t)switch(e.type){case`staffDecided`:{let t=e;if(t.station===`applications`&&t.done===`decline`&&t.mistake!==null){let e=tt(o,t.itemId);if(e===void 0||!e.truth.sound)break;let i=o.work.decisions.find(e=>e.id===t.decisionId),a={cause:`soundDeclined`,decisionId:i.id,paymentId:null,chargebackId:null,settlementDay:null,day:i.day,minute:i.minute,amount:si(e.type,n),fromCash:null,postingIds:[]};o=Xr(o,t.staffId,`applications`,t.mistake,i,a,r);break}if(t.station!==`authorisation`||t.done!==`decline`||t.mistake===null)break;let i=o.payments.items.find(e=>e.id===t.itemId);if(i===void 0||i.truth.fraudulent)break;let a=o.work.decisions.find(e=>e.id===t.decisionId),s=rr(i,nr(o,i.merchantId),n).approveEarns,c={cause:`falseDecline`,decisionId:a.id,paymentId:i.id,chargebackId:null,settlementDay:null,day:a.day,minute:a.minute,amount:s,fromCash:null,postingIds:[]};o=Xr(o,t.staffId,`authorisation`,t.mistake,a,c,r);break}case`chargebackArrived`:{let t=e,n=ti(i.get(t.postingId),a),s=t.amount+t.fee,c={paymentId:t.paymentId,chargebackId:t.chargebackId,settlementDay:null,...n,amount:s,fromCash:s,postingIds:[t.postingId]},l=Qr(o,`authorisation`,t.paymentId);if(l!==void 0&&l.done===`approve`&&l.mistake!==null){o=Xr(o,l.staffId,`authorisation`,l.mistake,l,{...c,cause:`chargedBack`,decisionId:l.id},r);break}let u=ei(o,t.merchantId);if(u===void 0)break;o=Xr(o,u.staffId,`applications`,u.mistake,u,{...c,cause:`unsoundApproved`,decisionId:u.id},r);break}case`chargebackWon`:{let t=e;o=Zr(o,e=>$r.has(e.cause)&&e.chargebackId===t.chargebackId,e=>({...e,fromCash:(e.fromCash??0)-t.amountReturned,postingIds:[...e.postingIds,t.postingId]}));break}case`chargebackRecovered`:{let t=e,n=t.postingId===null?[]:[t.postingId];o=Zr(o,e=>$r.has(e.cause)&&e.chargebackId===t.chargebackId,e=>({...e,fromCash:t.fromCash,postingIds:[...e.postingIds,...n]}));let a=o.disputes.items.find(e=>e.id===t.chargebackId),s=a?.outcome;if(a===void 0||s==null||!qr(s.heldBy))break;let c=ti(t.postingId===null?void 0:i.get(t.postingId),{day:s.day,minute:s.minute}),l={decisionId:null,paymentId:a.paymentId,chargebackId:a.id,settlementDay:null,...c,amount:t.total,fromCash:t.fromCash,postingIds:[a.debitPostingId,...n]};if(s.result===`lostByDefault`)o=Xr(o,s.heldBy,`disputes`,`slip`,null,{...l,cause:`deadlineMissed`},r);else if(s.result===`accepted`){let e=Qr(o,`disputes`,a.id);if(e===void 0||e.done!==`accept`||e.mistake===null)break;o=Xr(o,e.staffId,`disputes`,e.mistake,e,{...l,cause:`chargebackAccepted`,decisionId:e.id},r)}break}case`payoutsDelayed`:{let t=e,i=o.work.decisions.find(e=>e.station===`settlement`&&e.day===t.day);if(i===void 0||i.done!==`skip`||i.mistake===null)break;let a={cause:`payoutsDelayed`,decisionId:i.id,paymentId:null,chargebackId:null,settlementDay:t.day,day:t.day,minute:n.clock.cutoffMinute,amount:t.total,fromCash:null,postingIds:[]};o=Xr(o,i.staffId,`settlement`,i.mistake,i,a,r);break}}return{state:o,events:r}}function ri(e){return e.incidents.items.filter(e=>e.status===`open`).reverse()}function ii(e){let t=0,n=0,r=0,i=0;for(let a of e.costs){let e=Wr[a.cause];e===`lost`?(t+=a.amount,n+=a.fromCash??0):e===`forgone`?r+=a.amount:i+=a.amount}return{lost:t,fromCash:n,forgone:r,delayed:i}}function ai(e,t){return e.incidents.benched.includes(t)}function oi(e,t){return e.incidents.coaching.find(e=>e.staffId===t&&!e.done)}function si(e,t){return D(it(e,t),t.merchants.types[e].mscBps-t.payments.interchangeAndSchemeBps)}function ci(e,t){let n=Object.keys(t.staff.roles).find(n=>t.staff.roles[n].station===e);if(n===void 0)throw RangeError(`no role works ${e}`);return n}function li(e,t,n){return t.skill>=n.staff.maxSkill?`${t.name} is already at the top skill level`:oi(e,t.id)===void 0?null:`${t.name} is already being coached`}function ui(e,t,n){let r=n.staff.roles[t.role].station;return ur.filter(t=>t!==r&&vt(e,ci(t,n),n))}var di=e=>e.length<=1?e.join(``):`${e.slice(0,-1).join(`, `)} or ${e[e.length-1]}`;function fi(e,t,n,r,i){if(typeof t!=`string`||t.length===0||t.length>32)return`incident id must be 1 to 32 characters`;let a=e.incidents.items.find(e=>e.id===t);if(a===void 0)return`no incident ${t}`;if(a.status!==`open`)return`incident ${t} is already closed`;if(typeof n!=`string`||!Gr.includes(n))return`response must be one of ${Gr.join(`, `)}`;let o=e.staff.members.find(e=>e.id===a.staffId);if(o===void 0)return`that staff member has left`;if(n===`move`){if(typeof r!=`string`||!ui(e,o,i).includes(r))return`${o.name} can move to ${di(ui(e,o,i))||`no other station`}`}else if(r!==void 0)return`only a move takes a station`;return n===`coach`?li(e,o,i):n===`takeBack`&&ai(e,o.id)?`you already took back ${o.name}'s queue`:null}function pi(e,t){if(!e.disputes.items.some(e=>e.status===`open`&&e.heldBy===t))return e;let n=e.disputes.items.map(e=>e.status===`open`&&e.heldBy===t?{...e,heldBy:`player`}:e);return{...e,disputes:{...e.disputes,items:n}}}var mi=(e,t)=>({...e,work:{...e.work,rules:e.work.rules.filter(e=>e.staffId!==t)}}),hi=(e,t)=>ai(e,t)?{...e,incidents:{...e.incidents,benched:e.incidents.benched.filter(e=>e!==t)}}:e;function gi(e,t,n){let r=n.staff.payPeriodDays,i=t-(t-1)%r,a=t-Math.max(e.hiredDay,i)+1;return{days:a,amount:E(e.salaryPence,a,r)}}function _i(e,t,n,r,i){let a=fi(e,t,n,r??void 0,i);if(a!==null)throw RangeError(a);let o=e.incidents.items.find(e=>e.id===t).staffId,s=e.staff.members.find(e=>e.id===o),c={day:e.clock.day,minute:R(e.clock,i.clock)},l=[],u=e;switch(n){case`coach`:{let e=i.incidents.coachCostPence,n=P(u.ledger,{...c,memo:`Coaching for ${s.name} after ${t}`,lines:[{account:`coaching`,amount:e},{account:`cash`,amount:-e}]}),r={staffId:o,incidentId:t,startDay:c.day,skillDay:c.day+i.incidents.coachDays,cost:e,postingId:n.posting.id,done:!1};u={...u,ledger:n.ledger,incidents:{...u.incidents,coaching:[...u.incidents.coaching,r]}},l.push({type:`coachingStarted`,staffId:o,cost:e,skillDay:r.skillDay,postingId:n.posting.id});break}case`move`:{let e=ci(r,i),t=u.staff.members.map(t=>t.id===o?{...t,role:e}:t);u=hi(mi(pi({...u,staff:{...u.staff,members:t}},o),o),o),l.push({type:`staffMoved`,staffId:o,role:e});break}case`takeBack`:u=pi({...u,incidents:{...u.incidents,benched:[...u.incidents.benched,o]}},o),l.push({type:`queueTakenBack`,staffId:o});break;case`letGo`:{let e=gi(s,c.day,i),n=null;if(e.amount>0){let t=P(u.ledger,{...c,memo:`Final pay for ${s.name}: ${e.days} business day${e.days===1?``:`s`} of this pay period`,lines:[{account:`salaries`,amount:e.amount},{account:`cash`,amount:-e.amount}]});u={...u,ledger:t.ledger},n=t.posting.id}let r={staffId:o,incidentId:t,...c,days:e.days,finalPay:e.amount,postingId:n};u=pi(mi(u,o),o),u=hi(u,o),u={...u,staff:{...u.staff,members:u.staff.members.filter(e=>e.id!==o),former:[...u.staff.former,s]},incidents:{...u.incidents,leavers:[...u.incidents.leavers,r],coaching:u.incidents.coaching.filter(e=>e.staffId!==o||e.done)}},l.push({type:`staffLetGo`,staffId:o,finalPay:e.amount,postingId:n});break}}let d={kind:n,...c,station:n===`move`?r:null},f=u.incidents.items.map(e=>e.status!==`open`||e.staffId!==o?e:(l.push({type:`incidentClosed`,incidentId:e.id,response:n}),{...e,status:`closed`,response:d}));return{state:{...u,incidents:{...u.incidents,items:f}},events:l}}function vi(e,t){return typeof t==`string`?ai(e,t)?null:`no queue of ${t.slice(0,32)} was taken back`:`staff id must be text`}function yi(e,t){return{state:hi(e,t),events:[{type:`queueGivenBack`,staffId:t}]}}function bi(e,t,n){let r=e.incidents.coaching.filter(e=>!e.done&&e.skillDay<=t);if(r.length===0)return{state:e,events:[]};let i=[],a=new Set(r.map(e=>e.staffId)),o=e.staff.members.map(e=>{if(!a.has(e.id))return e;let t=Math.min(n.staff.maxSkill,e.skill+1);return i.push({type:`staffCoached`,staffId:e.id,skill:t}),{...e,skill:t}}),s=e.incidents.coaching.map(e=>r.includes(e)?{...e,done:!0}:e);return{state:{...e,staff:{...e.staff,members:o},incidents:{...e.incidents,coaching:s}},events:i}}var xi=Object.freeze({paydays:Object.freeze([])});function Si(e,t){return e%t.staff.payPeriodDays===0}function Ci(e,t,n){let r=n.staff.payPeriodDays,i=t-r+1,a=[];for(let n of e.staff.members){if(n.hiredDay>t)continue;let e=t-Math.max(n.hiredDay,i)+1,o=E(n.salaryPence,e,r);o>0&&a.push({staffId:n.id,days:e,amount:o})}return a}function wi(e,t,n){if(!Si(t,n))return{state:e,events:[]};let r=Ci(e,t,n);if(r.length===0)return{state:e,events:[]};let i=r.reduce((e,t)=>e+t.amount,0),a=n.clock.cutoffMinute,o=e=>({day:t,minute:a,fromDay:t-n.staff.payPeriodDays+1,toDay:t,lines:r,total:i,postingId:e}),s=`Payroll for business days ${t-n.staff.payPeriodDays+1}–${t}: ${r.length} on staff`,c=F(e.ledger,`cash`);if(c<i)return Zt({...e,payroll:{paydays:[...e.payroll.paydays,o(null)]}},`cashShortfall`,{day:t,minute:a},{what:`payroll`,memo:s,amount:i,cashBefore:c,postingId:null},null);let l=P(e.ledger,{day:t,minute:a,memo:s,lines:[{account:`salaries`,amount:i},{account:`cash`,amount:-i}]});return{state:{...e,ledger:l.ledger,payroll:{paydays:[...e.payroll.paydays,o(l.posting.id)]}},events:[{type:`payrollPaid`,day:t,total:i,postingId:l.posting.id}]}}function Ti(e,t){let n=e.disputes.items.find(e=>e.id===t);if(n===void 0)throw RangeError(`no chargeback ${t}`);return n}function Ei(e,t){return e.available.filter(n=>t.disputes.answerBps[e.reason][n]>0)}function Di(e,t){return On(e.reason,Ei(e,t),t.disputes)}function Oi(e,t,n){return{reason:t.reason,amount:t.amount,winChance:Di(t,n),threeDsEvidence:t.available.includes(`threeDsResult`)?`yes`:`no`,daysToDeadline:Math.max(0,t.deadlineDay-e.clock.day)}}var ki=(e,t)=>e.disputes.items.filter(e=>e.status===`open`&&e.heldBy===t),Ai=(e,t)=>e.deadlineDay-t.deadlineDay||Number(e.id.slice(3))-Number(t.id.slice(3));function ji(e,t,n){if(t.length===0)return e;let r=new Map(t.map(t=>[t.id,ki(e,t.id).length])),i=!1,a=e.disputes.items.map(e=>{if(e.status!==`open`||e.heldBy!==`player`||n.has(e.id))return e;let a=t[0];for(let e of t)r.get(e.id)<r.get(a.id)&&(a=e);return r.set(a.id,r.get(a.id)+1),i=!0,{...e,heldBy:a.id}});return i?{...e,disputes:{...e.disputes,items:a}}:e}var Mi={station:`disputes`,queue:(e,t)=>ki(e,t.id).sort(Ai).map(e=>e.id),queueSize:(e,t)=>ki(e,t.id).length,signals:(e,t,n)=>Oi(e,Ti(e,t),n),rightCall:(e,t,n)=>Di(Ti(e,t),n)>=n.work.fightFromBps?`fight`:`accept`,costly:(e,t,n,r)=>n===`accept`&&Di(Ti(e,t),r)>=r.work.fightFromBps,deadline:(e,t,n)=>({day:Ti(e,t).deadlineDay,minute:n.clock.cutoffMinute}),apply(e,t,n,r,i){let a=r.id;if(n===`accept`)return Vn(e,t,i,a);if(n===`fight`)return Hn(e,t,Ei(Ti(e,t),i),i,a);if(n!==`escalate`)throw RangeError(`a disputes analyst cannot ${n} a chargeback`);let o=Ti(e,t);return{state:{...e,disputes:{...e.disputes,items:e.disputes.items.map(e=>e.id===t?{...o,heldBy:`player`}:e)}},events:[]}}},Ni=Object.freeze({firstMistake:null,firstReview:null});function Pi(e,t){if(e.story.firstMistake!==null)return e;let n={staffId:t.id,hiredDay:t.hiredDay,status:`waiting`,decisionId:null,incidentId:null,incidentDay:null};return{...e,story:{...e.story,firstMistake:n}}}function Fi(e,t){let n=e.story.firstMistake;return n!==null&&n.status===`waiting`&&n.staffId===t}function Ii(e,t){if(Di(e,t)>=t.work.fightFromBps)return[...e.available];let n=v.filter(n=>n!==`threeDsResult`&&!e.available.includes(n)&&t.disputes.answerBps[e.reason][n]>0).sort((n,r)=>t.disputes.answerBps[e.reason][r]-t.disputes.answerBps[e.reason][n]||v.indexOf(n)-v.indexOf(r)),r=new Set(e.available);for(let i of n){r.add(i);let n=v.filter(e=>r.has(e));if(Di({...e,available:n},t)>=t.work.fightFromBps)return n}return null}function Li(e,t,n,r,i,a){if(!Fi(e,t.id)||i===`escalate`)return null;switch(n){case`authorisation`:{let t=e.payments.items.find(e=>e.id===r);if(t===void 0||i===`decline`&&!t.truth.fraudulent)return null;let n={...t,truth:{fraudulent:!0,disputed:!1}},a=e.payments.items.map(e=>e.id===r?n:e);return{state:{...e,payments:{...e.payments,items:a}},done:`approve`}}case`disputes`:{let t=e.disputes.items.find(e=>e.id===r);if(t===void 0)return null;let n=Ii(t,a);if(n===null)return null;let i=e.disputes.items.map(e=>e.id===r?{...e,available:n}:e);return{state:{...e,disputes:{...e.disputes,items:i}},done:`accept`}}case`settlement`:return cn(e).length>0?{state:e,done:`skip`}:null;case`applications`:{if(tt(e,r)===void 0)return null;let t=$e(e),n=t.applications.map(e=>e.id===r?{...e,truth:{sound:!0}}:e);return{state:{...e,onboarding:{...t,applications:n}},done:`decline`}}}}function Ri(e,t){return Ii(e,t)!==null}function zi(e){let t=e.disputes.nonFraudReasonWeights;return _.reduce((e,n)=>t[n]>t[e]?n:e)}function Bi(e,t,n){let r=e.story.firstMistake;if(r===null||r.status!==`waiting`)return e;let i=e.staff.members.find(e=>e.id===r.staffId);if(i===void 0||n.staff.roles[i.role].station!==`disputes`||e.incidents.benched.includes(r.staffId))return e;let a=new Set(e.work.escalations.map(e=>e.itemId)),o=e=>e.status===`open`&&e.deadlineDay>=t&&(e.heldBy===i.id||e.heldBy===`player`&&!a.has(e.id));if(e.disputes.items.some(e=>o(e)&&Ri(e,n)))return e;let s=t=>e.payments.items.find(e=>e.id===t),c=e.disputes.scheduled.filter(e=>e.arrivalDay<=t);if(c.some(e=>e.reason!==`fraud`||s(e.paymentId)?.signals.threeDs===`authenticated`))return e;let l=new Set([...e.disputes.items.map(e=>e.paymentId),...c.map(e=>e.paymentId)]),u=new Set([...e.refunds.scheduled.map(e=>e.paymentId),...e.refunds.items.map(e=>e.paymentId)]),d=e.payments.items.findLast(e=>e.status===`captured`&&e.decision!==null&&e.decision.day<t&&t-e.decision.day<=n.disputes.windowDays&&!e.truth.fraudulent&&!l.has(e.id)&&!u.has(e.id));if(d===void 0||d.decision===null)return e;let f=e.disputes.scheduled.find(e=>e.paymentId===d.id),p=f===void 0?{paymentId:d.id,reason:zi(n),approvedDay:d.decision.day,arrivalDay:t}:{...f,arrivalDay:t},m=f===void 0?[...e.disputes.scheduled,p]:e.disputes.scheduled.map(e=>e===f?p:e),h=e.payments.items.map(e=>e===d?{...e,truth:{...e.truth,disputed:!0}}:e);return{...e,payments:{...e.payments,items:h},disputes:{...e.disputes,scheduled:m}}}function Vi(e,t,n,r,i){let a=e.story.firstMistake,o={...e,story:{...e.story,firstMistake:{...a,status:`forced`,decisionId:t}}};if(n===`authorisation`){let e=o.disputes.scheduled.find(e=>e.paymentId===r);if(e===void 0)throw RangeError(`no chargeback scheduled on ${r}`);let t=e.approvedDay+i.incidents.firstMistakeChargebackDays;o={...o,disputes:{...o.disputes,scheduled:o.disputes.scheduled.map(n=>n===e?{...n,arrivalDay:t}:n)}}}return o}function Hi(e,t){let n=e.story.firstMistake;if(n===null||n.status===`met`)return{state:e,events:[]};let r=t.find(e=>e.type===`incidentRaised`&&e.staffId===n.staffId);if(r===void 0)return{state:e,events:[]};let i=r.incidentId,a=e.incidents.items.find(e=>e.id===i),o={...n,status:`met`,incidentId:i,incidentDay:a?.day??e.clock.day};return{state:{...e,story:{...e.story,firstMistake:o}},events:[{type:`firstMistakeMet`,staffId:n.staffId,incidentId:i,forced:n.decisionId!==null}]}}var Ui=(e,t,n,r)=>e<n||e===n&&t<=r;function Wi(e,t,n){return{...e,postings:e.postings.filter(e=>Ui(e.day,e.minute,t,n))}}function Gi(e){let t=new Map;for(let n of e.disputes.items)t.set(n.debitPostingId,n),n.recovery?.postingId!=null&&t.set(n.recovery.postingId,n),n.outcome?.returnPostingId!=null&&t.set(n.outcome.returnPostingId,n);return t}function Ki(e,t){let n=Object.fromEntries(g.map(e=>[e,0])),r=Gi(e);for(let e of t){let t=e.lines.filter(e=>e.account===`chargebackLosses`||e.account===`chargebackFees`);if(t.length===0)continue;let i=r.get(e.id);if(i===void 0)throw RangeError(`posting ${e.id} moves chargeback losses for no chargeback`);for(let e of t)n[i.reason]+=e.amount}return n}function qi(e,t,n){let r=null;for(let i of e){let e=0,a=0;for(let r of i.costs){if(!Ui(r.day,r.minute,t,n))continue;let i=Wr[r.cause];i===`lost`?e+=r.amount:i===`forgone`&&(a+=r.amount)}e+a>0&&(r===null||e+a>r.lost+r.forgone)&&(r={incidentId:i.id,lost:e,forgone:a})}return r}function Ji(e,t,n){let r=Wi(e.ledger,t.day,t.minute),i=(e,n)=>Ui(e,n,t.day,t.minute),a=0,o=0;for(let t of e.settlement.batches)if(i(t.day,t.minute))for(let e of t.merchants)a+=e.captures,o+=e.gross;let s=Ki(e,r.postings),c=F(r,`fines`),l=g.reduce((e,t)=>e+s[t],c),u=0;for(let t of e.merchants)u-=F(r,`merchant:${t.id}:reserve`);let d=e.bank.assessments.findLast(e=>i(e.day,e.minute));return{review:t,firstIncidentId:n,settledPayments:a,settledVolume:o,margin:0-F(r,`margin`),chargebackLosses:s,fines:c,totalLosses:l,reservesHeld:u,collateralHeld:F(r,`collateral`),collateralRequired:d===void 0?null:d.required,costliest:qi(e.incidents.items,t.day,t.minute),open:!0}}function Yi(e){if((e.story.firstReview??null)!==null||e.bank.runEnd!==null)return{state:e,events:[]};let t=e.incidents.items[0];if(t===void 0)return{state:e,events:[]};let n=e.bank.reviews.find(e=>e.day>=t.day);if(n===void 0)return{state:e,events:[]};let r=Ji(e,n,t.id);return{state:{...e,story:{...e.story,firstReview:r}},events:[{type:`firstReviewReported`,period:n.period,incidentId:t.id}]}}function Xi(e){return e.story.firstReview?.open===!0}function Zi(e){return Xi(e)?null:`no first-review report is showing`}function Qi(e){let t=e.story.firstReview;return{state:{...e,story:{...e.story,firstReview:{...t,open:!1}}},events:[{type:`firstReviewClosed`,period:t.review.period}]}}var $i=[`reviewPayment`,`respondChargeback`,`runSettlement`],ea=Object.freeze([`welcome`,...$i]),ta=e=>({reviewPayment:e,respondChargeback:e,runSettlement:e}),na=Object.freeze({active:!1,steps:Object.freeze(ta(`skipped`)),prompt:null,chargebackPaymentId:null}),ra=Object.freeze({active:!0,steps:Object.freeze(ta(`waiting`)),prompt:`welcome`,chargebackPaymentId:null}),ia=Object.freeze({welcome:{heading:`Your first day`,body:`You run a small payments company from your garage. Three short prompts show you each job once: review a payment, answer a chargeback, run settlement. The clock stops while a prompt shows.`,station:null},reviewPayment:{heading:`Review a payment`,body:`A payment is waiting in the Authorisation queue. Read its signals: card age, card country against IP country, 3-D Secure, the risk score. Approve it to earn your margin, decline it as fraud, or hold it until later today.`,station:`authorisation`},respondChargeback:{heading:`Respond to a chargeback`,body:`A cardholder’s bank has charged back a payment you approved. The amount and the fee have already left your cash. Open Disputes: accept the loss, or fight it with evidence the merchant can supply, before the evidence deadline.`,station:`disputes`},runSettlement:{heading:`Run settlement`,body:`Before the 17:00 cutoff, run today’s settlement batch. It pays the merchants for today’s captures, less fees and their reserve, on the next business day. Miss the cutoff and their payouts are late.`,station:`settlement`}});function aa(e){return e.tutorial.active&&e.tutorial.prompt!==null}function oa(e,t){let n=t.clock,r=n.cutoffMinute-n.openMinute;return Math.ceil((e-n.openMinute)*n.realMsPerBusinessDay/r)}function sa(e,t,n){if(e.tutorial.steps[t]!==`waiting`)return!1;switch(t){case`reviewPayment`:return tr(e).length>0;case`respondChargeback`:return In(e).length>0;case`runSettlement`:return e.settlement.lastRunDay!==e.clock.day&&R(e.clock,n.clock)>=n.tutorial.settlementPromptMinute}}function ca(e,t){let n=e.tutorial;if(!n.active||n.prompt!==null||e.bank.runEnd!==null)return{state:e,events:[]};let r=$i.find(n=>sa(e,n,t));return r===void 0?{state:e,events:[]}:{state:{...e,tutorial:{...n,prompt:r,steps:{...n.steps,[r]:`prompted`}}},events:[{type:`tutorialPrompted`,step:r}]}}function la(e,t){let n=e.tutorial;if(!n.active||n.prompt!==null)return null;let r=e.clock.msIntoDay,i=[];n.steps.reviewPayment===`waiting`&&tr(e).length===0&&e.payments.scheduled.length>0&&i.push(e.payments.scheduled[0].arrivalMs+1),n.steps.runSettlement===`waiting`&&e.settlement.lastRunDay!==e.clock.day&&i.push(oa(t.tutorial.settlementPromptMinute,t));let a=i.filter(e=>e>r).map(e=>e-r);return a.length===0?null:Math.min(...a)}function ua(e,t){return!e.active||$i.some(t=>e.steps[t]===`waiting`||e.steps[t]===`prompted`)?e:(t.push({type:`tutorialFinished`}),{...e,active:!1,prompt:null})}function da(e,t){let n=e.tutorial;if(!n.active||n.steps[t]===`done`||n.steps[t]===`skipped`)return{state:e,events:[]};let r=[{type:`tutorialStepDone`,step:t}],i=ua({...n,prompt:n.prompt===t?null:n.prompt,steps:{...n.steps,[t]:`done`}},r);return{state:{...e,tutorial:i},events:r}}function fa(e,t){return typeof t!=`string`||!ea.includes(t)?`step must be a tutorial prompt`:!e.tutorial.active||e.tutorial.prompt!==t?`no ${t} prompt is showing`:null}function pa(e,t){let n=fa(e,t);if(n!==null)throw RangeError(n);return{state:{...e,tutorial:{...e.tutorial,prompt:null}},events:[{type:`tutorialPromptDismissed`,step:t}]}}function ma(e){let t=e.tutorial;if(!t.active)return{state:e,events:[]};let n={...t.steps};for(let e of $i)(n[e]===`waiting`||n[e]===`prompted`)&&(n[e]=`skipped`);return{state:{...e,tutorial:{...t,active:!1,prompt:null,steps:n}},events:[{type:`tutorialSkipped`}]}}function ha(e){let t=e.tutorial;return t.active&&t.chargebackPaymentId===null&&(t.steps.respondChargeback===`waiting`||t.steps.respondChargeback===`prompted`)}function ga(e){return e.truth.fraudulent||e.truth.disputed?e:{...e,truth:{...e.truth,disputed:!0}}}function _a(e,t,n){let r=e.disputes.scheduled.find(e=>e.paymentId===t);if(r===void 0)throw RangeError(`no chargeback scheduled on ${t}`);let i=r.approvedDay+n.tutorial.chargebackDelayDays;return{...e,disputes:{...e.disputes,scheduled:e.disputes.scheduled.map(e=>e===r?{...e,arrivalDay:i}:e)},tutorial:{...e.tutorial,chargebackPaymentId:t}}}var va=[`yourRule`,`slip`,`judgement`],ya=Object.freeze({yourRule:`your rule`,slip:`slip`,judgement:`judgement`});function ba(e,t){return t.slipBaseBps-t.slipPerSkillBps*(e-1)}function xa(e,t){return Math.max(0,e-t)}function Sa(e,t,n,r){let i=E(xa(t,n),r.overloadSlipBps,n);return Math.min(r.maxSlipBps,ba(e,r)+i)}function Ca(e,t){return t.judgementBaseBps-t.judgementPerSkillBps*(e-1)}function wa(e,t){switch(t){case`approve`:return`decline`;case`decline`:return`approve`;case`accept`:return`fight`;case`fight`:return`accept`;case`run`:return e===`settlement`?`skip`:null;case`escalate`:return null}}function Ta(e,t){let n=tt(e,t);if(n===void 0)throw RangeError(`no application ${t}`);return n}function Ea(e,t){return{businessType:e.type,riskCategory:t.merchants.types[e.type].riskCategory,monthsTrading:e.signals.monthsTrading,websiteCheck:e.signals.websiteCheck,directorCheck:e.signals.directorCheck,expectedMonthlyVolume:e.signals.expectedMonthlyVolumePence,averageTicket:e.signals.averageTicketPence}}function Da(e){let t=new Set(e.work.escalations.filter(e=>e.station===`applications`).map(e=>e.itemId));return et(e).filter(e=>!t.has(e.id))}var Oa={station:`applications`,queue:e=>Da(e).map(e=>e.id),queueSize:(e,t,n)=>Math.ceil(Da(e).length/n),signals:(e,t,n)=>Ea(Ta(e,t),n),rightCall:(e,t)=>Ta(e,t).truth.sound?`approve`:`decline`,costly:(e,t,n)=>{let r=Ta(e,t);return n===`approve`&&!r.truth.sound||n===`decline`&&r.truth.sound},deadline:(e,t,n)=>({day:Ta(e,t).expiresDay,minute:n.clock.cutoffMinute}),apply(e,t,n,r,i){let a=r.id;if(n===`escalate`)return{state:e,events:[]};if(n===`decline`)return ft(e,t,a,i);if(n!==`approve`)throw RangeError(`an underwriter cannot ${n} an application`);return dt(e,t,i.reserves.starting[Ta(e,t).type],a,i)}};function ka(e,t){let n=e.payments.items.find(e=>e.id===t);if(n===void 0)throw RangeError(`no payment ${t}`);return n}function Aa(e,t,n){let r=nr(e,t.merchantId),i=t.signals;return{amount:i.amount,riskScore:i.riskScore,crossBorder:i.cardCountry===i.ipCountry?`no`:`yes`,threeDs:i.threeDs,cardAgeDays:i.cardAgeDays,velocity24h:i.velocity24h,merchantMonths:r.monthsTrading,merchantRisk:Ge(n.merchants,r.type).riskCategory}}var ja={station:`authorisation`,queue:e=>e.payments.items.filter(e=>e.status===`pending`).map(e=>e.id),queueSize:(e,t,n)=>Math.ceil(e.payments.items.filter(e=>e.status===`pending`).length/n),signals:(e,t,n)=>Aa(e,ka(e,t),n),rightCall:(e,t)=>ka(e,t).truth.fraudulent?`decline`:`approve`,costly:(e,t,n)=>{let r=ka(e,t);return n===`approve`&&r.truth.fraudulent||n===`decline`&&!r.truth.fraudulent},deadline:(e,t,n)=>({day:e.clock.day,minute:n.clock.cutoffMinute}),apply(e,t,n,r,i){let a=r.id;if(n===`escalate`)return sr(e,t,`hold`,i);if(n===`decline`)return sr(e,t,`decline`,i,a);if(n!==`approve`)throw RangeError(`a payments analyst cannot ${n} a payment`);let o=sr(e,t,`approve`,i,a),s=ka(o.state,t);return{state:nn(jn(o.state,s,i),s,i),events:o.events}}},Ma=e=>`settlement-day-${e}`;function Na(e){let t=cn(e);return{capturesWaiting:t.length,amountWaiting:t.reduce((e,t)=>e+t.signals.amount,0)}}function Pa(e,t){let n=e.clock.day;return e.settlement.lastRunDay===n||e.work.decisions.some(e=>e.station===`settlement`&&e.day===n)?!1:hn(e,t).length>0}var Fa={authorisation:ja,disputes:Mi,settlement:{station:`settlement`,queue:(e,t,n)=>Pa(e,n)?[Ma(e.clock.day)]:[],queueSize:(e,t,n,r)=>+!!Pa(e,r),signals:e=>Na(e),rightCall:()=>`run`,costly:()=>!1,deadline:(e,t,n)=>({day:e.clock.day,minute:n.clock.cutoffMinute}),apply(e,t,n,r,i){if(n===`escalate`||n===`skip`)return{state:e,events:[]};if(n!==`run`)throw RangeError(`a settlement analyst cannot ${n} settlement`);let a=vn(e,i,r.id),o=a.state.settlement.batches[a.state.settlement.batches.length-1],s=Ht(a.state,o.id,{day:e.clock.day,minute:R(e.clock,i.clock)},i);return{state:s.state,events:[...a.events,...s.events]}}},applications:Oa};function Ia(e){return{rng:de((e^528734635)>>>0),day:1,worked:[],rules:[],decisions:[],escalations:[],missed:[],nextDecision:1,nextEscalation:1}}function La(e,t){let n=t.staff.roles[e.role].station;return ur.includes(n)?n:null}function Ra(e,t){return e.work.rules.find(e=>e.staffId===t)?.ruleSet??mr}function za(e,t,n,r){if(typeof t!=`string`)return`staff id must be text`;let i=e.staff.members.find(e=>e.id===t);if(i===void 0)return`no staff member ${t.slice(0,32)}`;let a=La(i,r);if(a===null)return`${i.name} has no queue to work by rules yet`;if(!_t(e,a))return`${i.name} has no queue to work by rules: merchants arrive pre-approved`;let o=Ar(n,a,r);return typeof o==`string`?o:{staffId:i.id,ruleSet:o}}function Ba(e,t,n,r){let i={staffId:t,ruleSet:n,...r},a=[...e.work.rules.filter(e=>e.staffId!==t),i];return{state:{...e,work:{...e.work,rules:a}},events:[{type:`rulesSet`,staffId:t,rules:n.rules.length,fallback:n.fallback.action}]}}function Va(e,t){return e.work.day===e.clock.day?e.work.worked.find(e=>e.staffId===t)?.count??0:0}function Ha(e,t,n){return Math.floor(e*t/n.clock.realMsPerBusinessDay)}function Ua(e,t,n){return e.staff.members.filter(r=>La(r,n)===t&&!ai(e,r.id))}function Wa(e){return new Set(e.work.escalations.map(e=>e.itemId))}function Ga(e,t){let n=e.work.day===e.clock.day?e.work.worked:[],r=n.find(e=>e.staffId===t)?.count??0,i=[...n.filter(e=>e.staffId!==t),{staffId:t,count:r+1}];return{...e,work:{...e.work,day:e.clock.day,worked:i}}}function Ka(e,t,n,r,i,a){let o=Fa[n],s=Ra(e,t.id),c=Tr(s,o.signals(e,r,i)),l=o.queueSize(e,t,Ua(e,n,i).length,i),u=Li(e,t,n,r,c.action,i),d=u?.state??e,f=d.work.rng,p,m=null,h=0;if(c.action===`judgement`){let e=o.rightCall(d,r,i);if(h=Ca(t.skill,i.work),u!==null)p=u.done;else{let t=he(f,h);f=t.rng;let r=wa(n,e);p=t.value&&r!==null?r:e}p!==e&&(m=`judgement`)}else if(c.action===`escalate`)p=`escalate`;else{if(h=Sa(t.skill,l,t.capacity,i.work),u!==null)p=u.done;else{let e=he(f,h);f=e.rng;let t=wa(n,c.action);p=e.value&&t!==null?t:c.action}p===c.action?o.costly(d,r,p,i)&&(m=`yourRule`):m=`slip`}let g=t.id,_=o.deadline(d,r,i),v={day:d.clock.day,minute:R(d.clock,i.clock)},y=o.apply({...d,work:{...d.work,rng:f}},r,p,t,i);a.push(...y.events);let b=`dec-${d.work.nextDecision}`,x={id:b,staffId:g,station:n,itemId:r,...v,source:c.source,rule:c.source.kind===`rule`?s.rules[c.source.index]:null,fallback:c.source.kind===`fallback`?s.fallback:null,intended:c.action,done:p,mistake:m,errorBps:h,queue:l,capacity:t.capacity},S=Ga(y.state,g),C=S.work;if(C={...C,decisions:[...C.decisions,x],nextDecision:C.nextDecision+1},a.push({type:`staffDecided`,decisionId:b,staffId:g,station:n,itemId:r,done:p,mistake:m}),p===`escalate`){let e={id:`esc-${C.nextEscalation}`,decisionId:b,staffId:g,station:n,itemId:r,...v,deadlineDay:_.day,deadlineMinute:_.minute};C={...C,escalations:[...C.escalations,e],nextEscalation:C.nextEscalation+1},a.push({type:`itemEscalated`,escalationId:e.id,staffId:g,station:n,itemId:r,deadlineDay:_.day,deadlineMinute:_.minute})}return S={...S,work:C},u===null?S:Vi(S,b,n,r,i)}function qa(e,t,n){let r=[];if(e.staff.members.length===0)return{state:e,events:r};let i=ji(e,Ua(e,`disputes`,n),Wa(e)),a=oa(n.work.settlementRunMinute,n),o=Ua(i,`settlement`,n)[0];for(let e of i.staff.members){let s=La(e,n);if(s===null||ai(i,e.id))continue;let c=Fa[s],l=s===`settlement`?+(e===o&&t>=a):Ha(e.capacity,t,n)-Va(i,e.id);for(;l>0;){let[t]=c.queue(i,e,n);if(t===void 0)break;i=Ka(i,e,s,t,n,r),--l}}return{state:i,events:r}}function Ja(e,t){if(e.staff.members.length===0)return null;let n=e.clock.msIntoDay,r=t.clock.realMsPerBusinessDay,i=[],a=Wa(e);Ua(e,`settlement`,t)[0]!==void 0&&i.push(oa(t.work.settlementRunMinute,t));for(let n of e.staff.members){let o=La(n,t);if(o===null||o===`settlement`||ai(e,n.id)||!(o===`disputes`?e.disputes.items.some(e=>e.status===`open`&&(e.heldBy===n.id||e.heldBy===`player`&&!a.has(e.id))):Fa[o].queue(e,n,t).length>0))continue;let s=Va(e,n.id);s>=n.capacity||i.push(Math.ceil((s+1)*r/n.capacity))}let o=i.filter(e=>e>n&&e<=r).map(e=>e-n);return o.length===0?null:Math.min(...o)}function Ya(e,t){let n=[],r=[];for(let e of t)e.type===`chargebackLostByDefault`&&e.heldBy!==`player`&&(r.push({staffId:e.heldBy,chargebackId:e.chargebackId,deadlineDay:e.deadlineDay,mistake:`slip`}),n.push({type:`deadlineMissed`,staffId:e.heldBy,chargebackId:e.chargebackId,deadlineDay:e.deadlineDay}));return r.length===0?{state:e,events:n}:{state:{...e,work:{...e.work,missed:[...e.work.missed,...r]}},events:n}}function Xa(e,t){switch(t.station){case`authorisation`:return e.payments.items.find(e=>e.id===t.itemId)?.status===`held`;case`disputes`:{let n=e.disputes.items.find(e=>e.id===t.itemId);return n!==void 0&&n.status===`open`&&e.clock.day<=n.deadlineDay}case`settlement`:return t.itemId===Ma(e.clock.day)&&e.settlement.lastRunDay!==e.clock.day;case`applications`:return tt(e,t.itemId)?.status===`pending`}}function Za(e){return e.work.escalations.filter(t=>Xa(e,t)).sort((e,t)=>e.deadlineDay-t.deadlineDay||e.deadlineMinute-t.deadlineMinute||e.day-t.day||e.minute-t.minute)}function Qa(e,t,n={}){let r=Je(de(e),t.merchants,t.reserves),i=t.money.startingCashPence,{ledger:a}=P(N,{day:Ee.day,minute:R(Ee,t.clock),memo:`Founder pays in starting capital`,lines:[{account:`cash`,amount:i},{account:`founderCapital`,amount:-i}]});return $n({stateVersion:2,paramsVersion:t.version,seed:e,rng:r.rng,clock:Ee,ledger:a,merchants:r.merchants,merchantRng:de((e^0x3c6ef372)>>>0),payments:Gn,settlement:sn,reserves:Oe,disputes:Dn(e),refunds:tn(e),bank:jt,tutorial:n.tutorial===!0?ra:na,staff:bt(e),payroll:xi,work:Ia(e),incidents:Kr,onboarding:Qe(e,n.onboarding!==!1,t),story:Ni,appliedCommandIds:[],companyName:``},Ee.day,t)}var $a=class extends Error{};function eo(e){if(typeof e!=`object`||!e)return!1;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function to(e,t){return Object.keys(e).length===t.length&&t.every(t=>Object.hasOwn(e,t))}function no(e){for(let t=0;t<e.length;t++){let n=e.charCodeAt(t);if(n<32||n>=127&&n<=159)return!0}return!1}var ro={setCompanyName(e,t){if(!eo(t)||typeof t.name!=`string`)throw new $a(`name must be text`);let n=t.name.trim();if(n.length>40)throw new $a(`name must be at most 40 characters`);if(no(n))throw new $a(`name must not contain control characters`);return{state:{...e,companyName:n},events:[{type:`companyNamed`,name:n}]}},approvePayment(e,t,n){let r=oo(e,t,`approve`,n),i=r.state.payments.items.find(e=>e.id===t.paymentId);if(i===void 0)throw RangeError(`no payment ${t.paymentId}`);let a=ha(r.state),o=r.state;if(a){let e=ga(i);o={...o,payments:{...o.payments,items:o.payments.items.map(t=>t.id===e.id?e:t)}},i=e}return o=jn(o,i,n),a&&(o=_a(o,i.id,n)),{state:nn(o,i,n),events:r.events}},declinePayment:(e,t,n)=>oo(e,t,`decline`,n),holdPayment:(e,t,n)=>oo(e,t,`hold`,n),runSettlement(e,t,n){if(!eo(t)||Object.keys(t).length!==0)throw new $a(`settlement takes no options`);let r=gn(e);if(r!==null)throw new $a(r);let i=vn(e,n),a=i.state.settlement.batches[i.state.settlement.batches.length-1],o={day:e.clock.day,minute:R(e.clock,n.clock)},s=Ht(i.state,a.id,o,n);return{state:s.state,events:[...i.events,...s.events]}},setReserve(e,t,n){if(!eo(t))throw new $a(`merchant id must be text`);let r=Be(t.reserve,n.reserves);if(typeof r==`string`)throw new $a(r);let i=He(e,t.merchantId,r);if(i!==null)throw new $a(i);return Ue(e,t.merchantId,r,n)},acceptChargeback(e,t,n){if(!eo(t))throw new $a(`chargeback id must be text`);let r=Rn(e,t.chargebackId);if(r!==null)throw new $a(r);return Vn(e,t.chargebackId,n,`player`)},fightChargeback(e,t,n){if(!eo(t))throw new $a(`chargeback id must be text`);let r=Rn(e,t.chargebackId);if(r!==null)throw new $a(r);let i=e.disputes.items.find(e=>e.id===t.chargebackId),a=Ln(t.evidence,i);if(typeof a==`string`)throw new $a(a);return Hn(e,i.id,a,n,`player`)},dismissTutorialPrompt(e,t){if(!eo(t))throw new $a(`step must be a tutorial prompt`);let n=fa(e,t.step);if(n!==null)throw new $a(n);return pa(e,t.step)},skipTutorial(e,t){if(!eo(t)||Object.keys(t).length!==0)throw new $a(`skipping the tutorial takes no options`);if(!e.tutorial.active)throw new $a(`the tutorial is not running`);return ma(e)},hire(e,t,n){if(!eo(t))throw new $a(`candidate id must be text`);let r=Ot(e,t.candidateId,n);if(r!==null)throw new $a(r);let i=kt(e,t.candidateId,{day:e.clock.day,minute:R(e.clock,n.clock)},n),a=i.state.staff.members[i.state.staff.members.length-1];return{state:Pi(i.state,a),events:i.events}},dismissHirePrompt(e,t){if(!eo(t)||Object.keys(t).length!==0)throw new $a(`closing the hiring prompt takes no options`);if(!e.staff.prompt)throw new $a(`no hiring prompt is showing`);return At(e)},setRules(e,t,n){if(!eo(t)||!to(t,[`staffId`,`rules`]))throw new $a(`rules take a staff id and a rule set`);let r=za(e,t.staffId,t.rules,n);if(typeof r==`string`)throw new $a(r);return Ba(e,r.staffId,r.ruleSet,{day:e.clock.day,minute:R(e.clock,n.clock)})},respondToIncident(e,t,n){if(!eo(t)||!(to(t,[`incidentId`,`response`])||to(t,[`incidentId`,`response`,`station`])))throw new $a(`a response takes an incident id, a response and, for a move, a station`);let r=fi(e,t.incidentId,t.response,t.station,n);if(r!==null)throw new $a(r);return _i(e,t.incidentId,t.response,t.station??null,n)},giveQueueBack(e,t){if(!eo(t)||!to(t,[`staffId`]))throw new $a(`giving a queue back takes a staff id`);let n=vi(e,t.staffId);if(n!==null)throw new $a(n);return yi(e,t.staffId)},approveApplication(e,t,n){if(!eo(t)||!to(t,[`applicationId`,`reserve`]))throw new $a(`approving takes an application id and a reserve setting`);let r=ut(e,t.applicationId);if(r!==null)throw new $a(r);let i=Be(t.reserve,n.reserves);if(typeof i==`string`)throw new $a(i);return dt(e,t.applicationId,i,`player`,n)},declineApplication(e,t,n){if(!eo(t)||!to(t,[`applicationId`]))throw new $a(`declining takes an application id`);let r=ut(e,t.applicationId);if(r!==null)throw new $a(r);return ft(e,t.applicationId,`player`,n)},keepPlaying(e,t){if(!eo(t)||Object.keys(t).length!==0)throw new $a(`keeping playing takes no options`);let n=Zi(e);if(n!==null)throw new $a(n);return Qi(e)}},io={approvePayment:`reviewPayment`,declinePayment:`reviewPayment`,holdPayment:`reviewPayment`,acceptChargeback:`respondChargeback`,fightChargeback:`respondChargeback`,runSettlement:`runSettlement`};function ao(e,t,n){let r=io[t],i=r===void 0?{state:e,events:[]}:da(e,r),a=r===void 0?{state:i.state,events:[]}:Et(i.state,r,{day:e.clock.day,minute:R(e.clock,n.clock)},n),o=ca(a.state,n);return{state:o.state,events:[...i.events,...a.events,...o.events]}}function oo(e,t,n,r){if(!eo(t))throw new $a(`payment id must be text`);let i=ir(e,t.paymentId,n);if(i!==null)throw new $a(i);return sr(e,t.paymentId,n,r)}function so(e,t,n){let r=t;if(!eo(r)||typeof r.id!=`string`||r.id===``||r.id.length>64)return{state:e,events:[{type:`commandRejected`,id:eo(r)&&typeof r.id==`string`?r.id:``,reason:`command id must be 1 to 64 characters`}]};let{id:i}=r;if(e.appliedCommandIds.includes(i))return{state:e,events:[{type:`commandIgnored`,id:i,reason:`already applied`}]};if(typeof r.type!=`string`||!Object.hasOwn(ro,r.type))return{state:e,events:[{type:`commandRejected`,id:i,reason:`unknown command type ${JSON.stringify(r.type)}`}]};if(e.bank.runEnd!==null)return{state:e,events:[{type:`commandRejected`,id:i,reason:`the run has ended`}]};let a=ro[t.type],o;try{o=a(e,t.payload,n)}catch(t){if(t instanceof $a)return{state:e,events:[{type:`commandRejected`,id:i,reason:t.message}]};throw t}let s=qt(e,o.state),c=ni(s.state,o.events,n),l=ao(c.state,t.type,n);return{state:{...l.state,appliedCommandIds:[...e.appliedCommandIds,i]},events:[{type:`commandApplied`,id:i,commandType:t.type},...o.events,...s.events,...c.events,...l.events]}}function co(e,t,n){let r=cr(e,t,n),i=Sn(r.state,t,n),a=Wn(i.state,t,n),o=ht(a.state,t),s=Ya(o.state,a.events),c=wi(s.state,t,n),l=c.state.bank.runEnd===null?Wt(c.state,t,n):{state:c.state,events:[]},u=Dt(l.state,t,n);return{state:u.state,events:[...r.events,...i.events,...a.events,...o.events,...s.events,...c.events,...l.events,...u.events]}}function lo(e,t,n){let r=bi(e,t,n),i=Xe(r.state,t,n),a=new Set(i.events.map(e=>e.merchantId)),o=a.size===0?{state:i.state,events:[]}:lr(i.state,a,{day:t,minute:n.clock.openMinute},n),s=mt(o.state,t,n),c=xn(s.state,t,n),l=Re(c.state,t,n),u=an(l.state,t,n),d=Un(u.state,t,n),f=Fn(Bi(d.state,t,n),t,n);return{state:$n(f.state,t,n),events:[...r.events,...i.events,...o.events,...s.events,...c.events,...l.events,...u.events,...d.events,...f.events]}}function uo(e,t,n){let r=fo(e,t,n);if(r.state===e)return r;let i=ni(r.state,r.events,n),a=Hi(i.state,i.events),o=Yi(a.state);return o.state===r.state?r:{state:o.state,events:[...r.events,...i.events,...a.events,...o.events]}}function fo(e,t,n){let r=De(e.clock,t,n.clock);if(r.clock===e.clock)return{state:e,events:r.events};if(e.bank.runEnd!==null||aa(e))return{state:e,events:[]};let i=[],a=ca(e,n);if(a.events.length>0)return a;let o=e,s=t;for(;;){let e=la(o,n),t=Ja(o,n),r=Math.min(s,z(o.clock,n.clock),e??2**53-1,t??2**53-1),a=[];if(o=er(o,o.clock.msIntoDay+r,a),i.push(...a),o.staff.members.length>0){let e=o.clock.msIntoDay+r,t={day:o.clock.day,msIntoDay:Math.min(e,n.clock.realMsPerBusinessDay-1)},a=qa({...o,clock:t},e,n),s={...a.state,clock:o.clock};if(a.events.length===0)a.state.disputes!==o.disputes&&(o=s);else{let e=qt(o,s);if(o=e.state,i.push(...a.events,...e.events),o.bank.runEnd!==null)return{state:o,events:i}}}let c=De(o.clock,r,n.clock);s-=r,o={...o,clock:c.clock};for(let e of c.events){i.push(e);let t=e.type===`dayEnded`?co(o,e.day,n):lo(o,e.day,n),r=qt(o,t.state);if(o=r.state,i.push(...t.events,...r.events),o.bank.runEnd!==null)return{state:o,events:i}}let l=ca(o,n);if(o=l.state,i.push(...l.events),l.events.length>0||s===0)return{state:o,events:i}}}function po(e,t){let n=e,r=new Set,i=e=>{let t=e.state!==n;if(n=e.state,t||e.events.length>0)for(let t of r)t(n,e.events);return e.events};return{get state(){return n},dispatch:e=>i(so(n,e,t)),advance:e=>i(uo(n,e,t)),replace:e=>void i({state:e,events:[]}),subscribe(e){return r.add(e),()=>r.delete(e)}}}function mo(e){if(!/^[a-z0-9]{1,16}$/.test(e))throw RangeError(`session must be 1 to 16 lowercase letters or digits`);let t=1;return(n,r)=>({id:`${e}-${t++}`,type:n,payload:r})}var ho=1e3,go=class{accumulator=0;last=null;handle=null;options;constructor(e){if(!Number.isSafeInteger(e.stepMs)||e.stepMs<=0)throw RangeError(`stepMs must be a positive whole number`);if(!(e.maxFrameMs>=e.stepMs))throw RangeError(`maxFrameMs must be at least stepMs`);this.options=e}get running(){return this.handle!==null}start(){this.running||(this.last=null,this.handle=this.options.scheduler.request(this.onFrame))}stop(){this.handle!==null&&this.options.scheduler.cancel(this.handle),this.handle=null,this.last=null}advance(e){let t=Number.isNaN(e)?0:Math.min(Math.max(e,0),this.options.maxFrameMs);this.accumulator+=t;let n=0;for(;this.accumulator>=this.options.stepMs;)this.accumulator-=this.options.stepMs,this.options.onStep(this.options.stepMs),n+=1;return n}onFrame=e=>{this.last!==null&&this.advance(e-this.last),this.last=e,this.options.onFrame?.(),this.handle!==null&&(this.handle=this.options.scheduler.request(this.onFrame))}},_o={"no-webgl2":`This browser cannot show the 3D garage (it has no WebGL2), so you are playing at the 2D desk. Same game, same save: every station is here.`,"context-lost":`The 3D view stopped and did not come back within 3 seconds, so you are now playing at the 2D desk. Same game, same save: nothing was lost.`};function vo({desk2d:e,fallback:t}){return e?{scene:`2d`,reason:null}:t===null?{scene:`3d`,reason:null}:{scene:`2d`,reason:_o[t]}}var yo=[`title`,`menu`,`hidden`,`tutorial`,`hiring`,`rules`,`report`],bo=[`tutorial`];function xo(e){if(!yo.includes(e))throw RangeError(`unknown pause reason ${JSON.stringify(e)}`)}var So=class{held=new Set;onChange;worldWatchers=[];constructor(e,t=[]){for(let e of t)xo(e),this.held.add(e);this.onChange=e}get running(){return this.held.size===0}get worldLive(){for(let e of this.held)if(!bo.includes(e))return!1;return!0}watchWorld(e){this.worldWatchers.push(e)}get reasons(){return yo.filter(e=>this.held.has(e))}isHeld(e){return this.held.has(e)}hold(e){xo(e);let t=this.running,n=this.worldLive;this.held.add(e),t&&this.onChange(!1),this.tellWorld(n)}release(e){xo(e);let t=this.worldLive;this.held.delete(e)&&(this.running&&this.onChange(!0),this.tellWorld(t))}tellWorld(e){let t=this.worldLive;if(t!==e)for(let e of this.worldWatchers)e(t)}};function Co(e){return Math.max(1,e-1)}function wo(e){let t=new Map,n=e=>{if(e.clock.msIntoDay!==0||e.bank.runEnd!==null||t.has(e.clock.day))return;t.set(e.clock.day,e);let n=[...t.keys()].sort((e,t)=>e-t);for(let e of n.slice(0,Math.max(0,n.length-3)))t.delete(e)};return n(e),{record:n,target(e){let n=e.bank.runEnd;if(n===null)return null;let r=t.get(Co(n.day));return r===void 0?null:r.companyName===e.companyName?r:{...r,companyName:e.companyName}},rewound(e){for(let n of[...t.keys()])n>e.clock.day&&t.delete(n);n(e)},reset(e){t.clear(),n(e)},get days(){return[...t.keys()].sort((e,t)=>e-t)}}}function To(e,t,n){let r=wo(e.state);return e.subscribe(e=>r.record(e)),{onRewind(){let t=r.target(e.state);t!==null&&(r.rewound(t),e.replace(t))},onNewGame(){let i=e.state.companyName,a=Qa(n.newSeed(),t,{tutorial:!0,onboarding:n.onboarding!==!1});i!==``&&(a=so(a,n.command(`setCompanyName`,{name:i}),t).state),r.reset(a),e.replace(a)},restart(i){let a=gt(i,n.onboarding!==!1,t).state;r.reset(a),e.replace(a)},rewindDay(){let t=e.state.bank.runEnd;return t!==null&&r.target(e.state)!==null?Co(t.day):null}}}var Eo=`float.founder.settings`,Do=[`auto`,`low`,`medium`,`high`],Oo=Object.freeze({version:1,desk2d:!1,reducedMotion:!1,fov:75,quality:`auto`,sound:!1}),ko={desk2d:e=>typeof e==`boolean`,reducedMotion:e=>typeof e==`boolean`,fov:e=>Number.isSafeInteger(e)&&e>=50&&e<=100,quality:e=>typeof e==`string`&&Do.includes(e),sound:e=>typeof e==`boolean`},Ao=Object.keys(ko);function jo(e){if(typeof e!=`object`||!e)return!1;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function Mo(e){if(e===null||e.length>1024)return Oo;let t;try{t=JSON.parse(e)}catch{return Oo}if(!jo(t)||t.version!==1)return Oo;let n={...Oo};for(let e of Ao)Object.hasOwn(t,e)&&ko[e](t[e])&&(n[e]=t[e]);return n}function No(e){return JSON.stringify(e)}function Po(e,t,n){if(!Object.hasOwn(ko,t)||!ko[t](n))throw RangeError(`${String(t)} cannot be ${JSON.stringify(n)}`);return{...e,[t]:n}}function Fo(e,t){return e.reducedMotion||t}function Io(e){if(e===null)return{settings:Oo,available:!1};try{return{settings:Mo(e.getItem(Eo)),available:!0}}catch{return{settings:Oo,available:!1}}}function Lo(e,t,n,r,i){let a=n;if(e!==null&&t)try{let t=e.getItem(Eo);t!==null&&(a=Mo(t))}catch{}return Po(a,r,i)}function Ro(e,t){if(e===null)return!1;try{return e.setItem(Eo,No(t)),!0}catch{return!1}}Object.freeze({launch:!1,onboarding:!0,reconciliationBreaks:!0,preArbitration:!0,officeMove:!0,sound:!0});var zo={launch:!1,onboarding:!0,reconciliationBreaks:!0,preArbitration:!0,officeMove:!0,sound:!0},Bo=new Set([`__proto__`,`constructor`,`prototype`]),Vo=e=>({check:e});function Ho(e){if(typeof e!=`object`||!e||Array.isArray(e))return!1;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function Uo(e=-(2**53-1),t=2**53-1){return Vo((n,r)=>{if(!Number.isSafeInteger(n))return`${r}: expected a whole number`;let i=n;return i<e||i>t?`${r}: expected a whole number from ${e} to ${t}`:null})}var Wo=Vo((e,t)=>typeof e==`boolean`?null:`${t}: expected true or false`);function Go(e){return Vo((t,n)=>typeof t==`string`?t.length>e?`${n}: text longer than ${e} characters`:null:`${n}: expected text`)}function Ko(e,t=200){return Vo((n,r)=>typeof n!=`string`||n.length>t||!e.test(n)?`${r}: expected text matching ${String(e)}`:null)}function B(...e){return Vo((t,n)=>e.includes(t)?null:`${n}: expected one of ${e.map(e=>JSON.stringify(e)).join(`, `)}`)}function V(e){return Vo((t,n)=>t===null?null:e.check(t,n))}function qo(e,t){return Vo((n,r)=>{let i=e.check(n,r);return i===null||t.check(n,r)===null?null:i})}function Jo(e,t){return!Array.isArray(e)||Object.getPrototypeOf(e)!==Array.prototype?`${t}: expected a list`:Reflect.ownKeys(e).length===e.length+1?null:`${t}: a list with extra keys`}function H(e,t=2**53-1){return Vo((n,r)=>{let i=Jo(n,r);if(i!==null)return i;let a=n;if(a.length>t)return`${r}: more than ${t} items`;for(let t=0;t<a.length;t++){let n=e.check(a[t],`${r}[${t}]`);if(n!==null)return n}return null})}function Yo(...e){return Vo((t,n)=>{let r=Jo(t,n);if(r!==null)return r;let i=t;if(i.length!==e.length)return`${n}: expected ${e.length} items`;for(let t=0;t<e.length;t++){let r=e[t].check(i[t],`${n}[${t}]`);if(r!==null)return r}return null})}var Xo=e=>({optional:e});function Zo(e,t){for(let n of Reflect.ownKeys(e)){if(typeof n!=`string`)return`(a symbol)`;if(Bo.has(n)||!Object.hasOwn(t,n))return n}return null}function U(e){let t=Object.entries(e);return Vo((n,r)=>{if(!Ho(n))return`${r}: expected an object`;let i=Zo(n,e);if(i!==null)return Bo.has(i)?`${r}: prototype key ${i}`:`${r}: unknown key ${JSON.stringify(i)}`;for(let[e,i]of t){let t=`${r}.${e}`;if(`optional`in i){if(Object.hasOwn(n,e)){let r=i.optional.check(n[e],t);if(r!==null)return r}continue}if(!Object.hasOwn(n,e))return`${t}: missing`;let a=i.check(n[e],t);if(a!==null)return a}return null})}function Qo(e,t){let n={};for(let r of e)n[r]=t;return U(n)}function $o(e,t){return Vo((n,r)=>{if(!Ho(n))return`${r}: expected an object`;let i=n[e];return typeof i!=`string`||!Object.hasOwn(t,i)?`${r}.${e}: expected one of ${Object.keys(t).join(`, `)}`:t[i].check(n,r)})}function es(e,t){return Vo((n,r)=>e.check(n,r)??t(n,r))}var W=Go(64),ts=Go(2e3),ns=Uo(0),G=Uo(1),rs=Uo(0,1440),is=1e10,K=Uo(-1e10,is),as=Uo(0,is),os=Uo(0,1e4),ss=Uo(0),cs=Uo(1,S.staff.maxSkill),ls=Uo(0,0xffffffff),us=Ko(/^staff-\d{1,9}$/),ds=qo(B(`player`),us),fs=Ko(RegExp(`^merchant:[a-z0-9-]{1,32}:(${k.join(`|`)})$`)),ps=qo(B(...O),fs),ms=B(...g),hs=B(...v),gs=B(...y),_s=B(...ur),vs=B(...new Set(ur.flatMap(e=>dr[e]))),ys=qo(vs,B(`judgement`)),bs=U({s:Yo(ls,ls,ls,ls)}),xs=U({day:G,msIntoDay:Uo(0,S.clock.realMsPerBusinessDay-1)}),Ss=U({account:ps,amount:K}),Cs=es(U({id:W,seq:Uo(1),currency:B(`GBP`),day:G,minute:rs,memo:ts,lines:H(Ss)}),(e,t)=>e.lines.reduce((e,t)=>e+t.amount,0)===0?null:`${t}: posting does not balance`),ws=U({currency:B(`GBP`),postings:H(Cs),nextSeq:Uo(1)}),Ts=$o(`kind`,{rolling:U({kind:B(`rolling`),bps:os}),fixed:U({kind:B(`fixed`),targetPence:as})}),Es=U({id:Ko(/^[a-z0-9-]{1,32}$/),name:W,type:B(...h),monthsTrading:ns,firstPaymentDay:G,satisfaction:Uo(),status:B(`active`,`left`,`failed`),leftDay:V(G),failedDay:V(G),reserve:Ts,profile:U({fraudBps:os,disputeBps:os,refundBps:os,failureBps:os})}),Ds=U({id:W,merchantId:W,day:G,arrivalMs:ns,signals:U({amount:Uo(1,is),cardLast4:Ko(/^\d{4}$/),cardAgeDays:ns,cardCountry:Go(8),ipCountry:Go(8),threeDs:B(`authenticated`,`attempted`,`notAuthenticated`),velocity24h:ns,riskScore:Uo()}),truth:U({fraudulent:Wo,disputed:Wo}),status:B(`pending`,`held`,`captured`,`declined`),decision:V(U({action:B(`approve`,`decline`),by:ds,reason:B(`decided`,`abandoned`,`merchantStopped`),day:G,minute:rs})),capturePostingId:V(W)}),Os=U({scheduled:H(Ds),items:H(Ds),nextSeq:Uo(1)}),ks={merchantId:W,captures:ns,gross:K,msc:K,interchange:K,margin:K,refunds:K,recoveries:K,carried:K,reserveHold:K,payout:K},As=U({batches:H(U({id:W,day:G,minute:rs,by:ds,paymentIds:H(W),merchants:H(U({...ks,recovered:K,postingId:V(W),holdId:V(W),payoutPostingId:V(W)})),payoutDay:G,paidDay:V(G)})),missed:H(U({day:G,merchants:H(U({merchantId:W,payout:K})),total:K})),lastRunDay:V(G),nextBatchSeq:Uo(1)}),js=U({holds:H(U({id:W,merchantId:W,kind:B(`rolling`,`fixed`),amount:K,batchId:W,takenDay:G,postingId:W,releaseDay:V(G),releasedDay:V(G),releasePostingId:V(W)})),uses:H(U({holdId:W,merchantId:W,chargebackId:W,amount:as,day:G})),changes:H(U({merchantId:W,day:G,minute:rs,from:Ts,to:Ts})),nextHoldSeq:Uo(1)}),Ms=U({rng:bs,scheduled:H(U({paymentId:W,reason:ms,approvedDay:G,arrivalDay:G})),items:H(U({id:W,paymentId:W,merchantId:W,reason:ms,amount:as,fee:as,approvedBy:U({by:ds,day:G,minute:rs}),heldBy:ds,arrivedDay:G,deadlineDay:G,debitPostingId:W,available:H(hs),status:B(`open`,`fighting`,`accepted`,`won`,`lost`,`lostByDefault`),response:V(U({action:B(`accept`,`fight`),by:ds,day:G,minute:rs,evidence:H(hs),winBps:os,resolveDay:V(G)})),outcome:V(U({result:B(`accepted`,`won`,`lost`,`lostByDefault`),day:G,minute:rs,text:ts,heldBy:ds,returnPostingId:V(W)})),recovery:V(U({total:K,fromUnsettled:K,fromReserve:K,fromCash:K,fromPayouts:K,fromNextBatch:K,batchId:V(W),day:G,minute:rs,postingId:V(W)}))})),nextSeq:Uo(1)}),Ns=U({rng:bs,scheduled:H(U({paymentId:W,approvedDay:G,refundDay:G})),items:H(U({id:W,paymentId:W,merchantId:W,amount:as,day:G,minute:rs,postingId:W,batchId:V(W)})),nextSeq:Uo(1)}),Ps=U({period:Uo(1),fromDay:G,toDay:G,chargebacks:ns,settled:ns,ratioBps:V(ss),applies:Wo,band:gs,day:G,minute:rs,outcome:B(`pass`,`warning`,`fine`,`termination`,`terminationDeferred`),excessiveInARow:ns,thresholds:U({earlyWarningBps:os,excessiveBps:os,minChargebacks:ns,terminateAfterExcessive:ns}),fine:K,finePostingId:V(W),deferredFrom:V(Uo(1))}),Fs=$o(`kind`,{first:U({kind:B(`first`)}),volume:U({kind:B(`volume`),from:K,to:K}),band:U({kind:B(`band`),from:gs,to:gs,source:B(`ratio`,`review`)})}),Is=U({what:B(`collateral`,`fine`,`payroll`,`posting`),memo:ts,amount:K,cashBefore:K,postingId:V(W)}),Ls=$o(`kind`,{posting:U({kind:B(`posting`),postingId:W,day:G,minute:rs,memo:ts,cashChange:K,cashAfter:K}),review:U({kind:B(`review`),period:Uo(1),day:G,minute:rs}),uncovered:U({kind:B(`uncovered`),day:G,minute:rs,debit:Is})}),Rs=U({assessments:H(U({fromDay:G,toDay:G,volume:K,ratioBand:gs,reviewBand:gs,band:gs,bps:os,byVolume:K,minimum:K,required:K,day:G,minute:rs,batchId:W,heldBefore:K,topUp:K,postingId:V(W),reasons:H(Fs)})),reviews:H(Ps),founderLoans:H(U({day:G,minute:rs,amount:as,postingId:W,covers:ts})),deferredTermination:V(Uo(1)),runEnd:V(U({day:G,minute:rs,cause:B(`cashShortfall`,`terminated`),debit:V(Is),period:V(Uo(1)),chain:H(Ls)}))}),zs=U({active:Wo,steps:Qo($i,B(`waiting`,`prompted`,`done`,`skipped`)),prompt:V(B(`welcome`,...$i)),chargebackPaymentId:V(W)}),Bs={id:Ko(/^staff-\d{1,9}$/),role:B(...b),name:W,skill:cs,salaryPence:as,capacity:ns},Vs=U({...Bs,hiredDay:G,hiredMinute:rs}),Hs=U({rng:bs,jobs:Qo(yt,Wo),unlocked:V(U({day:G,minute:rs,why:B(`coreJobs`,`dayEnd`)})),prompt:Wo,candidates:H(U(Bs)),members:H(Vs),former:H(Vs),nextId:Uo(1)}),Us=U({paydays:H(U({day:G,minute:rs,fromDay:G,toDay:G,lines:H(U({staffId:W,days:ns,amount:K})),total:K,postingId:V(W)}))}),Ws=U({conditions:H(U({signal:W,comparison:B(...fr),value:qo(Uo(),Go(64))})),action:vs}),Gs=U({action:ys}),Ks=$o(`kind`,{rule:U({kind:B(`rule`),index:ns}),fallback:U({kind:B(`fallback`)})}),qs=U({rng:bs,day:G,worked:H(U({staffId:us,count:ns})),rules:H(U({staffId:us,ruleSet:U({rules:H(Ws),fallback:Gs}),day:G,minute:rs})),decisions:H(U({id:W,staffId:us,station:_s,itemId:W,day:G,minute:rs,source:Ks,rule:V(Ws),fallback:V(Gs),intended:ys,done:qo(vs,B(`skip`)),mistake:V(B(...va)),errorBps:os,queue:ns,capacity:ns})),escalations:H(U({id:W,decisionId:W,staffId:us,station:_s,itemId:W,day:G,minute:rs,deadlineDay:G,deadlineMinute:rs})),missed:H(U({staffId:us,chargebackId:W,deadlineDay:G,mistake:B(`slip`)})),nextDecision:Uo(1),nextEscalation:Uo(1)}),Js=U({items:H(U({id:W,staffId:us,station:_s,mistake:B(...va),source:V(Ks),rule:V(Ws),fallback:V(Gs),day:G,minute:rs,costs:H(U({cause:B(...Ur),decisionId:V(W),paymentId:V(W),chargebackId:V(W),settlementDay:V(G),day:G,minute:rs,amount:K,fromCash:V(K),postingIds:H(W)})),status:B(`open`,`closed`),response:V(U({kind:B(...Gr),day:G,minute:rs,station:V(_s)}))})),coaching:H(U({staffId:us,incidentId:W,startDay:G,skillDay:G,cost:K,postingId:W,done:Wo})),leavers:H(U({staffId:us,incidentId:W,day:G,minute:rs,days:ns,finalPay:K,postingId:V(W)})),benched:H(us),nextId:Uo(1)}),Ys=U({rng:bs,enabled:Wo,applications:H(U({id:W,name:W,type:B(...h),arrivedDay:G,expiresDay:G,signals:U({monthsTrading:ns,websiteCheck:B(`consistent`,`concerns`),directorCheck:B(`clear`,`flagged`),expectedMonthlyVolumePence:as,averageTicketPence:as}),truth:U({sound:Wo}),profile:U({fraudBps:os,disputeBps:os,refundBps:os,failureBps:os}),status:B(`pending`,`approved`,`declined`,`withdrawn`),decision:V(U({day:G,minute:rs,by:qo(ds,B(`preApproved`)),action:B(`approve`,`decline`),reserve:V(Ts),merchantId:V(Ko(/^[a-z0-9-]{1,32}$/))}))})),nextDay:G,nextId:Uo(1)}),Xs=U({firstMistake:V(U({staffId:us,hiredDay:G,status:B(`waiting`,`forced`,`met`),decisionId:V(W),incidentId:V(W),incidentDay:V(G)})),firstReview:{optional:V(U({review:Ps,firstIncidentId:W,settledPayments:ns,settledVolume:K,margin:K,chargebackLosses:Qo(g,K),fines:K,totalLosses:K,reservesHeld:K,collateralHeld:K,collateralRequired:V(K),costliest:V(U({incidentId:W,lost:K,forgone:K})),open:Wo}))}}),Zs=es(Go(40),(e,t)=>{let n=!1;for(let t=0;t<e.length;t++){let r=e.charCodeAt(t);(r<32||r>=127&&r<=159)&&(n=!0)}return n||e!==e.trim()?`${t}: not a company name the game would accept`:null}),Qs=U({stateVersion:es(Uo(1),(e,t)=>e===2?null:`${t}: expected 2`),paramsVersion:Uo(1),seed:ls,rng:bs,clock:xs,ledger:ws,merchants:H(Es),merchantRng:bs,payments:Os,settlement:As,reserves:js,disputes:Ms,refunds:Ns,bank:Rs,tutorial:zs,staff:Hs,payroll:Us,work:qs,incidents:Js,onboarding:Xo(Ys),story:Xs,appliedCommandIds:H(Go(128)),companyName:Zs});function $s(e,t){let n=Math.max(t.disputes.windowDays,t.bank.collateralVolumeDays,t.bank.monitoringPeriodDays);return Math.max(0,e.clock.day-1-n)}function ec(e,t){let n=$s(e,t);if(n<1)return e;let r=e=>e<=n,i=nc(e,e.refunds.items.filter(e=>e.batchId===null||!r(e.day)),r),a=new Set(i.map(e=>e.id)),o=e.refunds.items.filter(e=>e.batchId===null||!r(e.day)||a.has(e.paymentId)),s=tc(e,r),c=new Set(s.map(e=>e.id)),l=e.reserves.uses.filter(e=>c.has(e.holdId)),u=e.payroll.paydays.filter(e=>!r(e.day)),d=e.bank.assessments.filter((e,t,n)=>!r(e.day)||e.topUp>0||t===n.length-1),f=ic(e,a,r),p=ac(e,f,r),m={...e,payments:i.length===e.payments.items.length?e.payments:{...e.payments,items:i},refunds:o.length===e.refunds.items.length?e.refunds:{...e.refunds,items:o},reserves:s.length===e.reserves.holds.length?e.reserves:{...e.reserves,holds:s,uses:l},payroll:u.length===e.payroll.paydays.length?e.payroll:{...e.payroll,paydays:u},bank:d.length===e.bank.assessments.length?e.bank:{...e.bank,assessments:d},work:f===e.work.decisions?e.work:{...e.work,decisions:f},...p===e.onboarding?{}:{onboarding:p}},h=new Set;uc({...m,settlement:null,ledger:null},h);let g=new Map(e.ledger.postings.map(e=>[e.id,e.seq])),_=oc(e.settlement.batches,r,i,o,g,h),v={...m,settlement:_===e.settlement.batches?e.settlement:{...e.settlement,batches:_}},y=oe(e.ledger,dc(v,r),is);return y===e.ledger?v:{...v,ledger:y}}function tc(e,t){let n=new Map;for(let r of e.reserves.uses){let e=n.get(r.holdId)??{amount:0,recent:!1};n.set(r.holdId,{amount:e.amount+r.amount,recent:e.recent||!t(r.day)})}let r=e=>{let r=n.get(e.id);return t(e.takenDay)&&r!==void 0&&!r.recent&&r.amount===e.amount},i=e.reserves.holds.filter(e=>e.releasedDay===null?!r(e):!t(e.releasedDay));return i.length===e.reserves.holds.length?e.reserves.holds:i}function nc(e,t,n){let r=new Set;for(let t of e.disputes.scheduled)r.add(t.paymentId);for(let t of e.disputes.items)rc(t,n)||r.add(t.paymentId);for(let t of e.refunds.scheduled)r.add(t.paymentId);for(let e of t)r.add(e.paymentId);for(let t of e.work.escalations)r.add(t.itemId);uc([e.incidents,e.story],r);let i=new Set(e.settlement.batches.flatMap(e=>e.paymentIds)),a=e=>e.decision!==null&&n(e.decision.day)&&!r.has(e.id)&&(e.status===`declined`||e.status===`captured`&&i.has(e.id)),o=e=>e.decision!==null&&e.decision.action===`approve`&&e.decision.by!==`player`&&e.capturePostingId!==null?`${e.decision.by}:${e.decision.day}`:null,s=new Set;for(let t of e.payments.items){let e=o(t);e!==null&&!a(t)&&s.add(e)}let c=e.payments.items.filter(e=>{let t=o(e);return!a(e)||t!==null&&s.has(t)});return c.length===e.payments.items.length?e.payments.items:c}function rc(e,t){if(e.outcome===null||!t(e.arrivedDay)||!t(e.outcome.day))return!1;let n=e.recovery;return n===null||t(n.day)&&(n.fromNextBatch===0||n.batchId!==null)}function ic(e,t,n){let r=new Set;for(let t of e.work.escalations)r.add(t.decisionId);let i=e.story.firstMistake?.decisionId;i!=null&&r.add(i);for(let t of e.incidents.items){let e=t.costs[0]?.decisionId;e!=null&&r.add(e)}let a=new Set(e.disputes.items.filter(e=>e.outcome===null).map(e=>e.id)),o=e=>e.station===`authorisation`?t.has(e.itemId):e.station===`disputes`?a.has(e.itemId):e.station===`applications`&&e.done===`approve`&&e.mistake!==null,s=e.work.decisions.filter(e=>!n(e.day)||r.has(e.id)||o(e));return s.length===e.work.decisions.length?e.work.decisions:s}function ac(e,t,n){let r=e.onboarding;if(r===void 0)return r;let i=new Set;for(let e of t)e.station===`applications`&&i.add(e.itemId);for(let t of e.work.escalations)t.station===`applications`&&i.add(t.itemId);let a=e=>e.status!==`pending`&&n(e.decision?.day??e.expiresDay),o=r.applications.filter(e=>!a(e)||i.has(e.id));return o.length===r.applications.length?r:{...r,applications:o}}function oc(e,t,n,r,i,a){let o=new Map(n.map(e=>[e.id,e.merchantId])),s=new Map;for(let e of r)e.batchId!==null&&s.set(e.batchId,[...s.get(e.batchId)??[],e.merchantId]);let c=e=>e.merchants.some(e=>e.payoutPostingId===null&&e.payout-e.recovered>0),l=new Set(e.slice(-5)),u=e=>t(e.day)&&e.paidDay!==null&&!c(e)&&!l.has(e),d=e=>e.paymentIds.filter(e=>o.has(e)),f=e=>new Set([...d(e).map(e=>o.get(e)),...s.get(e.id)??[]]),p=e=>e.by!==`player`&&f(e).size>0,m=e.filter(e=>u(e)&&f(e).size===0),h=new Map,g=new Map;for(let t of e){if(!u(t))continue;let e=d(t),n=f(t);if(p(t))g.set(t,{...t,paymentIds:e,merchants:t.merchants.map(e=>n.has(e.merchantId)?e:{...e,postingId:null,holdId:null})});else if(m.length!==0){for(let e of t.merchants){if(n.has(e.merchantId))continue;let t=h.get(e.merchantId);h.set(e.merchantId,t===void 0?cc(e):lc(t,e,i))}n.size>0&&(e.length<t.paymentIds.length||n.size<t.merchants.length)&&g.set(t,{...t,paymentIds:e,merchants:t.merchants.filter(e=>n.has(e.merchantId))})}}let _=m.at(-1),v=e=>({id:e.id,day:e.day,minute:e.minute,by:e.by,paymentIds:[],merchants:[...h.keys()].sort().map(e=>h.get(e)),payoutDay:e.payoutDay,paidDay:e.paidDay}),y=e=>e.by!==`player`&&a.has(e.id)?[{...e,paymentIds:[],merchants:[]}]:[],b=e.flatMap(e=>e===_?[v(e)]:m.includes(e)?y(e):[g.get(e)??e]);return b.length===e.length&&b.every((t,n)=>t===e[n]||sc(t,e[n]))?e:b}var sc=(e,t)=>JSON.stringify(e)===JSON.stringify(t),cc=e=>({...e,postingId:null,holdId:null});function lc(e,t,n){let r=e=>e===null?-1:n.get(e)??-1;return{merchantId:e.merchantId,captures:e.captures+t.captures,gross:e.gross+t.gross,msc:e.msc+t.msc,interchange:e.interchange+t.interchange,margin:e.margin+t.margin,refunds:e.refunds+t.refunds,recoveries:e.recoveries+t.recoveries,carried:e.carried+t.carried,reserveHold:e.reserveHold+t.reserveHold,payout:e.payout+t.payout,recovered:e.recovered+t.recovered,postingId:null,holdId:null,payoutPostingId:r(t.payoutPostingId)>=r(e.payoutPostingId)?t.payoutPostingId??e.payoutPostingId:e.payoutPostingId}}function uc(e,t){if(typeof e==`string`)t.add(e);else if(Array.isArray(e))for(let n of e)uc(n,t);else if(typeof e==`object`&&e)for(let n of Object.values(e))uc(n,t)}function dc(e,t){let n=new Set;uc({...e,ledger:null},n);let r=new Map(e.merchants.map(e=>[e.id,e.name])),i=e=>[...new Set([...e].flatMap(([e,t])=>t!==0n&&e.startsWith(`merchant:`)?[e.split(`:`)[1]]:[]))].sort(),a=new Map;for(let r of e.ledger.postings)t(r.day)&&!n.has(r.id)&&a.set(r.id,`${r.day}|${i(r.lines.map(e=>[e.account,BigInt(e.amount)])).join(`,`)}`);for(let t=!0;t;){let n=new Map;for(let t of e.ledger.postings){let e=a.get(t.id);if(e===void 0)continue;let r=n.get(e)??new Map;for(let e of t.lines)r.set(e.account,(r.get(e.account)??0n)+BigInt(e.amount));n.set(e,r)}let r=new Map;for(let[e,t]of n)r.set(e,`${e.split(`|`)[0]}|${i(t).join(`,`)}`);t=!1;for(let[e,n]of a){let i=r.get(n);i!==n&&(a.set(e,i),t=!0)}}return e=>{let t=a.get(e.id);if(t===void 0)return null;let[n,i]=t.split(`|`);return{key:t,memo:`Day ${n} totals${i===``?``:` for ${i.split(`,`).map(e=>r.get(e)??e).join(`, `)}`}, folded`}}}function fc(e){let t=Qs.check(e,`state`);return t===null?{ok:!0,state:e}:{ok:!1,problem:t}}function pc(e){try{return{ok:!0,value:JSON.parse(e,(e,t)=>{if(Bo.has(e))throw SyntaxError(`prototype key ${e}`);return t})}}catch(e){return{ok:!1,problem:e instanceof Error?e.message:`not JSON`}}}function mc(e,t,n=3){let r={...e,tutorial:{...e.tutorial,active:!1,prompt:null}},i=Math.floor(t.clock.realMsPerBusinessDay/2);try{for(let e=0;e<n*2;e++)r=uo(r,i,t).state;return null}catch(e){return e instanceof Error?`${e.name}: ${e.message}`:`the game could not go on`}}var hc=`float.founder.save`,gc=`params-12.state-2`,_c=4194304,vc=[`format`,`version`,`build`,`generation`,`day`,`checksum`];function yc(e){let t=0x811c9dc5;for(let n=0;n<e.length;n++)t^=e.charCodeAt(n),t=Math.imul(t,16777619);return(t>>>0).toString(16).padStart(8,`0`)}function bc(e,t,n=S){let r=JSON.stringify(ec(e,n)),i={format:hc,version:2,build:t.build,generation:t.generation,day:e.clock.day,checksum:yc(r)};return`${JSON.stringify(i)}\n${r}`}function xc(e){if(typeof e!=`object`||!e)return!1;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function Sc(e,t){return Object.keys(e).length===t.length&&t.every(t=>Object.hasOwn(e,t))}var Cc=(e,t)=>Number.isSafeInteger(e)&&e>=t;function wc(e){let t;try{t=JSON.parse(e)}catch{return null}if(!xc(t)||!Sc(t,vc))return null;let{format:n,version:r,build:i,generation:a,day:o,checksum:s}=t;return n!==`float.founder.save`||!Cc(r,1)||typeof i!=`string`||i.length>64||!Cc(a,1)||!Cc(o,1)||typeof s!=`string`||!/^[0-9a-f]{8}$/.test(s)?null:t}function Tc(e){if(e===null||e.length>4194304)return null;let t=e.indexOf(`
`);return t<0?null:wc(e.slice(0,t))}var Ec=e=>typeof e==`object`&&!!e&&!Array.isArray(e),Dc=Object.freeze([{from:1,migrate:e=>{if(!Ec(e)||e.stateVersion!==1)throw Error(`not a format 1 game state`);if(Object.hasOwn(e,`onboarding`))throw Error(`format 1 has no onboarding`);return{...e,stateVersion:2}}}]),Oc=Object.freeze({version:2,chain:Dc});function kc(e){let{version:t,chain:n}=e;if(!Number.isSafeInteger(t)||t<1)return`version ${t} is not a format`;if(n.length!==t-1)return`${n.length} migrations for format ${t}: expected ${t-1}`;for(let e=0;e<n.length;e++)if(n[e].from!==e+1)return`migration ${e} is from ${n[e].from}: expected ${e+1}`;return null}function Ac(e,t,n=Oc){let r=kc(n);if(r!==null)return{ok:!1,problem:r};if(!Number.isSafeInteger(t)||t<1)return{ok:!1,problem:`format ${t} is not a format`};if(t>n.version)return{ok:!1,problem:`format ${t} is newer than ${n.version}`};let i=e;for(let e=t;e<n.version;e++)try{i=n.chain[e-1].migrate(i)}catch(t){return{ok:!1,problem:`migration from format ${e} failed: ${t instanceof Error?t.message:String(t)}`}}return{ok:!0,body:i}}function jc(e){if(e===null)return null;let t=e.indexOf(`
`);if((t<0?e.length:t)>4096)return null;let n=t<0?e:e.slice(0,t);try{let e=JSON.parse(n);if(typeof e!=`object`||!e||Array.isArray(e))return null;let{format:t,version:r}=e;return t===`float.founder.save`&&Number.isSafeInteger(r)&&r>=1?r:null}catch{return null}}function Mc(e,t=Oc){if(e===null)return{ok:!1,reason:`missing`,version:null};if(e.length>4194304)return{ok:!1,reason:`too long`,version:null};let n=jc(e);if(n!==null&&n>t.version)return{ok:!1,reason:`newer version`,version:n};let r=Tc(e);if(r===null)return{ok:!1,reason:`not a save`,version:n};let i=e.slice(e.indexOf(`
`)+1);if(yc(i)!==r.checksum)return{ok:!1,reason:`checksum mismatch`,version:r.version};let a=pc(i);if(!a.ok)return{ok:!1,reason:`damaged body`,version:r.version};let o=Ac(a.value,r.version,t);if(!o.ok)return{ok:!1,reason:`migration failed`,version:r.version};let s=fc(o.body);return!s.ok||s.state.clock.day!==r.day?{ok:!1,reason:`wrong shape`,version:r.version}:{ok:!0,header:r,state:s.state,migratedFrom:r.version===t.version?null:r.version}}var Nc=Object.freeze({a:`float.founder.save.a`,b:`float.founder.save.b`}),Pc=`float.founder.save.meta`,Fc=e=>e===`a`?`b`:`a`;function Ic(e,t){try{return{ok:!0,value:e.getItem(t)}}catch{return{ok:!1}}}function Lc(e,t,n){try{return e.setItem(t,n),!0}catch{return!1}}var Rc=Object.freeze({a:Nc.a,b:Nc.b,meta:Pc});function zc(e){let t=`float.founder.save.v${e}`;return Object.freeze({a:`${t}.a`,b:`${t}.b`,meta:`${t}.meta`})}var Bc=[`version`,`build`,`generation`,`current`,`day`];function Vc(e){if(e===null||e.length>512)return null;let t;try{t=JSON.parse(e)}catch{return null}if(typeof t!=`object`||!t||Array.isArray(t)||Object.getPrototypeOf(t)!==Object.prototype)return null;let n=t;return Object.keys(n).length!==Bc.length||!Bc.every(e=>Object.hasOwn(n,e))||n.version!==1||typeof n.build!=`string`||n.build.length>64||!Number.isSafeInteger(n.generation)||n.generation<1||n.current!==`a`&&n.current!==`b`||!Number.isSafeInteger(n.day)||n.day<1?null:n}function Hc(e){if(e===null||e.length>65536)return null;try{let t=JSON.parse(e);if(typeof t!=`object`||!t||Array.isArray(t))return null;let{version:n}=t;return Number.isSafeInteger(n)&&n>=1?n:null}catch{return null}}function Uc(e,t,n,r){let i=[jc(e),jc(t)].filter(e=>e!==null&&e>r);if(i.length>0)return Math.max(...i);let a=Hc(n);return a!==null&&a>1?null:void 0}function Wc(e,t=Rc){let n=Ic(e,t.meta),r=n=>{let r=Ic(e,t[n]);return r.ok?Tc(r.value)?.generation??0:0},i=r(`a`),a=r(`b`),o=n.ok?Vc(n.value)?.generation??0:0;return{slot:i<=a?`b`:`a`,generation:Math.max(i,a,o)}}function Gc(e,t=Rc){let n=Wc(e,t),r=Ic(e,t.meta),i=r.ok?Vc(r.value):null;if(i===null)return n;let a=n=>{let r=Ic(e,t[n]);return r.ok&&Mc(r.value).ok},o=Fc(i.current);return{slot:!a(i.current)&&a(o)?o:i.current,generation:n.generation}}function Kc(e,t,n,r=Rc,i=2){let a=n,o=null,s=t=>{let n=Ic(e,t);return n.ok?n.value:null},c=(n,o)=>{if(Uc(s(r.a),s(r.b),s(r.meta),i)!==void 0)return`newer`;let c=Fc(o.slot),l=o.generation+1;if(!Lc(e,r[c],bc(n,{build:t,generation:l})))return`failed`;let u={version:1,build:t,generation:l,current:c,day:n.clock.day};return Lc(e,r.meta,JSON.stringify(u))?(a={slot:c,generation:l},`saved`):`failed`},l=t=>c(t,a??(o??=Wc(e,r)));return{save:e=>l(e)===`saved`,write:l,claim(t){return o=Gc(e,r),c(t,o)},get last(){return a}}}var qc=`founder-unreadable-1.`;function Jc(e){let t=new TextEncoder().encode(e),n=``;for(let e=0;e<t.length;e+=32768)n+=String.fromCharCode(...t.subarray(e,e+32768));return btoa(n).replaceAll(`+`,`-`).replaceAll(`/`,`_`).replace(/=+$/,``)}function Yc(e){return qc+Jc(JSON.stringify({meta:e.meta,a:e.a,b:e.b}))}function Xc(e,t){let n=[Ic(e,t.meta),Ic(e,t.a),Ic(e,t.b)];if(!n.every(e=>e.ok))return null;let[r,i,a]=n.map(e=>e.ok?e.value:null);return{meta:r,a:i,b:a}}function Zc(e,t){if(e.meta===null&&e.a===null&&e.b===null)return{kind:`none`};let n={a:e.a,b:e.b},r=Vc(e.meta);if(r!==null){let i=Mc(n[r.current],t);if(i.ok)return Qc(`current`,i,r.current);let a=Fc(r.current),o=Mc(n[a],t);return o.ok?{...Qc(`backup`,o,a),why:i.reason}:{kind:`unreadable`,code:Yc(e)}}let i=[`a`,`b`].map(e=>({slot:e,read:Mc(n[e],t)})).flatMap(e=>e.read.ok?[{slot:e.slot,read:e.read}]:[]).sort((e,t)=>t.read.header.generation-e.read.header.generation);return i.length===0?{kind:`unreadable`,code:Yc(e)}:{...Qc(`backup`,i[0].read,i[0].slot),why:`no save record`}}function Qc(e,t,n){return{kind:e,state:t.state,header:t.header,position:{slot:n,generation:t.header.generation},migratedFrom:t.migratedFrom}}function $c(e,t=Oc){if(e===null)return{kind:`none`};let n=Xc(e,Rc);if(n===null)return{kind:`none`};let r=Uc(n.a,n.b,n.meta,t.version);if(r===void 0)return Zc(n,t);let i=zc(t.version),a=Xc(e,i);return{kind:`newer`,version:r,keys:i,game:a===null?{kind:`none`}:Zc(a,t)}}var el=e=>e.kind===`newer`?e.keys:Rc,tl=e=>e.kind===`newer`?e.game:e;function nl(e,t,n=Rc){let r=`idle`,i=[],a=e=>{if(e!==r){r=e;for(let t of i)t(e)}},o=e=>(a(e===`saved`?`saving`:e===`newer`?`newer`:`unavailable`),e===`saved`),s=()=>{if(e===null||t===null)return null;let r=Ic(e,n.meta);if(!r.ok)return null;let i=Vc(r.value);return i===null||i.generation===t.last?.generation},c=null,l=()=>{if(e===null)return null;let t=Ic(e,n.meta);return t.ok?t.value:null},u=e=>{if(t===null)return o(`failed`);let n=l(),r=t.claim(e);return c=r===`failed`?{meta:n}:null,o(r)};return{get status(){return r},claim:u,needsClaim(){return r===`other-tab`||c!==null||(r===`saving`||r===`unavailable`)&&s()===!1},save(e){return r===`idle`?u(e):r===`other-tab`||r===`newer`?!1:t===null?o(`failed`):c===null?s()===!1?(a(`other-tab`),!1):o(t.write(e)):l()===c.meta?u(e):(c=null,a(`other-tab`),!1)},storageChanged(e,i){if(e!==n.meta||r!==`saving`||t===null)return!1;let o=Vc(i);return o===null||o.generation<=(t.last?.generation??0)?!1:(a(`other-tab`),!0)},onChange(e){i.push(e)}}}var rl=`FOUNDER-SAVE-`,il=_c,al=Object.freeze({empty:`Paste a save code into the box first.`,"too long":`That is too long to be a save code from this game.`,"not a code":`That is not a save code from this game.`,"unreadable data":`That is a copy of save data that could not be read, not a game that can be loaded.`,"unsupported version":`That save code comes from a different version of the game, which this one cannot load.`,"cannot unpack":`This browser cannot open that save code. Try it in an up-to-date browser.`,damaged:`That save code is damaged or incomplete. Check that you copied all of it.`,invalid:`That save code holds something this game cannot load. It may have been changed.`}),ol=/^([zp])\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/,sl=/^(\d{1,6})\./;function cl(e){let t=``;for(let n=0;n<e.length;n+=32768)t+=String.fromCharCode(...e.subarray(n,n+32768));return btoa(t).replaceAll(`+`,`-`).replaceAll(`/`,`_`).replace(/=+$/,``)}function ll(e){if(!/^[A-Za-z0-9_-]*$/.test(e)||e.length%4==1)return null;let t;try{t=atob(e.replaceAll(`-`,`+`).replaceAll(`_`,`/`))}catch{return null}let n=new Uint8Array(t.length);for(let e=0;e<t.length;e++)n[e]=t.charCodeAt(e);return n}var ul=()=>typeof CompressionStream==`function`,dl=()=>typeof DecompressionStream==`function`;async function fl(e,t){let n=e.getReader(),r=[],i=0;for(;;){let{done:e,value:a}=await n.read();if(e)break;if(i+=a.length,i>t)return await n.cancel().catch(()=>{}),null;r.push(a)}let a=new Uint8Array(i),o=0;for(let e of r)a.set(e,o),o+=e.length;return a}async function pl(e){return await fl(new Blob([e]).stream().pipeThrough(new CompressionStream(`deflate-raw`)),2**53-1)}async function ml(e,t){try{let n=await fl(new Blob([e]).stream().pipeThrough(new DecompressionStream(`deflate-raw`)),t);return n===null?{ok:!1,reason:`too long`}:{ok:!0,bytes:n}}catch{return{ok:!1,reason:`damaged`}}}async function hl(e,t=ul()?`z`:`p`){return gl(bc(e,{build:gc,generation:1}),t)}async function gl(e,t){let n=new TextEncoder().encode(e),r=cl(t===`z`?await pl(n):n);return`${rl}1.${t}.${r}.${yc(r)}`}var _l=e=>({ok:!1,reason:e});async function vl(e){if(typeof e!=`string`)return _l(`not a code`);if(e.length>2097152)return _l(`too long`);let t=e.replace(/\s+/g,``);if(t===``)return _l(`empty`);if(t.startsWith(`founder-unreadable-1.`))return _l(`unreadable data`);if(!t.startsWith(`FOUNDER-SAVE-`))return _l(`not a code`);let n=t.slice(13),r=sl.exec(n);if(r===null)return _l(`not a code`);if(Number(r[1])!==1)return _l(`unsupported version`);let i=ol.exec(n.slice(r[0].length));if(i===null)return _l(`damaged`);let[,a,o,s]=i;if(yc(o)!==s)return _l(`damaged`);let c=ll(o);if(c===null)return _l(`damaged`);let l;if(a===`z`){if(!dl())return _l(`cannot unpack`);let e=await ml(c,il);if(!e.ok)return _l(e.reason);l=e.bytes}else l=c;let u;try{u=new TextDecoder(`utf-8`,{fatal:!0}).decode(l)}catch{return _l(`damaged`)}let d=Mc(u);return d.ok?mc(d.state,S)===null?{ok:!0,state:d.state}:_l(`invalid`):d.reason===`newer version`?_l(`unsupported version`):_l(`invalid`)}function q(e){if(!Number.isSafeInteger(e))throw RangeError(`not whole pence: ${e}`);let t=e<0,n=String(Math.abs(e)).padStart(3,`0`),r=n.slice(0,-2).replace(/\B(?=(\d{3})+$)/g,`,`);return`${t?`−`:``}£${r}.${n.slice(-2)}`}function yl(e){let t=Math.floor(e/60),n=e%60;return`${String(t).padStart(2,`0`)}:${String(n).padStart(2,`0`)}`}function bl(e,t){return`Day ${e} · ${yl(t)}`}function xl(e){if(!Number.isSafeInteger(e)||e<0)throw RangeError(`not whole basis points: ${e}`);return`${Math.floor(e/100).toLocaleString(`en-GB`)}.${String(e%100).padStart(2,`0`)}%`}function Sl(e,t){return bl(e.clock.day,R(e.clock,t.clock))}function Cl(e,t){return`Saved in this browser: ${e.companyName===``?``:`${e.companyName}, `}${Sl(e,t)}`}var wl=`Loaded your backup save`;function Tl(e,t){return`Your latest save could not be read, so the game loaded the backup from ${Sl(e,t)}. Play after that was not kept.`}function El(e,t,n){let r=e.createElement(`p`);return r.className=`continue-detail`,r.textContent=Cl(t,n),r}function Dl(e,t){let n=e.createElement(`aside`);n.className=`save-notice`,n.hidden=!0,n.setAttribute(`role`,`status`),n.setAttribute(`aria-labelledby`,`save-notice-heading`);let r=e.createElement(`h2`);r.id=`save-notice-heading`,r.textContent=wl;let i=e.createElement(`p`),a=e.createElement(`button`);a.type=`button`,a.textContent=`Got it`,a.addEventListener(`click`,()=>{n.hidden=!0});let o=e.createElement(`div`);return o.className=`actions`,o.append(a),n.append(r,i,o),{element:n,showBackup(e){i.textContent=Tl(e,t),n.hidden=!1}}}var Ol=`Your saved game is from a newer version`,kl=`It was saved by a newer version of the game than this one, which cannot open it. It is kept exactly as it is, for when the newer version is back. A new game here is saved separately and will not overwrite it.`;function Al(e){let t=e.createElement(`section`);t.className=`newer-save`,t.setAttribute(`aria-labelledby`,`newer-save-heading`);let n=e.createElement(`h2`);n.id=`newer-save-heading`,n.textContent=Ol;let r=e.createElement(`p`);return r.textContent=kl,t.append(n,r),t}var jl=`Your saved game could not be read`,Ml=`Neither your latest save nor its backup could be read, so a new game starts. The data that could not be read is below as a save code: copy it if you want to keep it.`,Nl=`Unreadable save data`,Pl=`Copy save code`,Fl=`Copied.`,Il=`Select the code in the box and copy it.`;function Ll(e,t,n){let r=e.createElement(`section`);r.className=`unreadable-save`,r.setAttribute(`aria-labelledby`,`unreadable-save-heading`);let i=e.createElement(`h2`);i.id=`unreadable-save-heading`,i.textContent=jl;let a=e.createElement(`p`);a.textContent=Ml;let o=e.createElement(`label`);o.htmlFor=`unreadable-save-code`,o.textContent=Nl;let s=e.createElement(`textarea`);s.id=`unreadable-save-code`,s.readOnly=!0,s.spellcheck=!1,s.value=t;let c=e.createElement(`p`);c.setAttribute(`role`,`status`);let l=e.createElement(`button`);l.type=`button`,l.textContent=Pl,l.addEventListener(`click`,()=>{let e=()=>{s.focus(),s.select(),c.textContent=Il};if(typeof n.clipboard?.writeText!=`function`)return e();n.clipboard.writeText(t).then(()=>{c.textContent=Fl},e)});let u=e.createElement(`div`);return u.className=`actions`,u.append(l),r.append(i,a,o,s,u,c),r}var Rl=`Something went wrong`,zl=`An error stopped the game. Nothing has been sent anywhere: the error report below stays on this device unless you copy it.`,Bl=`Reload from last save`,Vl=`Start again`,Hl=`Copy error report`,Ul=`Error report`,Wl=`Copied the error report.`,Gl=`Select the report in the box and copy it.`;function Kl(e,t){let n=e.createElement(`section`);n.className=`crash`,n.setAttribute(`role`,`alertdialog`),n.setAttribute(`aria-labelledby`,`crash-heading`);let r=e.createElement(`h2`);r.id=`crash-heading`,r.tabIndex=-1,r.textContent=Rl;let i=e.createElement(`p`);i.textContent=zl;let a=e.createElement(`p`);a.textContent=t.lastSave??`There is no save in this browser, so the game starts again from the title screen.`;let o=e.createElement(`button`);o.type=`button`,o.textContent=t.lastSave===null?Vl:Bl,o.addEventListener(`click`,()=>t.onReload());let s=e.createElement(`label`);s.htmlFor=`crash-report`,s.textContent=Ul;let c=e.createElement(`textarea`);c.id=`crash-report`,c.readOnly=!0,c.spellcheck=!1,c.value=t.report;let l=e.createElement(`button`);l.type=`button`,l.textContent=Hl;let u=e.createElement(`p`);u.setAttribute(`role`,`status`);let d=async()=>{let e=t.device.clipboard?.writeText;if(typeof e==`function`)try{await e(t.report),u.textContent=Wl;return}catch{}c.focus(),c.select(),u.textContent=Gl};l.addEventListener(`click`,()=>void d());let f=e.createElement(`div`);return f.className=`actions`,f.append(o,l),n.append(r,i,a,f,u,s,c),{element:n,copy:d}}function ql(e,t){let n=t.cutoffMinute-t.openMinute;return t.openMinute+Math.floor(e.arrivalMs*n/t.realMsPerBusinessDay)}var Jl=-1,Yl=2**53-1;function Xl(e,t){let n=new Map(e.ledger.postings.map(e=>[e.id,e])),r=e=>n.get(e),i=e=>e===null?void 0:n.get(e)?.seq,a=new Map,o=0,s=(e,t,n=i(t.postingId)??Yl)=>{let r=a.get(e);r!==void 0&&r.push({step:t,key:n,n:o++})};for(let n of e.payments.items){if(a.set(n.id,[]),s(n.id,{stage:`arrived`,day:n.day,minute:ql(n,t),postingId:null},Jl),n.decision===null){let t=n.status===`held`?`held`:`pending`;s(n.id,{stage:`waiting`,status:t,day:e.clock.day,minute:Yl,postingId:null});continue}let r=n.decision,o=i(n.capturePostingId);s(n.id,{stage:`decided`,decision:r,day:r.day,minute:r.minute,postingId:null},o===void 0?Yl:o-.5),n.capturePostingId!==null&&s(n.id,{stage:`captured`,day:r.day,minute:r.minute,postingId:n.capturePostingId})}let c=new Map(e.reserves.holds.map(e=>[e.id,e])),l=(e,t)=>e.merchants.find(e=>e.merchantId===t),u=new Map(e.settlement.batches.map(e=>[e.id,e])),d=new Map(e.payments.items.map(e=>[e.id,e.merchantId]));for(let t of e.settlement.batches)for(let e of t.paymentIds){let n=d.get(e),a=n===void 0?void 0:l(t,n);if(a===void 0)continue;s(e,{stage:`settled`,batch:t,line:a,day:t.day,minute:t.minute,postingId:a.postingId},i(a.postingId)??Yl);let o=a.holdId===null?void 0:c.get(a.holdId);if(o!==void 0&&(s(e,{stage:`reserveHeld`,batch:t,hold:o,day:t.day,minute:t.minute,postingId:o.postingId}),o.releasePostingId!==null&&o.releasedDay!==null)){let t=r(o.releasePostingId);s(e,{stage:`reserveReleased`,hold:o,day:t.day,minute:t.minute,postingId:o.releasePostingId})}Zl(t,a,r,t=>s(e,t))}for(let t of e.refunds.items){s(t.paymentId,{stage:`refunded`,refund:t,day:t.day,minute:t.minute,postingId:t.postingId});let e=t.batchId===null?void 0:u.get(t.batchId),n=e===void 0?void 0:l(e,t.merchantId);e!==void 0&&n!==void 0&&s(t.paymentId,{stage:`refundSettled`,refund:t,batch:e,line:n,day:e.day,minute:e.minute,postingId:n.postingId})}for(let t of e.disputes.items){let e=t.paymentId,n=r(t.debitPostingId);s(e,{stage:`chargeback`,chargeback:t,day:n.day,minute:n.minute,postingId:t.debitPostingId}),t.response?.action===`fight`&&s(e,{stage:`fought`,chargeback:t,response:t.response,day:t.response.day,minute:t.response.minute,postingId:null});let{outcome:a,recovery:o}=t,c=i(o?.postingId??null);if(a!==null){let n=a.returnPostingId===null?c===void 0?Yl:c-.5:i(a.returnPostingId);s(e,{stage:`chargebackResolved`,chargeback:t,outcome:a,day:a.day,minute:a.minute,postingId:a.returnPostingId},n??Yl)}o!==null&&s(e,{stage:`recovered`,chargeback:t,recovery:o,day:o.day,minute:o.minute,postingId:o.postingId})}let f=new Map;for(let[e,t]of a)t.sort((e,t)=>e.step.day-t.step.day||e.step.minute-t.step.minute||e.key-t.key||e.n-t.n),f.set(e,t.map(e=>e.step));return f}function Zl(e,t,n,r){if(t.payoutPostingId!==null){let i=n(t.payoutPostingId);r({stage:`payoutPaid`,batch:e,line:t,day:i.day,minute:i.minute,postingId:t.payoutPostingId})}else e.paidDay===null?t.payout-t.recovered>0&&r({stage:`payoutDue`,batch:e,line:t,day:e.payoutDay,minute:Yl,postingId:null}):t.payout-t.recovered>0&&r({stage:`payoutWithheld`,batch:e,line:t,day:e.paidDay,minute:Yl,postingId:null})}function Ql(e){let t=new Map;for(let[n,r]of e)for(let e of r){if(e.postingId===null)continue;let r=t.get(e.postingId);r===void 0?t.set(e.postingId,[n]):r[r.length-1]!==n&&r.push(n)}return t}var $l=BigInt(2**53-1);function eu(e,t){let n=[],r=0n;for(let i of e.postings){let e=0n,a=!1;for(let n of i.lines)n.account===t&&(e+=BigInt(n.amount),a=!0);if(a){if(r+=e,r>$l||r<-$l||e>$l||e<-$l)throw RangeError(`balance of ${t} is beyond the safe range`);n.push({posting:i,amount:Number(e),balanceAfter:Number(r)})}}return n}function tu(e){let t=ne(e.ledger),n=new Map;for(let t of e.ledger.postings){let e=new Set;for(let n of t.lines)e.add(n.account);for(let t of e)n.set(t,(n.get(t)??0)+1)}let r=(e,r,i)=>({account:e,merchantId:r,kind:i,balance:t.get(e)??0,postings:n.get(e)??0});return[...O.map(e=>r(e,null,null)),...e.merchants.flatMap(e=>k.map(t=>r(j(e.id,t),e.id,t)))]}function nu(e,t){let n=new Map(e.ledger.postings.map(e=>[e.id,e])),r=e=>e===null?null:n.get(e)??null,i=[],a=(e,t)=>{let n=t??(e.posting===null?[]:[e.posting]),r={...e,postings:n};i.push({cause:r,seq:n.length===0?Yl:Math.max(...n.map(e=>e.seq))})},o=e=>({day:e.day,minute:e.minute}),s=e=>e.map(r).filter(e=>e!==null);for(let t of e.disputes.items){let e=r(t.debitPostingId);a({kind:`chargebackArrived`,key:`${t.id}:arrived`,...o(e),posting:e,paymentId:t.paymentId,chargeback:t});let n=r(t.outcome?.returnPostingId??null);if(n!==null&&a({kind:`chargebackWon`,key:`${t.id}:won`,...o(n),posting:n,paymentId:t.paymentId,chargeback:t}),t.recovery!==null){let e=t.recovery;a({kind:`chargebackRecovered`,key:`${t.id}:recovered`,day:e.day,minute:e.minute,posting:r(e.postingId),paymentId:t.paymentId,chargeback:t,recovery:e})}}for(let t of e.reserves.holds){let e=r(t.postingId);a({kind:`reserveHeld`,key:`${t.id}:held`,...o(e),posting:e,paymentId:null,hold:t});let n=r(t.releasePostingId);n!==null&&a({kind:`reserveReleased`,key:`${t.id}:released`,...o(n),posting:n,paymentId:null,hold:t})}for(let t of e.refunds.items){let e=r(t.postingId);a({kind:`refundMade`,key:`${t.id}:made`,...o(e),posting:e,paymentId:t.paymentId,refund:t})}for(let t of e.bank.assessments){let e=r(t.postingId);e!==null&&a({kind:`collateralToppedUp`,key:`${t.batchId}:collateral`,...o(e),posting:e,paymentId:null,assessment:t})}for(let t of e.bank.reviews){let e=r(t.finePostingId);e!==null&&a({kind:`fined`,key:`period-${t.period}:fine`,...o(e),posting:e,paymentId:null,review:t})}for(let t of e.bank.founderLoans){let e=r(t.postingId);a({kind:`founderLoan`,key:`${t.postingId}:loan`,...o(e),posting:e,paymentId:null,loan:t})}for(let t of e.payroll.paydays){let e=r(t.postingId);e!==null&&a({kind:`payroll`,key:`day-${t.day}:payroll`,...o(e),posting:e,paymentId:null,payday:t})}for(let n of e.settlement.missed)a({kind:`payoutsDelayed`,key:`day-${n.day}:delayed`,day:n.day,minute:t.cutoffMinute,posting:null,paymentId:null,missed:n});for(let t of e.incidents.items)for(let[e,n]of t.costs.entries()){let r=s(n.postingIds);a({kind:`staffMistake`,key:`${t.id}:${e+1}`,day:n.day,minute:n.minute,posting:r[0]??null,paymentId:n.paymentId,incident:t,cost:n},r)}let c=new Map;for(let t of e.payments.items){let e=t.decision;if(e===null||e.action!==`approve`||e.by===`player`||t.capturePostingId===null)continue;let n=`${e.by}:day-${e.day}`,r=c.get(n)??{staffId:e.by,day:e.day,payments:[]};r.payments.push(t),c.set(n,r)}for(let[e,t]of c){let n=s(t.payments.map(e=>e.capturePostingId)),r=n[n.length-1],i=t.payments.reduce((e,t)=>e+t.signals.amount,0);a({kind:`staffApproved`,key:`${e}:approved`,day:t.day,minute:r.minute,posting:null,paymentId:null,staffId:t.staffId,paymentIds:t.payments.map(e=>e.id),total:i},n)}for(let t of e.settlement.batches)t.by!==`player`&&(t.paymentIds.length===0&&t.merchants.every(e=>e.postingId===null)||a({kind:`staffSettlement`,key:`${t.id}:run`,day:t.day,minute:t.minute,posting:null,paymentId:null,batch:t},s(t.merchants.map(e=>e.postingId))));return i.sort((e,t)=>t.cause.day-e.cause.day||t.cause.minute-e.cause.minute||t.seq-e.seq),i.map(e=>e.cause)}function ru(e,t){return e<800||t<500?`compact`:`full`}function iu(e,t){let n=[];In(e).some(t=>t.deadlineDay<=e.clock.day)&&n.push(`Next deadline`),zt(e)<Bt(e,t).required&&n.push(`Collateral`);let r=Rt(e,t);return r.applies&&r.band!==`standard`&&n.push(`Chargeback ratio`),n}function au(e){return e.length===0?``:e.length===1?e[0]:`${e.length} figures`}function ou(e,t,n){return Math.max(0,Math.round(e-(t+n)))}function su(e){let t=e.createElement(`div`);return t.className=`bottom-strip`,t}function cu(e,t){return e.findIndex(e=>e.bottom>t)}function lu(e,t,n){return e-t-n}function uu(e,t){return e.top<t.top?e.top-t.top:e.bottom>t.bottom?Math.min(e.bottom-t.bottom,e.top-t.top):0}function du(e,t){let n=e.document,r=e=>e.getClientRects().length>0,i=t=>{for(let r=t;r!==null&&r!==n.body;r=r.parentElement)if(/(auto|scroll)/.test(e.getComputedStyle(r).overflowY)&&r.scrollHeight>r.clientHeight)return r;return n.scrollingElement??n.documentElement},a=r=>{let i=r===n.scrollingElement||r===n.documentElement?{top:0,bottom:e.innerHeight}:r.getBoundingClientRect();return{top:Math.max(i.top,t.topCover?.()??0,0),bottom:Math.min(i.bottom,e.innerHeight)}},o=(t,n,i)=>{let a=t;for(;;){if(a!==n&&a.getBoundingClientRect().top>=i)return a;let t=[...a.children].filter(t=>t instanceof HTMLElement&&r(t)&&!/^(sticky|fixed)$/.test(e.getComputedStyle(t).position)),o=cu(t.map(e=>e.getBoundingClientRect()),i);if(o<0)return a;a=t[o]}},s=()=>`${e.innerWidth}×${e.innerHeight}×${e.visualViewport?.height??``}`,c=null,l=()=>{let e=t.openPanel?.()??null;if(e===null||!r(e)){c=null;return}let n=i(e),l=a(n),u=o(e,n,l.top);c={panel:e,anchor:u,offset:u.getBoundingClientRect().top-l.top,size:s()}},u=(t,r)=>{Math.abs(r)<.5||(t===n.scrollingElement||t===n.documentElement?e.scrollBy(0,r):t.scrollTop+=r)},d=null,f=()=>{let e=t.openPanel?.()??null;if(c!==null&&e===c.panel&&r(e)&&e.contains(c.anchor)){let t=i(e);u(t,lu(c.anchor.getBoundingClientRect().top,a(t).top,c.offset));let o=n.activeElement;o instanceof HTMLElement&&e.contains(o)&&r(o)&&u(t,uu(o.getBoundingClientRect(),a(t))),c={...c,size:s()},d={scroller:t,top:t.scrollTop}}else d=null,l()},p=()=>{if(c!==null&&c.size!==s())return f();let e=t.openPanel?.()??null;d!==null&&e!==null&&e===c?.panel&&i(e)===d.scroller&&Math.abs(d.scroller.scrollTop-d.top)<1||(d=null,l())};return n.addEventListener(`scroll`,p,{capture:!0,passive:!0}),n.addEventListener(`focusin`,p),{restore:f}}function fu(e,t={}){let n=e.document.documentElement,r=[],i=du(e,t),a=ru(e.innerWidth,e.innerHeight);n.dataset.layout=a;let o=-1,s=()=>{let t=e.visualViewport,r=t==null?0:ou(e.innerHeight,t.offsetTop,t.height);r!==o&&(o=r,n.style.setProperty(`--vv-bottom`,`${r}px`))};s();let c=()=>{s();let t=ru(e.innerWidth,e.innerHeight);if(t!==a){a=t,n.dataset.layout=t;for(let e of r)e(t)}i.restore()};return e.addEventListener(`resize`,c),e.visualViewport?.addEventListener(`resize`,c),e.visualViewport?.addEventListener(`scroll`,s),{get current(){return a},onChange(e){r.push(e)}}}var pu=Object.freeze({standard:`below both thresholds`,earlyWarning:`early warning`,excessive:`excessive`}),mu=Object.freeze({standard:`standard`,earlyWarning:`early-warning`,excessive:`excessive`}),hu=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`,gu=(e,t)=>e===t?`day ${e}`:`days ${e}–${t}`;function _u(e){return`${e.ratioBps===null?`No payments settled yet`:xl(e.ratioBps)} · ${hu(e.chargebacks,`chargeback`)} / ${e.settled.toLocaleString(`en-GB`)} settled · period ${e.period}, ${gu(e.fromDay,e.toDay)}`}function vu(e,t){let n=t.bank;return`Early warning ${xl(n.earlyWarningBps)} · excessive ${xl(n.excessiveBps)} · from ${hu(n.minChargebacks,`chargeback`)}: ${e.applies?`now ${pu[e.band]}`:`not applied yet (${e.chargebacks} of ${n.minChargebacks})`}`}function yu(e,t){let n=R(e.clock,t.clock),r=t.clock.cutoffMinute-n,i=In(e),a=`No evidence deadlines`;if(i.length>0){let e=i.reduce((e,t)=>t.deadlineDay<e.deadlineDay?t:e);a=`Evidence for ${e.id}: ${bl(e.deadlineDay,t.clock.cutoffMinute)}`}let o=e.merchants.reduce((t,n)=>t+ke(e.ledger,n.id),0),s=Bt(e,t).required,c=zt(e),l=s>c?` · ${q(s-c)} more taken from cash at the next settlement`:``,u=Rt(e,t);return{time:bl(e.clock.day,n),cutoff:`${yl(t.clock.cutoffMinute)} (in ${Math.floor(r/60)}h ${String(r%60).padStart(2,`0`)}m)`,deadline:a,cash:q(F(e.ledger,`cash`)),reserve:q(o),collateral:`${q(s)} required · ${q(c)} held${l}`,ratio:_u(u),thresholds:vu(u,t)}}function bu(e,t){if(e.kind===`first`)return`the sponsor bank holds collateral from your first settlement`;if(e.kind===`volume`)return`payments settled over ${gu(t.fromDay,t.toDay)} rose from ${q(e.from)} to ${q(e.to)}`;let n=e.source===`review`?`after the last sponsor bank review`:`as this period’s chargeback ratio rose`;return`the chargeback ratio band rose from ${pu[e.from]} to ${pu[e.to]} ${n}`}function xu(e){let t=`${xl(e.bps)} of ${q(e.volume)} settled over ${gu(e.fromDay,e.toDay)} at the ${mu[e.band]} rate, and at least ${q(e.minimum)}`,n=e.reasons.length===0?``:` Why: ${e.reasons.map(t=>bu(t,e)).join(`; `)}.`,r=e.postingId===null?`cash could not cover the ${q(e.topUp)} more it needs`:`${q(e.topUp)} was taken from cash`;return`Collateral required rose to ${q(e.required)} (${t}) against ${q(e.heldBefore)} held, so ${r}.${n}`}function Su(e){let t=e.thresholds,n=e.ratioBps===null?`${hu(e.chargebacks,`chargeback`)} and no payments settled`:`${hu(e.chargebacks,`chargeback`)} over ${hu(e.settled,`payment`)} settled is ${xl(e.ratioBps)}`,r;r=e.applies?e.band===`excessive`?`That is at or above the excessive threshold of ${xl(t.excessiveBps)}.`:e.band===`earlyWarning`?`That is at or above the early-warning threshold of ${xl(t.earlyWarningBps)}, below the excessive ${xl(t.excessiveBps)}.`:`That is below the early-warning threshold of ${xl(t.earlyWarningBps)}.`:`Fewer than ${hu(t.minChargebacks,`chargeback`)} arrived, so the thresholds do not apply.`;let i=`${hu(e.excessiveInARow,`excessive period`)} in a row`,a={pass:`Outcome: pass.`,warning:`Outcome: warning. Collateral is sized at the early-warning rate until a period passes.`,fine:e.finePostingId===null?`Outcome: a fine of ${q(e.fine)}, which cash could not cover (${i}; termination at ${t.terminateAfterExcessive}).`:`Outcome: a fine of ${q(e.fine)}, taken from cash (${i}; termination at ${t.terminateAfterExcessive}). Collateral is sized at the excessive rate.`,termination:e.deferredFrom===null?`Outcome: termination, after ${i}.`:`Outcome: termination. The termination after period ${e.deferredFrom} was deferred until after your first hire, and this period did not pass.`,terminationDeferred:`Outcome: termination, after ${i}, deferred until after your first hire. If the first review after it does not pass, the bank terminates; a pass clears it.`}[e.outcome];return`Sponsor bank review of period ${e.period} (${gu(e.fromDay,e.toDay)}): ${n}. ${r} ${a}`}function Cu(e,t){if(t===`review`){let t=e.bank.reviews[e.bank.reviews.length-1];return t===void 0?null:{day:t.day,text:Su(t)}}let n;for(let t of e.bank.assessments)t.topUp>0&&(n=t);return n===void 0?null:{day:n.day,text:xu(n)}}function wu(e){let t=Cu(e,`review`),n=Cu(e,`topUp`);return t===null&&n===null?null:n===null?{kind:`review`,text:t.text}:t===null?{kind:`topUp`,text:n.text}:t.day>=n.day?{kind:`review`,text:t.text}:{kind:`topUp`,text:n.text}}function Tu(e){return wu(e)?.text??``}var Eu=Object.freeze({review:`Bank review`,topUp:`Collateral top-up`});function Du(e,t){let n=e.createElement(`aside`);n.className=`bank-notice`,n.hidden=!0;let r=`bank-notice-heading-${t}`;n.setAttribute(`aria-labelledby`,r);let i=e.createElement(`div`);i.setAttribute(`role`,`status`);let a=e.createElement(`h2`);a.id=r,a.textContent=Eu[t];let o=e.createElement(`p`);i.append(a,o);let s=e.createElement(`button`);s.type=`button`,s.textContent=`Got it`;let c=e.createElement(`div`);c.className=`actions`,c.append(s),n.append(i,c);let l=null;return s.addEventListener(`click`,()=>{n.hidden=!0}),{element:n,update(e){if(l===null)return;if(e.bank.runEnd!==null){n.hidden=!0;return}let r=Cu(e,t);r!==null&&r.text!==l&&(l=r.text,o.textContent=r.text,n.hidden=!1)},reset(e){l=Cu(e,t)?.text??``,n.hidden=!0}}}var Ou=[{key:`time`,label:`Time`},{key:`cash`,label:`Cash`},{key:`cutoff`,label:`Settlement cutoff`}],ku=[{key:`deadline`,label:`Next deadline`},{key:`reserve`,label:`Reserves held`},{key:`collateral`,label:`Collateral`},{key:`ratio`,label:`Chargeback ratio`},{key:`thresholds`,label:`Sponsor bank thresholds`}],Au=`Full status`;function ju(e,t,n){let r=e.createElement(`div`);r.className=n;let i=e.createElement(`dt`);i.textContent=t;let a=e.createElement(`dd`);return r.append(i,a),{group:r,value:a}}function Mu(e,t,n={}){let r=e.createElement(`section`);r.className=`hud`,r.setAttribute(`aria-label`,`Status`);let i=new Map,a=e.createElement(`div`);a.className=`slim-bar`;let o=e.createElement(`button`);o.type=`button`,o.className=`pause`,o.textContent=`Pause`,o.addEventListener(`click`,()=>{y(!1),n.onPause?.()});let s=e.createElement(`dl`);s.className=`slim`;for(let t of Ou){let{group:n,value:r}=ju(e,t.label,`figure ${t.key}`);i.set(t.key,r),s.append(n)}let c=ju(e,`Warning`,`warning`);c.value.id=`status-warning`,c.group.hidden=!0,s.append(c.group);let l=e.createElement(`div`);l.className=`full-status`,l.id=`full-status`;let u=e.createElement(`dl`);u.className=`more`;for(let t of ku){let{group:n,value:r}=ju(e,t.label,`figure ${t.key}`);i.set(t.key,r),u.append(n)}let d=e.createElement(`p`);d.className=`bank-note`,d.setAttribute(`aria-label`,`Sponsor bank`),d.hidden=!0,l.append(u,d);let f=e.createElement(`button`);f.type=`button`,f.className=`status-toggle`,f.setAttribute(`aria-controls`,l.id);let p=e.createElement(`span`);p.className=`visually-hidden`,p.textContent=Au;let m=e.createElement(`span`);m.className=`chevron`,m.setAttribute(`aria-hidden`,`true`),f.append(p,m),a.append(o,s,f),r.append(a,l);let h=!1,g=``,_=()=>n.layout?.current===`compact`,v=()=>{let e=_()&&!h;l.hidden=e,f.hidden=!_(),f.setAttribute(`aria-expanded`,String(!e)),r.classList.toggle(`expanded`,_()&&h),c.group.hidden=!e||g===``,c.value.textContent!==g&&(c.value.textContent=g),c.group.hidden?f.removeAttribute(`aria-describedby`):f.setAttribute(`aria-describedby`,c.value.id)},y=e=>{h=e,v()};f.addEventListener(`click`,()=>y(!h)),n.layout?.onChange(()=>v());let b=!1,x,S=e=>{e.stopImmediatePropagation(),e.cancelable&&e.preventDefault()};e.addEventListener(`pointerdown`,e=>{b&&(b=!1,clearTimeout(x));let t=e.target instanceof Element?e.target:null;h&&_()&&!r.contains(t)&&t?.closest(`dialog[open]`)==null&&(y(!1),b=!0,clearTimeout(x),S(e))},{capture:!0});for(let t of[`pointerup`,`mousedown`,`mouseup`,`touchend`])e.addEventListener(t,e=>{b&&(S(e),t===`pointerup`&&(clearTimeout(x),x=setTimeout(()=>b=!1,500)))},{capture:!0,passive:!1});return e.addEventListener(`click`,e=>{b&&(b=!1,clearTimeout(x),S(e))},{capture:!0}),v(),{element:r,get expanded(){return _()&&h},update(e){let n=yu(e,t);for(let[e,t]of i)t.textContent!==n[e]&&(t.textContent=n[e]);let r=Tu(e);d.textContent!==r&&(d.textContent=r),d.hidden=r===``;let a=au(iu(e,t));a!==g&&(g=a,v())},collapse(){y(!1)}}}var Nu=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function Pu(e,t,n){if(e===`player`)return`you`;let r=t.staff.members.find(t=>t.id===e)??t.staff.former?.find(t=>t.id===e);return r===void 0?e:n===void 0?r.name:`${r.name} (${n.staff.roles[r.role].name.toLowerCase()})`}var Fu=e=>e.charAt(0).toUpperCase()+e.slice(1);function Iu(e,t,n){return t.length===0?`Choose evidence to fight. With none, a fight would win ${xl(On(e.reason,[],n.disputes))} of the time.`:`Win chance ${xl(On(e.reason,t,n.disputes))} with the evidence chosen.`}function Lu(e,t,n){let r=bl(e.deadlineDay,n.clock.cutoffMinute),i=e.deadlineDay-t;return`${r} (${i===0?`today`:`in ${Nu(i,`business day`)}`}). Unanswered by then, it is lost by default.`}function Ru(e,t,n){let r=nr(e,t.merchantId),i=e.payments.items.find(e=>e.id===t.paymentId),a=i===void 0?``:`, card •••• ${i.signals.cardLast4}`,o=t.approvedBy;return{chargebackId:t.id,title:`${q(t.amount)} at ${r.name}: ${Cn[t.reason]}`,fields:[{label:`Reason`,value:Cn[t.reason]},{label:`Original payment`,value:`${t.paymentId}: ${q(t.amount)} at ${r.name}${a}, approved ${bl(o.day,o.minute)}`},{label:`Approved by`,value:Fu(Pu(o.by,e))},{label:`Debited`,value:`${q(t.amount+t.fee)} from cash on ${bl(t.arrivedDay,n.clock.openMinute)}: the ${q(t.amount)} disputed and a ${q(t.fee)} fee. A win returns the amount, not the fee. If it is lost, both are recovered from ${r.name}’s unsettled funds first, then its reserve, and only the rest from your cash.`},{label:`Evidence deadline`,value:Lu(t,e.clock.day,n)},{label:`Held by`,value:Fu(Pu(t.heldBy,e))}],evidence:t.available.map(e=>({kind:e,label:wn[e],answers:`+${xl(n.disputes.answerBps[t.reason][e])} win chance against ${Tn(Cn[t.reason])}`})),noEvidence:t.available.length===0?`${r.name} can supply no evidence for this one, so it can only be accepted.`:``}}function zu(e,t){let n=e.recovery;return n===null?`${q(e.amount+e.fee)} lost.`:`${q(n.total)} lost: ${q(n.fromUnsettled)} recovered from ${t}’s unsettled funds, ${q(n.fromReserve)} from its reserve, ${q(n.fromCash)} from your cash.`}function Bu(e,t){let n=nr(e,t.merchantId).name,r=`${t.id}, ${q(t.amount)} at ${n} (${Cn[t.reason]})`,i=t.outcome;if(i===null)return r;let a=bl(i.day,i.minute);switch(i.result){case`won`:return`${r}: won on ${a}. ${q(t.amount)} returned; the ${q(t.fee)} fee is not.`;case`lost`:return`${r}: fight lost on ${a}. ${zu(t,n)}`;case`accepted`:return`${r}: accepted by ${Pu(i.heldBy,e)} on ${a}. ${zu(t,n)}`;case`lostByDefault`:return`${r}: ${i.text}, held by ${Pu(i.heldBy,e)}, at ${a}. ${zu(t,n)}`}}function Vu(e,t){let n=e.disputes.items,r=n.filter(e=>e.status===`fighting`).slice(-5).reverse().map(e=>{let n=e.response;if(n===null||n.resolveDay===null)return e.id;let r=n.evidence.map(e=>Tn(wn[e])).join(`, `);return`${e.id}, ${q(e.amount)} (${Cn[e.reason]}): fought with ${r}; win chance ${xl(n.winBps)}; result on ${bl(n.resolveDay,t.clock.openMinute)}.`}),i=n.filter(e=>e.outcome!==null).slice(-5).reverse().map(t=>Bu(e,t));return{open:In(e).map(n=>Ru(e,n,t)),fighting:r,resolved:i}}function Hu(e){return{explanation:en,items:e.refunds.items.slice(-5).reverse().map(t=>{let n=nr(e,t.merchantId).name,r=t.batchId===null?`it goes back to the cardholder in the next settlement batch`:`it went back to the cardholder in ${t.batchId}`;return`${t.id}: ${q(t.amount)} of ${t.paymentId} refunded by ${n} on ${bl(t.day,t.minute)}; ${r}. No chargeback fee, and not counted in the chargeback ratio.`})}}function Uu(e,t){return e===null||e.disputes!==t.disputes||e.refunds!==t.refunds||e.merchants!==t.merchants||e.clock.day!==t.clock.day}function Wu(e,t,n){if(t.length===0){let t=e.createElement(`p`);return t.textContent=n,t}let r=e.createElement(`ul`);for(let n of t){let t=e.createElement(`li`);t.textContent=n,r.append(t)}return r}function Gu(e,t){let n=e.createElement(`section`);n.setAttribute(`aria-label`,t);let r=e.createElement(`h3`);r.textContent=t;let i=e.createElement(`div`);return n.append(r,i),{element:n,body:i}}function Ku(e,t,n){let r=e.createElement(`section`);r.className=`panel disputes`,r.id=`panel-disputes`,r.setAttribute(`aria-label`,`Disputes`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Disputes`;let a=e.createElement(`p`);a.className=`hint`,a.textContent=`A chargeback’s amount and fee leave your cash the moment it arrives. Accept it, or fight it with evidence before its deadline. A lost one is recovered from the merchant’s unsettled funds, then its reserve, and only then your cash.`;let o=Gu(e,`Chargebacks to answer`),s=Gu(e,`Fights waiting for a result`),c=Gu(e,`Outcomes`),l=Gu(e,`Refunds`),u=e.createElement(`p`);u.className=`hint`;let d=e.createElement(`div`);l.body.append(u,d),r.append(i,a,o.element,s.element,c.element,l.element);let f=new Map,p=(e,t,r)=>{let i=f.get(e);i===void 0&&(i=n.command(t,r),f.set(e,i)),n.dispatch(i)},m=new Map,h=(n,r)=>{let i=e.createElement(`article`);i.className=`chargeback`,i.setAttribute(`aria-label`,`Chargeback of ${n.title}`);let a=e.createElement(`h4`);a.textContent=n.title;let o=e.createElement(`dl`);for(let t of n.fields){let n=e.createElement(`dt`);n.textContent=t.label;let r=e.createElement(`dd`);r.textContent=t.value,o.append(n,r)}let s=m.get(n.chargebackId)??new Set;m.set(n.chargebackId,s);let c=()=>n.evidence.map(e=>e.kind).filter(e=>s.has(e)),l=e.createElement(`p`);l.className=`outlook`,l.setAttribute(`aria-live`,`polite`);let u=e.createElement(`div`);u.className=`actions`;let d=e.createElement(`button`);d.type=`button`,d.className=`primary`,d.textContent=`Fight with chosen evidence`;let f=e.createElement(`button`);f.type=`button`,f.textContent=`Accept`;let h=()=>{l.textContent=n.evidence.length===0?n.noEvidence:Iu(r,c(),t),d.disabled=s.size===0},g=[a,o];if(n.evidence.length>0){let t=e.createElement(`fieldset`),r=e.createElement(`legend`);r.textContent=`Evidence the merchant can supply`,t.append(r);for(let r of n.evidence){let n=e.createElement(`label`),i=e.createElement(`input`);i.type=`checkbox`,i.checked=s.has(r.kind),i.addEventListener(`change`,()=>{i.checked?s.add(r.kind):s.delete(r.kind),h()});let a=e.createElement(`span`);a.className=`hint`,a.textContent=` (${r.answers})`,n.append(i,e.createTextNode(` ${r.label}`),a),t.append(n)}g.push(t)}return d.addEventListener(`click`,()=>{let e=c();e.length!==0&&p(`fight:${n.chargebackId}:${e.join(`,`)}`,`fightChargeback`,{chargebackId:n.chargebackId,evidence:e})}),f.addEventListener(`click`,()=>p(`accept:${n.chargebackId}`,`acceptChargeback`,{chargebackId:n.chargebackId})),u.append(...n.evidence.length>0?[d,f]:[f]),g.push(l,u),i.append(...g),h(),i},g=!1,_=null;return{element:r,get open(){return g},setOpen(e){g=e,r.hidden=!e},update(n){if(!Uu(_,n))return;_=n;let r=Vu(n,t),i=new Map(n.disputes.items.map(e=>[e.id,e]));for(let e of m.keys())i.get(e)?.status!==`open`&&m.delete(e);r.open.length===0?o.body.replaceChildren(Wu(e,[],`No chargebacks to answer.`)):o.body.replaceChildren(...r.open.map(e=>h(e,i.get(e.chargebackId)))),s.body.replaceChildren(Wu(e,r.fighting,`No fights waiting.`)),c.body.replaceChildren(Wu(e,r.resolved,`No outcomes yet.`));let a=Hu(n);u.textContent=a.explanation,d.replaceChildren(Wu(e,a.items,`No refunds yet.`))}}}var qu=Object.freeze({cash:`Your cash`,founderCapital:`Founder capital`,networkSettlement:`Owed by the card network`,collateral:`Collateral held by the sponsor bank`,margin:`Your margin`,interchangeAndSchemeFees:`Interchange and scheme fees`,chargebackFees:`Chargeback fees`,chargebackLosses:`Chargeback losses`,fines:`Sponsor bank fines`,salaries:`Salaries`,coaching:`Staff coaching`,founderLoan:`Founder loan`,returnedToCardholders:`Returned to cardholders`});function Ju(e,t){let n=/^merchant:(.+):(unsettled|reserve)$/.exec(t);return n===null?qu[t]:`${e.merchants.find(e=>e.id===n[1])?.name??n[1]}: ${n[2]===`unsettled`?`unsettled funds`:`reserve`}`}function Yu(e){return e>0?`+${q(e)} debit`:`${q(e)} credit`}function Xu(e,t){return{id:t.id,when:bl(t.day,t.minute),memo:t.memo,lines:t.lines.map(t=>({account:Ju(e,t.account),amount:Yu(t.amount)}))}}var Zu=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function Qu(e){return tu(e).map(t=>({value:t.account,label:`${Ju(e,t.account)}: ${q(t.balance)}, ${Zu(t.postings,`posting`)}`}))}function $u(e,t,n,r=Ql(Xl(e,n.clock))){let i=eu(e.ledger,t),a=i.at(-1)?.balanceAfter??0,o=i.slice(-30).reverse(),s=i.length===0?`Balance ${q(0)}. No postings yet.`:`Balance ${q(a)}, the sum of its ${Zu(i.length,`posting`)}.`+(i.length>o.length?` Showing the latest ${o.length}.`:``);return{heading:Ju(e,t),summary:s,rows:o.map(t=>{let n=r.get(t.posting.id)??[],i=n.length>3;return{posting:Xu(e,t.posting),amount:Yu(t.amount),balanceAfter:q(t.balanceAfter),payments:n,follow:i?[]:n,covers:i?`Covers ${Zu(n.length,`payment`)}; follow one from the payment list.`:null}})}}var ed=Object.freeze({pending:`waiting`,held:`held`,captured:`approved`,declined:`declined`});function td(e){return[...e.payments.items].reverse().map(t=>({value:t.id,label:`${t.id} · ${nr(e,t.merchantId).name} · ${q(t.signals.amount)} · ${ed[t.status]}`}))}function nd(e,t,n,r){let i=t=>nr(e,t).name,a=bl(t.day,t.minute),o=i(n.merchantId),s=q(n.signals.amount);switch(t.stage){case`arrived`:return{title:`Authorisation request`,when:a,text:`${o} asked to take ${s} on a card ending ${n.signals.cardLast4}.`};case`waiting`:return t.status===`held`?{title:`Held for review`,when:`Now`,text:`Held in the authorisation queue. Decide it before the cutoff, or it is declined as abandoned.`}:{title:`Waiting`,when:`Now`,text:`In the authorisation queue, waiting for a decision.`};case`decided`:{let n=t.decision;return n.action===`approve`?{title:`Approved`,when:a,text:`Approved by ${Pu(n.by,e)}, and captured at once into the next settlement batch.`}:n.reason===`abandoned`?{title:`Declined as abandoned`,when:a,text:`It was still held at the cutoff, so it was declined. It earns nothing and moved no money.`}:n.reason===`merchantStopped`?{title:`Declined`,when:a,text:`${o} stopped taking payments before it was decided. It moved no money.`}:{title:`Declined`,when:a,text:`Declined by ${Pu(n.by,e)}. It earns nothing and moved no money.`}}case`captured`:return{title:`Captured`,when:a,text:`The card network owes ${s}, held as ${o}’s unsettled funds until settlement.`};case`settled`:{let e=t.line;return{title:`Settled in ${t.batch.id}`,when:a,text:`The batch settled ${o}’s ${Zu(e.captures,`capture`)} (${q(e.gross)}): merchant service charge ${q(e.msc)}, interchange and scheme fees ${q(e.interchange)}, your margin ${q(e.margin)}, reserve hold ${q(e.reserveHold)}, net payout ${q(e.payout)}.`}}case`reserveHeld`:{let e=t.hold,n=e.releaseDay===null?`until the merchant leaves and its window closes`:`until ${bl(e.releaseDay,r.clock.openMinute)}`;return{title:`Reserve hold ${e.id}`,when:a,text:`${q(e.amount)} of ${o}’s payout from ${t.batch.id} held in its reserve ${n}.`}}case`reserveReleased`:return{title:`Reserve released`,when:a,text:`What was left of ${t.hold.id} was paid back to ${o} from its reserve.`};case`payoutPaid`:return{title:`Payout`,when:a,text:`${q(t.line.payout-t.line.recovered)} paid to ${o} for ${t.batch.id}${t.line.recovered>0?`, less ${q(t.line.recovered)} of chargeback recoveries`:``}.`};case`payoutDue`:return{title:`Payout due`,when:bl(t.day,r.clock.openMinute),text:`${q(t.line.payout-t.line.recovered)} to ${o} for ${t.batch.id}.`};case`payoutWithheld`:return{title:`Payout withheld`,when:bl(t.day,r.clock.openMinute),text:`${o} has failed, so ${q(t.line.payout-t.line.recovered)} for ${t.batch.id} is not paid.`};case`refunded`:return{title:`Refund ${t.refund.id}`,when:a,text:`${o} refunded ${q(t.refund.amount)}. It goes back to the cardholder through the next settlement, with no chargeback fee and no effect on the chargeback ratio.`};case`refundSettled`:return{title:`Refund netted in ${t.batch.id}`,when:a,text:`The batch took the refund out of what the card network paid for ${o}.`};case`chargeback`:{let e=t.chargeback;return{title:`Chargeback ${e.id}`,when:a,text:`${Cn[e.reason]}. ${q(e.amount)} and the ${q(e.fee)} chargeback fee left your cash at once. Evidence deadline ${bl(e.deadlineDay,r.clock.cutoffMinute)}.`}}case`fought`:{let n=t.response,r=n.evidence.map(e=>Tn(wn[e])).join(`, `);return{title:`Fought`,when:a,text:`Fought by ${Pu(n.by,e)} with ${r}. It resolves on Day ${n.resolveDay??t.day}.`}}case`chargebackResolved`:{let n=t.chargeback,r=t.outcome;return r.result===`won`?{title:`Chargeback won`,when:a,text:`${q(n.amount)} came back to your cash; the ${q(n.fee)} fee did not.`}:r.result===`accepted`?{title:`Chargeback accepted`,when:a,text:`Accepted by ${Pu(r.heldBy,e)}: the loss stands.`}:r.result===`lost`?{title:`Fight lost`,when:a,text:`The issuer kept the money: the loss stands.`}:{title:`Lost by default`,when:a,text:`${En[0].toUpperCase()}${En.slice(1)}, held by ${Pu(r.heldBy,e)}.`}}case`recovered`:return{title:`Recovery`,when:a,text:zu(t.chargeback,i(t.chargeback.merchantId))}}}function rd(e,t,n,r=Xl(e,n.clock)){let i=e.payments.items.find(e=>e.id===t),a=r.get(t);if(i===void 0||a===void 0)return null;let o=Ql(r),s=new Map(e.ledger.postings.map(e=>[e.id,e])),c=a.filter(e=>e.postingId!==null).length;return{heading:`${i.id}: ${q(i.signals.amount)} at ${nr(e,i.merchantId).name}`,summary:`Arrived ${bl(i.day,ql(i,n.clock))}. ${Zu(a.length,`step`)}, ${Zu(c,`posting`)}.`+(c>0?` A settlement or payout posting covers every payment the merchant had in that batch.`:``),steps:a.map(t=>{let r=t.postingId===null?void 0:s.get(t.postingId),a=r===void 0?0:(o.get(r.id)?.length??1)-1;return{...nd(e,t,i,n),posting:r===void 0?null:Xu(e,r),shared:a>0?`Shared with ${Zu(a,`other payment`)}.`:null}})}}function id(e){let t=ae(e.ledger),n=t===0n?`Every posting balances: its debits (+) and credits (−) sum to £0.00, and so does the whole ledger.`:`The ledger is out by ${t} pence.`;return`${Zu(e.ledger.postings.length,`posting`)}. ${n} Every balance the game shows is summed from these postings.`}function ad(e,t){return e===null||e.ledger!==t.ledger||e.payments!==t.payments||e.settlement!==t.settlement||e.reserves!==t.reserves||e.refunds!==t.refunds||e.disputes!==t.disputes||e.merchants!==t.merchants}function od(e,t){let n=e.createElement(`section`);n.setAttribute(`aria-label`,t);let r=e.createElement(`h3`);r.textContent=t;let i=e.createElement(`div`);return n.append(r,i),{element:n,body:i}}function sd(e,t,n){let r=e.createElement(`p`);return r.textContent=t,n!==void 0&&(r.className=n),r}function cd(e,t,n){let r=e.createElement(`p`),i=e.createElement(`label`);i.htmlFor=t,i.textContent=n;let a=e.createElement(`select`);a.id=t,r.append(i,e.createTextNode(` `),a);let o=``;return{wrap:r,select:a,set(t,n){let r=t.map(e=>`${e.value}\u0000${e.label}`).join(``);r!==o&&(o=r,a.replaceChildren(...t.map(t=>{let n=e.createElement(`option`);return n.value=t.value,n.textContent=t.label,n}))),a.value!==n&&(a.value=n)}}}function ld(e,t){let n=e.createElement(`ul`);n.setAttribute(`aria-label`,`Lines of ${t.id}`);for(let r of t.lines){let t=e.createElement(`li`);t.textContent=`${r.account}: ${r.amount}`,n.append(t)}return n}function ud(e,t){let n=e.createElement(`section`);n.className=`panel ledger`,n.id=`panel-ledger`,n.setAttribute(`aria-label`,`Ledger`),n.hidden=!0;let r=e.createElement(`h2`);r.textContent=`Ledger`;let i=sd(e,``,`status`),a=od(e,`Postings by account`),o=od(e,`Postings by payment`),s=cd(e,`ledger-account`,`Account`),c=cd(e,`ledger-payment`,`Payment`),l=e.createElement(`div`),u=e.createElement(`div`);a.body.append(s.wrap,l),o.body.append(c.wrap,u),n.append(r,i,a.element,o.element);let d=`cash`,f=null,p=!1,m=null,h=null,g=null,_=null,v=n=>{let r=Xl(n,t.clock),a=Ql(r);i.textContent=id(n),s.set(Qu(n),d);let o=$u(n,d,t,a),p=e.createElement(`ol`);p.className=`postings`,p.setAttribute(`aria-label`,`Postings on ${o.heading}`);for(let t of o.rows){let n=e.createElement(`li`),r=e.createElement(`article`);r.setAttribute(`aria-label`,`Posting ${t.posting.id}`);let i=e.createElement(`h4`);i.textContent=`${t.posting.id} · ${t.posting.when}`,r.append(i,sd(e,t.posting.memo),sd(e,`${o.heading}: ${t.amount} · balance after ${t.balanceAfter}`),ld(e,t.posting));for(let n of t.follow){let t=e.createElement(`button`);t.type=`button`,t.textContent=`Follow ${n}`,t.dataset.payment=n,r.append(t)}t.covers!==null&&r.append(sd(e,t.covers)),n.append(r),p.append(n)}l.replaceChildren(sd(e,o.summary),...o.rows.length>0?[p]:[]);let m=td(n);if(f!==null&&r.has(f)||(f=[...n.payments.items].reverse().find(e=>e.status===`captured`)?.id??m[0]?.value??null),f===null)c.wrap.hidden=!0,u.replaceChildren(sd(e,`No payment has arrived yet.`));else{c.wrap.hidden=!1,c.set(m,f);let i=rd(n,f,t,r),a=e.createElement(`ol`);a.className=`trail`,a.setAttribute(`aria-label`,`Steps of ${f}`);for(let t of i.steps){let n=e.createElement(`li`),r=e.createElement(`h4`);r.textContent=`${t.title} · ${t.when}`,n.append(r,sd(e,t.text)),t.posting===null?n.append(sd(e,`No posting: no money moved at this step.`)):(n.append(sd(e,`Posting ${t.posting.id}: ${t.posting.memo}`),ld(e,t.posting)),t.shared!==null&&n.append(sd(e,t.shared))),a.append(n)}let o=e.createElement(`h4`);o.textContent=i.heading,u.replaceChildren(o,sd(e,i.summary),a)}h=n,g=d,_=f},y=()=>{m!==null&&p&&v(m)};return s.select.addEventListener(`change`,()=>{let e=s.select.value;ee(e)&&(d=e),y()}),c.select.addEventListener(`change`,()=>{f=c.select.value,y()}),l.addEventListener(`click`,e=>{let t=e.target?.closest(`button`)?.dataset.payment;t!==void 0&&(f=t,y(),c.select.focus({preventScroll:!0}),o.element.scrollIntoView?.({block:`start`}))}),{element:n,get open(){return p},setOpen(e){p=e,n.hidden=!e,e&&y()},update(e){m=e,p&&(ad(h,e)||g!==d||_!==f)&&v(e)},showPayment(e){return m===null||!m.payments.items.some(t=>t.id===e)?!1:(f=e,y(),!0)}}}var dd=Object.freeze([{id:`authorisation`,name:`Authorisation queue`,job:`Approve, decline or hold payments.`},{id:`disputes`,name:`Disputes`,job:`Accept or fight chargebacks.`},{id:`settlement`,name:`Settlement`,job:`Run the daily settlement batch before the cutoff.`},{id:`applications`,name:`Merchant applications`,job:`Approve or decline merchants who want to take payments.`},{id:`ledger`,name:`Ledger`,job:`Every posting, by account and by payment.`}]);function fd(e){let t=e.settlement.lastRunDay!==e.clock.day&&(cn(e).length>0||Za(e).some(e=>e.station===`settlement`));return{authorisation:tr(e).length,disputes:In(e).length,settlement:+!!t,applications:et(e).length,incidents:ri(e).length}}function pd(e){return e.authorisation+e.disputes+e.settlement+e.applications+e.incidents}function md(e,t){let n=e.clock.day+1,r=0;for(let i of e.merchants)i.status===`active`&&i.firstPaymentDay<=n&&(r+=t.merchants.types[i.type].paymentsPerDay);return r+1+In(e).length+et(e).length}function hd(e,t){return md(e,t)>t.onboarding.onePersonItemsPerDay}function gd(e,t){let n=md(e,t),r=t.onboarding.onePersonItemsPerDay,i=`A day’s work: about ${n.toLocaleString(`en-GB`)} items from ${e.merchants.filter(e=>e.status===`active`).length} merchants`;return hd(e,t)?`${i}, more than the ${r} or so one person can clear: hire help.`:`${i}; one person clears about ${r}.`}function _d(e){return`${e.toLocaleString(`en-GB`)} waiting`}var vd=`Stations`;function yd(e,t,n){let r=e.createElement(`button`);r.type=`button`,r.className=`stations-control`,r.setAttribute(`aria-controls`,t);let i=e.createElement(`span`);i.className=`name`,i.textContent=vd;let a=e.createElement(`span`);a.className=`count`,r.append(i,e.createTextNode(` `),a),r.addEventListener(`click`,n);let o=-1,s={element:r,setTotal(e){e!==o&&(o=e,a.textContent=_d(e),r.classList.toggle(`busy`,e>0))},setOpen(e){r.setAttribute(`aria-expanded`,String(e))}};return s.setTotal(0),s.setOpen(!1),s}var bd={money:q,percent:xl};function xd(e,t){if(e.kind===`choice`)return String(t);let n=t;return e.unit===`money`?`${Math.floor(n/100)}.${String(n%100).padStart(2,`0`)}`:e.unit===`percent`?n%100==0?String(n/100):`${Math.floor(n/100)}.${String(n%100).padStart(2,`0`)}`:String(n)}function Sd(e,t){if(e.kind===`choice`)return e.options.some(e=>e.value===t)?t:null;let n=t.trim().replace(/,/g,``),r;if(e.unit===`money`){let e=/^£?(\d{1,9})(?:\.(\d{1,2}))?$/.exec(n);if(e===null)return null;r=Number(e[1])*100+Number((e[2]??`0`).padEnd(2,`0`))}else if(e.unit===`percent`){let e=/^(\d{1,3})(?:\.(\d{1,2}))?%?$/.exec(n);if(e===null)return null;r=Number(e[1])*100+Number((e[2]??`0`).padEnd(2,`0`))}else{if(!/^\d{1,7}$/.test(n))return null;r=Number(n)}return r>=e.min&&r<=e.max?r:null}var Cd={money:`an amount in pounds, like 25.00`,percent:`a percentage, like 50`,count:`a whole number`,score:`a whole number`,days:`a whole number of days`,months:`a whole number of months`};function wd(e,t){let n=xr(e,t);if(n===void 0)throw RangeError(`no signal ${t} at ${e}`);return n}function Td(e,t=br[e][0].id){let n=wd(e,t),r=n.kind===`choice`?n.options[0].value:``;return{signal:n.id,comparison:n.kind===`choice`?`eq`:`ge`,input:r}}function Ed(e,t){return{station:t,rules:e.rules.map(e=>({action:e.action,conditions:e.conditions.map(e=>({signal:e.signal,comparison:e.comparison,input:xd(wd(t,e.signal),e.value)}))})),fallback:e.fallback.action}}var Dd=(e,t,n)=>e.map((e,r)=>r===t?n:e);function Od(e,t){return e.rules.length<t.work.maxRules}function kd(e,t){return e.conditions.length<t.work.maxConditions}function Ad(e,t){return Od(e,t)?{...e,rules:[...e.rules,{conditions:[Td(e.station)],action:dr[e.station][0]}]}:e}function jd(e,t){return{...e,rules:e.rules.filter((e,n)=>n!==t)}}function Md(e,t,n){let r=t+n;if(t<0||t>=e.rules.length||r<0||r>=e.rules.length)return e;let i=[...e.rules];return[i[t],i[r]]=[i[r],i[t]],{...e,rules:i}}function Nd(e,t,n){let r=e.rules[t];return r===void 0||!kd(r,n)?e:{...e,rules:Dd(e.rules,t,{...r,conditions:[...r.conditions,Td(e.station)]})}}function Pd(e,t,n){let r=e.rules[t];return r===void 0||r.conditions.length<=1?e:{...e,rules:Dd(e.rules,t,{...r,conditions:r.conditions.filter((e,t)=>t!==n)})}}function Fd(e,t,n,r){let i=e.rules[t],a=i?.conditions[n];if(i===void 0||a===void 0)return e;let o=r.signal!==void 0&&r.signal!==a.signal?Td(e.station,r.signal):{...a,...r};return{...e,rules:Dd(e.rules,t,{...i,conditions:Dd(i.conditions,n,o)})}}function Id(e,t,n){let r=e.rules[t];return r===void 0?e:{...e,rules:Dd(e.rules,t,{...r,action:n})}}function Ld(e,t){return{...e,fallback:t}}function Rd(e,t){let n=[];for(let[t,r]of e.rules.entries()){let i=[];for(let[n,a]of r.conditions.entries()){let r=wd(e.station,a.signal),o=Sd(r,a.input);if(o===null){let e=r.kind===`choice`?`one of its options`:Cd[r.unit];return`Rule ${t+1}, condition ${n+1}: enter ${e} for ${r.label}.`}i.push({signal:a.signal,comparison:a.comparison,value:o})}n.push({conditions:i,action:r.action})}let r=Ar({rules:n,fallback:{action:e.fallback}},e.station,t);return typeof r==`string`?`${r.charAt(0).toUpperCase()}${r.slice(1)}.`:r}function zd(e,t){let n=e.rules[t],r=[];for(let i of n.conditions){let n=wd(e.station,i.signal),a=Sd(n,i.input);if(a===null)return`Rule ${t+1} needs a value for ${n.label}.`;r.push({signal:i.signal,comparison:i.comparison,value:a})}return zr({conditions:r,action:n.action},e.station,bd)}function Bd(e){return Br(e.fallback,e.station,e.rules.length>0)}var Vd=e=>dd.find(t=>t.id===e)?.name??e;function Hd(e,t){let n=[];for(let r of e.staff.members){let i=La(r,t);i!==null&&_t(e,i)&&n.push({id:r.id,label:`${r.name}, ${t.staff.roles[r.role].name.toLowerCase()} at the ${Vd(i)}`,station:i})}return n}function Ud(e,t,n){let r=La(t,n);return r===null||!_t(e,r)?[]:Hr(Ra(e,t.id),r,bd)}var Wd=e=>Sr(e).map(e=>({value:e,label:Pr(e)}));function Gd(e,t,n){let r=e.createElement(`label`);return r.append(e.createTextNode(t),n),r}function Kd(e,t,n){let r=e.createElement(`select`);for(let n of t){let t=e.createElement(`option`);t.value=n.value,t.textContent=n.label,r.append(t)}return r.value=n,r}function qd(e,t,n,r,i=!1){let a=e.createElement(`button`);return a.type=`button`,a.textContent=t,a.setAttribute(`aria-label`,n),a.disabled=i,a.addEventListener(`click`,r),a}function Jd(e,t,n){let r=e.createElement(`section`);r.className=`panel rules-builder`,r.id=`panel-rules`,r.setAttribute(`aria-label`,`Staff rules`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Staff rules`;let a=e.createElement(`p`);a.className=`status`;let o=e.createElement(`div`),s=e.createElement(`h3`);s.textContent=`Rules in force`;let c=e.createElement(`ol`);c.className=`sentences`;let l=e.createElement(`h3`);l.textContent=`Edit the rules`;let u=e.createElement(`div`),d=e.createElement(`p`);d.className=`problem`,d.setAttribute(`role`,`alert`);let f=e.createElement(`p`);f.setAttribute(`role`,`status`);let p=e.createElement(`button`);p.type=`button`,p.className=`primary`,p.textContent=`Save rules`;let m=e.createElement(`div`);m.className=`actions`,m.append(p);let h=e.createElement(`div`);h.append(s,c,l,u,d,m,f),r.append(i,a,o,h);let g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=()=>y,w=(e,t=!0)=>{y=e,b=null,f.textContent=``,d.textContent=``,t&&T()},T=()=>{if(y===null){u.replaceChildren();return}let n=y,r=[];for(let[i,a]of n.rules.entries()){let o=i+1,s=e.createElement(`fieldset`);s.className=`rule`;let c=e.createElement(`legend`);c.textContent=`Rule ${o}`;let l=e.createElement(`p`);l.className=`sentence`,l.textContent=zd(n,i),s.append(c,l);for(let[t,r]of a.conditions.entries()){let c=wd(n.station,r.signal),u=e.createElement(`div`);u.className=`condition`,u.setAttribute(`role`,`group`),u.setAttribute(`aria-label`,`Rule ${o}, condition ${t+1}`);let d=Kd(e,br[n.station].map(e=>({value:e.id,label:e.label})),r.signal);d.addEventListener(`change`,()=>w(Fd(C(),i,t,{signal:d.value})));let f=Kd(e,Wd(c),r.comparison);f.addEventListener(`change`,()=>w(Fd(C(),i,t,{comparison:f.value})));let p;if(c.kind===`choice`){let n=Kd(e,c.options,r.input);n.addEventListener(`change`,()=>w(Fd(C(),i,t,{input:n.value}))),p=n}else{let n=e.createElement(`input`);n.type=`text`,n.inputMode=`decimal`,n.autocomplete=`off`,n.value=r.input,n.placeholder=c.unit===`money`?`0.00`:`0`,n.addEventListener(`input`,()=>{w(Fd(C(),i,t,{input:n.value}),!1),l.textContent=zd(C(),i)}),p=n}u.append(Gd(e,t===0?`If`:`And`,d),Gd(e,`Comparison`,f),Gd(e,c.kind===`number`&&c.unit===`money`?`Value (£)`:c.kind===`number`&&c.unit===`percent`?`Value (%)`:`Value`,p)),a.conditions.length>1&&u.append(qd(e,`Remove condition`,`Remove condition ${t+1} of rule ${o}`,()=>w(Pd(C(),i,t)))),s.append(u)}let u=Kd(e,dr[n.station].map(e=>({value:e,label:Lr(n.station,e)})),a.action);u.addEventListener(`change`,()=>w(Id(C(),i,u.value)));let d=e.createElement(`div`);d.className=`actions`,d.append(qd(e,`Add condition (and)`,`Add a condition to rule ${o}`,()=>w(Nd(C(),i,t)),!kd(a,t)),qd(e,`Move up`,`Move rule ${o} up`,()=>w(Md(C(),i,-1)),i===0),qd(e,`Move down`,`Move rule ${o} down`,()=>w(Md(C(),i,1)),i===n.rules.length-1),qd(e,`Delete rule`,`Delete rule ${o}`,()=>w(jd(C(),i)))),s.append(Gd(e,`Then`,u),d),r.push(s)}let i=e.createElement(`div`);if(i.className=`actions`,i.append(qd(e,`Add rule`,`Add a rule`,()=>w(Ad(C(),t)),!Od(n,t))),r.push(i),!Od(n,t)){let n=e.createElement(`p`);n.textContent=`${t.work.maxRules} rules is the most; the fallback covers the rest.`,r.push(n)}let a=Kd(e,[...dr[n.station],`judgement`].map(e=>({value:e,label:e===`judgement`?`use your judgement`:Lr(n.station,e)})),n.fallback);a.addEventListener(`change`,()=>w(Ld(C(),a.value)));let o=e.createElement(`p`);o.className=`sentence`,o.textContent=Bd(n),r.push(Gd(e,`Anything no rule matches`,a),o),u.replaceChildren(...r)},E=n=>{let r=n.staff.members.find(e=>e.id===v);x=r===void 0?null:Ra(n,r.id),c.replaceChildren(...(r===void 0?[]:Ud(n,r,t)).map(t=>{let n=e.createElement(`li`);return n.textContent=t,n}))},D=(e,n)=>{v=n;let r=e.staff.members.find(e=>e.id===n),i=r===void 0?null:La(r,t);y=r===void 0||i===null?null:Ed(Ra(e,r.id),i),b=null,d.textContent=``,f.textContent=``,E(e),T()},O=n=>{S=n.staff.members;let r=Hd(n,t);if(h.hidden=r.length===0,r.length===0){a.textContent=`Nobody on staff works a queue yet. Hire someone, then set their rules here.`,o.replaceChildren(),D(n,null);return}a.textContent=`Rules are tried in order and the first that matches decides; anything no rule matches gets the fallback. Up to ${t.work.maxRules} rules each. Time stops while you edit.`,v!==null&&r.some(e=>e.id===v)||(v=r[0].id);let i=Kd(e,r.map(e=>({value:e.id,label:e.label})),v);i.addEventListener(`change`,()=>D(_,i.value)),o.replaceChildren(Gd(e,`Staff member`,i)),D(n,v)};return p.addEventListener(`click`,()=>{if(y===null||v===null)return;let e=Rd(y,t);typeof e==`string`?d.textContent=e:(d.textContent=``,b===null&&(b=n.command(`setRules`,{staffId:v,rules:e})),n.dispatch(b))}),{element:r,get open(){return g},setOpen(e){let t=e!==g;g=e,r.hidden=!e,e&&t&&_!==null&&O(_),t&&n.onOpenChange?.(e)},selectStaff(e){v=e,g&&_!==null&&O(_)},update(e){_=e,g&&(S===e.staff.members?v!==null&&Ra(e,v)!==x&&(E(e),f.textContent=`Saved. These rules apply from the next item.`):O(e))}}}var Yd=e=>dd.find(t=>t.id===e)?.name??e,Xd=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`,Zd=e=>e.endsWith(`.”`)?e:`${e}.`,Qd={approve:`approved it`,decline:`declined it`,accept:`accepted it`,fight:`fought it`,run:`ran it`,skip:`left it unrun`,escalate:`escalated it`};function $d(e){return e.source?.kind===`rule`&&e.rule!==null?`rule ${e.source.index+1}: “${zr(e.rule,e.station,bd)}”`:e.fallback===null?null:`the fallback: “${Br(e.fallback.action,e.station,!0)}”`}function ef(e,t){let n=$d(e);if(t===void 0)return`A slip: nobody worked it before its deadline, so it was lost by default.`;let r=Qd[t.done]??t.done;switch(e.mistake){case`yourRule`:return`Your rule: ${n??`the rule`} did what it said, and that cost money.`;case`slip`:return`A slip: ${n??`the rule`} said to ${Lr(e.station,t.intended)}; they ${r} instead, at a ${xl(t.errorBps)} slip rate${t.queue>t.capacity?` with ${Xd(t.queue,`item`)} in a queue they can work ${t.capacity} of a day`:``}.`;case`judgement`:return`Judgement: left to their judgement by ${n??`the fallback`}, they ${r}, a wrong call (${xl(t.errorBps)} of their calls are wrong at their skill).`}}function tf(e,t,n){let r=t=>nr(e,t).name,i=t.paymentId===null?void 0:e.payments.items.find(e=>e.id===t.paymentId),a=i===void 0?``:` at ${r(i.merchantId)}`,o=t.fromCash===null?``:t.fromCash===t.amount?` All of it is out of your cash so far.`:` ${q(t.fromCash)} of it is out of your cash; the merchant’s funds covered the rest.`;switch(t.cause){case`chargedBack`:return`${t.paymentId}${a} was charged back (${t.chargebackId}): ${q(t.amount)}, the amount and the chargeback fee, left your cash on ${bl(t.day,t.minute)}.${o}`;case`falseDecline`:{let r=n.merchants.falseDeclinePenalty,o=i===void 0?t.amount:rr(i,nr(e,i.merchantId),n).approveEarns;return`${t.paymentId}${a} was genuine: declining it forwent ${q(o)} of margin, and the merchant lost ${Xd(r,`satisfaction point`)}. No money moved.`}case`chargebackAccepted`:return`${t.chargebackId} on ${t.paymentId}${a} was accepted though the merchant’s evidence would likely have won it: ${q(t.amount)} lost.${o}`;case`deadlineMissed`:return`${t.chargebackId} on ${t.paymentId}${a} was lost by default: deadline missed. ${q(t.amount)} lost.${o}`;case`soundDeclined`:{let n=e.work.decisions.find(e=>e.id===t.decisionId),r=n===void 0?void 0:tt(e,n.itemId);return`${r===void 0?`The application`:`${r.id} from ${r.name}`} was sound: declining it forwent ${q(t.amount)} of margin, a month of its expected volume. No money moved.`}case`unsoundApproved`:{let n=e.work.decisions.find(e=>e.id===t.decisionId),r=n===void 0?void 0:tt(e,n.itemId),i=r===void 0?`an application`:r.id;return`${t.chargebackId} on ${t.paymentId}${a}, the merchant approved from ${i} though it was not sound: ${q(t.amount)}, the amount and the chargeback fee, left your cash on ${bl(t.day,t.minute)}.${o}`}case`payoutsDelayed`:return`Day ${t.settlementDay}’s batch was left unrun, so ${q(t.amount)} of payouts are paid a business day late and each merchant lost ${Xd(n.merchants.latePayoutPenalty,`satisfaction point`)}. No money has moved yet.`}}function nf(e){let t=ii(e),n=[];return t.lost>0&&n.push(`${q(t.lost)} lost (${q(t.fromCash)} from your cash)`),t.forgone>0&&n.push(`${q(t.forgone)} of margin forgone`),t.delayed>0&&n.push(`${q(t.delayed)} of payouts delayed`),`Cost so far: ${n.join(`; `)||`nothing yet`}.`}var rf={editRule:`You chose to edit their rules.`,coach:`You had them coached.`,move:`You moved them to another station.`,takeBack:`You took their queue back.`,hire:`You chose to hire more help.`,letGo:`You let them go.`};function af(e,t,n){let r=Pu(t.staffId,e,n),i=t.costs[0],a=i.decisionId===null?void 0:e.work.decisions.find(e=>e.id===i.decisionId),o=t.costs.length,s=`${t.id}: ${ya[t.mistake]} at ${Yd(t.station)}, ${r}${o>1?` (${Xd(o,`cost`)})`:``}`,c=a===void 0?`${r} held it.`:Zd(`Decided by ${r} at ${bl(a.day,a.minute)}${$d(t)===null?`, using their judgement`:` under ${$d(t)}`}`),l=new Map(e.ledger.postings.map(e=>[e.id,e])),u=t.costs.map(t=>({text:tf(e,t,n),paymentId:t.paymentId,postings:t.postingIds.flatMap(t=>{let n=l.get(t);return n===void 0?[]:[{id:n.id,text:`Posting ${n.id}, ${bl(n.day,n.minute)}: ${n.memo}`,lines:n.lines.map(t=>`${Ju(e,t.account)}: ${Yu(t.amount)}`)}]})})),d=e.staff.members.find(e=>e.id===t.staffId),f=t.status===`open`,p=[];if(f&&d!==void 0){p.push({response:`editRule`,label:`Edit ${d.name}’s rules`,disabled:null}),p.push({response:`coach`,label:`Coach ${d.name} (${q(n.incidents.coachCostPence)}, skill +1 in ${Xd(n.incidents.coachDays,`business day`)})`,disabled:li(e,d,n)});for(let t of ui(e,d,n))p.push({response:`move`,station:t,label:`Move ${d.name} to ${Yd(t)}`,disabled:null});p.push({response:`takeBack`,label:`Take ${Yd(n.staff.roles[d.role].station)} back from ${d.name}`,disabled:ai(e,d.id)?`You already took it back.`:null}),p.push({response:`hire`,label:`Hire more help`,disabled:null}),p.push({response:`letGo`,label:`Let ${d.name} go`,disabled:null})}let m=t.response===null?null:`Closed on ${bl(t.response.day,t.response.minute)}. ${rf[t.response.kind]}`;return{id:t.id,open:f,title:s,decision:c,mistake:ef(t,a),costs:u,total:nf(t),responses:p,closed:m,staffId:t.staffId}}function of(e,t){let n=ri(e),r=e.incidents.items.filter(e=>e.status!==`open`).reverse(),i=[...n,...r].map(n=>af(e,n,t));return{summary:n.length===0?e.incidents.items.length===0?`No incidents. When a staff decision costs money, it is traced here with the rule or slip behind it.`:`No open incidents.`:`${Xd(n.length,`open incident`)}. Each traces a cost to the decision, the staff member, the rule or slip behind it and the postings. Respond to close it.`,incidents:i,benched:e.incidents.benched.map(n=>{let r=e.staff.members.find(e=>e.id===n);return{staffId:n,text:r===void 0?n:`You took back ${Yd(t.staff.roles[r.role].station)} from ${r.name}.`}})}}function sf(e,t){let n=ri(e);if(n.length===0)return null;let r=n[0],i=n.length-1,a=tf(e,r.costs[r.costs.length-1],t);return`${Pu(r.staffId,e,t)}: ${ya[r.mistake]}. ${a}${i>0?` (${Xd(i,`more open incident`)}.)`:``}`}function cf(e,t,n){let r=e.createElement(`section`);r.className=`panel incidents`,r.id=`panel-incidents`,r.setAttribute(`aria-label`,`Incidents`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Incidents`;let a=e.createElement(`p`);a.className=`status`;let o=e.createElement(`div`);r.append(i,a,o);let s=!1,c=null,l=null,u=r=>{l=r;let i=of(r,t);a.textContent=i.summary;let s=[];for(let t of i.benched){let r=e.createElement(`p`);r.textContent=`${t.text} `;let i=e.createElement(`button`);i.type=`button`,i.textContent=`Give it back`;let a=n.command(`giveQueueBack`,{staffId:t.staffId});i.addEventListener(`click`,()=>n.dispatch(a)),r.append(i),s.push(r)}let c=e.createElement(`ol`);c.className=`incident-list`;for(let t of i.incidents){let r=e.createElement(`li`),i=e.createElement(`article`);i.setAttribute(`aria-label`,t.title);let a=e.createElement(`h3`);a.textContent=`${t.open?`Open`:`Closed`} · ${t.title}`;let o=e.createElement(`p`);o.textContent=t.decision;let s=e.createElement(`p`);s.textContent=t.mistake,i.append(a,o,s);let l=e.createElement(`ul`);l.setAttribute(`aria-label`,`Costs`);for(let r of t.costs){let t=e.createElement(`li`),i=e.createElement(`p`);i.textContent=r.text,t.append(i);for(let n of r.postings){let r=e.createElement(`p`);r.className=`posting`,r.textContent=`${n.text}. ${n.lines.join(`; `)}.`,t.append(r)}if(r.paymentId!==null&&n.onFollow!==void 0){let i=e.createElement(`button`);i.type=`button`,i.textContent=`Follow ${r.paymentId} in the ledger`;let a=r.paymentId;i.addEventListener(`click`,()=>n.onFollow?.(a)),t.append(i)}l.append(t)}let u=e.createElement(`p`);if(u.textContent=t.total,i.append(l,u),t.closed!==null){let n=e.createElement(`p`);n.textContent=t.closed,i.append(n)}if(t.responses.length>0){let r=e.createElement(`div`);r.className=`actions`,r.setAttribute(`role`,`group`),r.setAttribute(`aria-label`,`Respond to ${t.id}`);for(let i of t.responses){let a=e.createElement(`button`);a.type=`button`,a.textContent=i.label,i.disabled!==null&&(a.disabled=!0,a.title=i.disabled);let o=i.station===void 0?{incidentId:t.id,response:i.response}:{incidentId:t.id,response:i.response,station:i.station},s=n.command(`respondToIncident`,o);a.addEventListener(`click`,()=>{n.dispatch(s),i.response===`editRule`&&n.openRules?.(t.staffId),i.response===`hire`&&n.openHiring?.()}),r.append(a)}i.append(r)}r.append(i),c.append(r)}i.incidents.length>0&&s.push(c),o.replaceChildren(...s)},d=e=>l===null||l.incidents!==e.incidents||l.staff!==e.staff||l.ledger!==e.ledger||l.work.decisions!==e.work.decisions;return{element:r,get open(){return s},setOpen(e){s=e,r.hidden=!e,e&&c!==null&&u(c)},update(e){c=e,s&&d(e)&&u(e)}}}var lf=`A staff decision cost money`;function uf(e,t,n){let r=e.createElement(`aside`);r.className=`incident-notice`,r.hidden=!0,r.setAttribute(`aria-labelledby`,`incident-notice-heading`);let i=e.createElement(`div`);i.setAttribute(`role`,`status`);let a=e.createElement(`h2`);a.id=`incident-notice-heading`,a.textContent=lf;let o=e.createElement(`p`);i.append(a,o);let s=e.createElement(`button`);s.type=`button`,s.textContent=`Open incidents`;let c=e.createElement(`button`);c.type=`button`,c.textContent=`Later`;let l=e.createElement(`div`);l.className=`actions`,l.append(s,c),r.append(i,l);let u=0,d=0,f=()=>{u=d,r.hidden=!0};return s.addEventListener(`click`,()=>{f(),n.openIncidents()}),c.addEventListener(`click`,f),{element:r,update(e){d=e.incidents.nextId-1;let n=e.bank.runEnd===null?sf(e,t):null;n===null||d<=u?r.hidden=!0:(o.textContent!==n&&(o.textContent=n),r.hidden=!1)}}}var df=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function ff(e,t){return Pu(e.settlement.batches.find(e=>e.id===t)?.by??`player`,e)}function pf(e,t){let n=e.payments.items.find(e=>e.id===t)?.decision??e.disputes.items.find(e=>e.paymentId===t)?.approvedBy;return n==null?`${t} was approved`:`${t} was approved by ${Pu(n.by,e)} on ${bl(n.day,n.minute)}`}function mf(e,t,n){let r=t=>nr(e,t).name;switch(t.kind){case`chargebackArrived`:{let i=t.chargeback;return{title:`Chargeback ${i.id}: ${q(i.amount+i.fee)} from your cash`,text:`The cardholder’s bank charged back ${i.paymentId} at ${r(i.merchantId)}: ${Cn[i.reason]}. ${pf(e,i.paymentId)}. ${q(i.amount)} and the ${q(i.fee)} chargeback fee left your cash at once. Respond by ${bl(i.deadlineDay,n.clock.cutoffMinute)}.`}}case`chargebackWon`:{let n=t.chargeback,r=n.response===null?`you`:Pu(n.response.by,e);return{title:`Chargeback ${n.id} won: ${q(n.amount)} back`,text:`The fight ${r} started on ${n.paymentId} won: ${q(n.amount)} came back to your cash. The ${q(n.fee)} fee did not. ${pf(e,n.paymentId)}.`}}case`chargebackRecovered`:{let n=t.chargeback,i=n.outcome,a=i===null?`It was lost`:i.result===`accepted`?`It was accepted by ${Pu(i.heldBy,e)}`:i.result===`lost`?`The fight ${Pu(i.heldBy,e)} started was lost`:`It was ${i.text}, held by ${Pu(i.heldBy,e)}`;return{title:`Chargeback ${n.id} recovered: ${q(t.recovery.fromCash)} from your cash`,text:`${a}. ${zu(n,r(n.merchantId))} ${pf(e,n.paymentId)}.`}}case`reserveHeld`:{let i=t.hold,a=i.releaseDay===null?`until the merchant leaves and its window closes`:`until ${bl(i.releaseDay,n.clock.openMinute)}`;return{title:`Reserve hold: ${q(i.amount)} from ${r(i.merchantId)}`,text:`Settlement ${i.batchId}, which ${ff(e,i.batchId)} ran, held ${q(i.amount)} of ${r(i.merchantId)}’s payout in its ${i.kind} reserve, ${a}. The reserve is the merchant’s money, held by you to cover its chargebacks.`}}case`reserveReleased`:{let n=t.hold;return{title:`Reserve released: ${q(-(t.posting===null?0:t.posting.lines.find(e=>e.account===`cash`)?.amount??0))} to ${r(n.merchantId)}`,text:`Hold ${n.id}, taken from ${r(n.merchantId)}’s payout in ${n.batchId} on Day ${n.takenDay} (a settlement ${ff(e,n.batchId)} ran), reached the end of its hold, so what was left of it was paid back from its reserve out of your cash.`}}case`refundMade`:{let n=t.refund;return{title:`Refund: ${q(n.amount)} by ${r(n.merchantId)}`,text:`${r(n.merchantId)} refunded ${n.paymentId}. ${pf(e,n.paymentId)}. It goes back to the cardholder through the next settlement, out of the merchant’s funds, with no chargeback fee and no effect on the chargeback ratio.`}}case`collateralToppedUp`:return{title:`Collateral top-up: ${q(t.assessment.topUp)} from your cash`,text:`At settlement ${t.assessment.batchId}, which ${ff(e,t.assessment.batchId)} ran: ${xu(t.assessment)}`};case`fined`:return{title:`Sponsor bank fine: ${q(t.review.fine)}`,text:`Review of monitoring period ${t.review.period}: ${Su(t.review)}`};case`payoutsDelayed`:{let e=t.missed,i=e.merchants.map(e=>`${r(e.merchantId)} ${q(e.payout)}`).join(`, `);return{title:`Payouts delayed: ${q(e.total)}`,text:`Settlement was not run before the Day ${e.day} cutoff, so ${q(e.total)} of payouts are paid a business day late (${i}). Each merchant lost ${df(n.merchants.latePayoutPenalty,`satisfaction point`)}. No money has moved yet.`}}case`founderLoan`:{let e=t.loan;return{title:`Founder loan: ${q(e.amount)} into your cash`,text:`Cash could not cover ${e.covers}, so you lent the company ${q(e.amount)} from your own pocket. It stays on the books as a founder loan. Until your first hire the company cannot go under; after it, a debit cash cannot cover ends the run.`}}case`payroll`:{let n=t.payday,r=n.lines.map(t=>`${e.staff.members.find(e=>e.id===t.staffId)?.name??t.staffId} ${q(t.amount)} for ${df(t.days,`day`)}`).join(`, `);return{title:`Payday: ${q(n.total)} in salaries from your cash`,text:`Salaries for business days ${n.fromDay}–${n.toDay}, each paid for the days they were on staff in the period: ${r}.`}}case`staffMistake`:{let r=t.incident,i=$d(r);return{title:`Staff mistake (${ya[r.mistake]}): ${Pu(r.staffId,e)}, ${r.id}`,text:`${tf(e,t.cost,n)} ${Zd(`${Pu(r.staffId,e,n)} ${t.cost.decisionId===null?`held it`:`made the decision`}${i===null?``:` under ${i}`}`)} Respond to ${r.id} under Incidents.`}}case`staffApproved`:{let r=t.paymentIds.length;return{title:`Approved by ${Pu(t.staffId,e)}: ${df(r,`payment`)}, ${q(t.total)}`,text:`${Pu(t.staffId,e,n)} approved ${df(r,`payment`)} on Day ${t.day} under their rules (${t.paymentIds.join(`, `)}), so each was captured: the card network owes the amount, held as the merchant’s unsettled funds until the next settlement.`}}case`staffSettlement`:{let r=t.batch,i=r.merchants.reduce((e,t)=>e+t.payout,0),a=r.merchants.reduce((e,t)=>e+t.captures,0);return{title:`Settlement ${r.id} run by ${Pu(r.by,e)}`,text:`${Pu(r.by,e,n)} ran the Day ${r.day} batch: ${df(a,`capture`)} settled, ${q(i)} to pay the merchants on ${bl(r.payoutDay,n.clock.openMinute)}.`}}}}function hf(e,t){let n=new Map;for(let e of t)for(let t of e.lines)n.set(t.account,(n.get(t.account)??0)+t.amount);return[...n].filter(([,e])=>e!==0).map(([t,n])=>({account:Ju(e,t),amount:Yu(n)}))}function gf(e,t){return nu(e,t.clock).slice(0,40).map(n=>({key:n.key,kind:n.kind,when:bl(n.day,n.minute),...mf(e,n,t),accounts:hf(e,n.postings),paymentId:n.paymentId}))}function _f(e,t){return e===null||e.ledger!==t.ledger||e.disputes!==t.disputes||e.reserves!==t.reserves||e.refunds!==t.refunds||e.bank!==t.bank||e.settlement!==t.settlement||e.merchants!==t.merchants||e.staff!==t.staff||e.payroll!==t.payroll||e.incidents!==t.incidents||e.payments!==t.payments}function vf(e,t,n={}){let r=e.createElement(`section`);r.className=`panel feed`,r.id=`panel-feed`,r.setAttribute(`aria-label`,`Event feed`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Event feed`;let a=e.createElement(`p`);a.className=`status`,a.textContent=`Money that moved for a reason you did not just choose, newest first, with why.`;let o=e.createElement(`div`);r.append(i,a,o),o.addEventListener(`click`,e=>{let t=e.target?.closest(`button`)?.dataset.payment;t!==void 0&&n.onFollow?.(t)});let s=!1,c=null,l=null,u=r=>{l=r;let i=gf(r,t);if(i.length===0){let t=e.createElement(`p`);t.textContent=`Nothing yet. Chargebacks, recoveries, reserve holds and releases, refunds, collateral top-ups, fines, late payouts, staff work and staff mistakes appear here.`,o.replaceChildren(t);return}let a=e.createElement(`ol`);a.className=`feed-entries`;for(let t of i){let r=e.createElement(`li`),i=e.createElement(`article`);i.setAttribute(`aria-label`,t.title);let o=e.createElement(`h3`);o.textContent=t.title;let s=e.createElement(`p`);s.textContent=t.when;let c=e.createElement(`p`);if(c.textContent=t.text,i.append(o,s,c),t.accounts.length>0){let n=e.createElement(`ul`);n.setAttribute(`aria-label`,`Accounts affected`);for(let r of t.accounts){let t=e.createElement(`li`);t.textContent=`${r.account}: ${r.amount}`,n.append(t)}i.append(n)}if(t.paymentId!==null&&n.onFollow!==void 0){let n=e.createElement(`button`);n.type=`button`,n.textContent=`Follow ${t.paymentId} in the ledger`,n.dataset.payment=t.paymentId,i.append(n)}r.append(i),a.append(r)}o.replaceChildren(a)};return{element:r,get open(){return s},setOpen(e){s=e,r.hidden=!e,e&&c!==null&&u(c)},update(e){c=e,s&&_f(l,e)&&u(e)}}}var yf=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`,bf={reviewPayment:`review a payment`,respondChargeback:`respond to a chargeback`,runSettlement:`run a settlement`},xf=(e,t)=>dd.find(n=>n.id===t.staff.roles[e].station)?.name??t.staff.roles[e].station,Sf=(e,t)=>`Skill ${e} of ${t.staff.maxSkill}`,Cf=(e,t)=>`${q(e)} a pay period (every ${yf(t.staff.payPeriodDays,`business day`)})`,wf=e=>`${yf(e,`item`)} a business day`;function Tf(e,t){return{id:e.id,name:e.name,skill:Sf(e.skill,t),salary:Cf(e.salaryPence,t),capacity:wf(e.capacity),hireLabel:`Hire ${e.name} as ${t.staff.roles[e.role].name.toLowerCase()}`}}function Ef(e,t){let n=t.staff.roles[e.role].name;return`${e.name}, ${n.toLowerCase()} at the ${xf(e.role,t)} desk since Day ${e.hiredDay}: ${Sf(e.skill,t).toLowerCase()}, ${wf(e.capacity)}, ${Cf(e.salaryPence,t)}.`}function Df(e,t){if(e.staff.members.length===0)return`No staff yet, so no payroll.`;let n=e.clock.day;for(;!Si(n,t);)n+=1;let r=Ci(e,n,t).reduce((e,t)=>e+t.amount,0);return`Next payday: ${bl(n,t.clock.cutoffMinute)}, ${q(r)} in salaries from your cash.`}function Of(e,t){let n=e.staff;if(n.unlocked===null){let r=yt.filter(e=>n.jobs[e]).map(e=>bf[e]);return{unlocked:!1,status:`Hiring opens once you ${yt.filter(e=>!n.jobs[e]).map(e=>bf[e]).join(`, `)}, or at the end of Day ${t.staff.unlockByDay} at the latest.`+(r.length===0?``:` Done so far: ${r.join(`, `)}.`),roles:[],staff:[],payday:Df(e,t)}}return{unlocked:!0,status:n.members.length===0?`Pick a role, then one of its candidates. They sit at that station’s desk and are paid from your cash every payday. Until your first hire the company cannot go under: a founder loan covers any shortfall.`:`${n.members.length===1?`1 person`:`${n.members.length.toLocaleString(`en-GB`)} people`} on staff. Hire more to take on more queues.`,roles:b.map(r=>{let i=vt(e,r,t);return{role:r,name:t.staff.roles[r].name,station:xf(r,t),closed:i?null:`${xf(r,t)} has no queue: merchants arrive pre-approved.`,candidates:i?n.candidates.filter(e=>e.role===r).map(e=>Tf(e,t)):[]}}),staff:n.members.map(e=>Ef(e,t)),payday:Df(e,t)}}function kf(e,t,n){let r=e.createElement(`section`);r.className=`panel hiring`,r.id=`panel-hiring`,r.setAttribute(`aria-label`,`Hiring`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Hiring`;let a=e.createElement(`p`);a.className=`status`;let o=e.createElement(`div`),s=e.createElement(`h3`);s.textContent=`On staff`;let c=e.createElement(`div`),l=e.createElement(`p`);r.append(i,a,o,s,c,l);let u=new Map,d=e=>{let t=u.get(e);t===void 0&&(t=n.command(`hire`,{candidateId:e}),u.set(e,t)),n.dispatch(t)},f=!1,p=null,m=0,h=n=>{p=n.staff,m=n.clock.day;let r=Of(n,t);if(a.textContent=r.status,o.replaceChildren(...r.roles.map(t=>{let n=e.createElement(`section`);n.className=`role`,n.setAttribute(`aria-label`,t.name);let r=e.createElement(`h3`);if(r.textContent=`${t.name} · works the ${t.station}`,n.append(r),t.closed!==null){let r=e.createElement(`p`);return r.textContent=t.closed,n.append(r),n}for(let r of t.candidates){let t=e.createElement(`article`);t.className=`candidate`,t.setAttribute(`aria-label`,`Candidate ${r.name}`);let i=e.createElement(`h4`);i.textContent=r.name;let a=e.createElement(`dl`);for(let[t,n]of[[`Skill`,r.skill],[`Salary`,r.salary],[`Capacity`,r.capacity]]){let r=e.createElement(`dt`);r.textContent=t;let i=e.createElement(`dd`);i.textContent=n,a.append(r,i)}let o=e.createElement(`button`);o.type=`button`,o.textContent=`Hire`,o.setAttribute(`aria-label`,r.hireLabel),o.addEventListener(`click`,()=>d(r.id)),t.append(i,a,o),n.append(t)}return n})),r.staff.length===0){let t=e.createElement(`p`);t.textContent=`Nobody yet.`,c.replaceChildren(t)}else{let t=e.createElement(`ul`);for(let n of r.staff){let r=e.createElement(`li`);r.textContent=n,t.append(r)}c.replaceChildren(t)}l.textContent=r.payday},g=null;return{element:r,get open(){return f},setOpen(e){let t=e!==f;f=e,r.hidden=!e,e&&g!==null&&h(g),t&&n.onOpenChange?.(e)},update(e){g=e,f&&(p!==e.staff||m!==e.clock.day)&&h(e)}}}var Af=`Make your first hire`;function jf(e,t){return`${e.staff.unlocked?.why===`coreJobs`?`You have done each job once: reviewed a payment, answered a chargeback and run settlement.`:`Day ${t.staff.unlockByDay} is over and you have been doing every job alone.`} Hire someone to work one station’s queue: pick a role and one of its candidates.`}function Mf(e,t,n){let r=e.createElement(`aside`);r.className=`hire-prompt`,r.hidden=!0,r.setAttribute(`aria-labelledby`,`hire-prompt-heading`);let i=e.createElement(`div`);i.setAttribute(`role`,`status`);let a=e.createElement(`h2`);a.id=`hire-prompt-heading`,a.textContent=Af;let o=e.createElement(`p`);i.append(a,o);let s=e.createElement(`button`);s.type=`button`,s.textContent=`Choose a hire`;let c=e.createElement(`button`);c.type=`button`,c.textContent=`Later`;let l=e.createElement(`div`);l.className=`actions`,l.append(s,c),r.append(i,l);let u=null,d=!1;return s.addEventListener(`click`,()=>{u!==null&&n.dispatch(u),n.openHiring()}),c.addEventListener(`click`,()=>{u!==null&&n.dispatch(u)}),{element:r,update(e){let i=e.staff.prompt&&e.bank.runEnd===null;i!==d&&(d=i,r.hidden=!i,i?(o.textContent=jf(e,t),u=n.command(`dismissHirePrompt`,{})):u=null)}}}var Nf=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function Pf(e){return e.kind===`fixed`?`Fixed, up to ${q(e.targetPence)}`:e.bps===0?`No reserve`:`Rolling ${xl(e.bps)}`}function Ff(e,t){let n=t.reserves;return e.kind===`fixed`?`Fixed: holds ${xl(n.fixedHoldBps)} of each payout until ${q(e.targetPence)} is held, released ${Nf(n.fixedReleaseAfterDays,`business day`)} after the merchant leaves.`:e.bps===0?`No reserve: nothing is held from its payouts.`:`Rolling: holds ${xl(e.bps)} of each payout for ${Nf(n.rollingHoldDays,`business day`)}, then releases it.`}function If(e,t,n,r){let i=`${q(r.amount)} held on Day ${r.takenDay} (${r.batchId})`;if(r.releasedDay!==null)return`${i}: released to the merchant on Day ${r.releasedDay}.`;let a=Pe(r,t,n.reserves),o=Ie(r,t)&&Lf(e,t.id)>0?` or, if later, once its open chargebacks are resolved`:``;return t.failedDay===null?a===null?`${i}: kept until the merchant leaves, then ${Nf(n.reserves.fixedReleaseAfterDays,`business day`)}.`:`${i}: to be released on Day ${a}${o}.`:`${i}: kept against chargebacks, released on Day ${a}${o}.`}function Lf(e,t){return e.disputes.items.filter(e=>e.merchantId===t&&(e.status===`open`||e.status===`fighting`)).length}function Rf(e,t,n){if(t.failedDay!==null){let r=t.failedDay+n.reserves.failedReleaseAfterDays,i=Lf(e,t.id),a=i===0?``:`, and after that until its ${Nf(i,`open chargeback`)} ${i===1?`is`:`are`} resolved`;return`Failed on Day ${t.failedDay}: no more payments or payouts. Its reserve is kept against chargebacks on its past payments until Day ${r}${a}.`}return t.leftDay===null?`Taking payments`:`Left on Day ${t.leftDay}: its satisfaction fell below ${n.merchants.leaveBelowSatisfaction}.`}function zf(e,t){return e.merchants.map(n=>{let r=Ge(t.merchants,n.type),i=e.reserves.holds.filter(e=>e.merchantId===n.id),a=We(e,n.id);return{merchantId:n.id,title:n.name,fields:[{label:`Type`,value:`${r.name}, ${r.riskCategory} risk`},{label:`Status`,value:Rf(e,n,t)},{label:`Satisfaction`,value:`${n.satisfaction} of 100 (leaves below ${t.merchants.leaveBelowSatisfaction})`},{label:`Reserve`,value:Ff(n.reserve,t)},{label:`Reserve held`,value:q(ke(e.ledger,n.id))},...n.status===`failed`?[{label:`Payouts withheld`,value:q(Math.max(0,0-F(e.ledger,j(n.id,`unsettled`))))}]:[]],holds:i.slice(-6).reverse().map(r=>If(e,n,t,r)),choices:t.reserves.choices.map(e=>({label:Pf(e),current:Ve(e,n.reserve)})),changes:a,canChange:n.status===`active`}})}function Bf(e,t){return e===null||e.merchants!==t.merchants||e.reserves!==t.reserves||e.ledger!==t.ledger}function Vf(e,t,n){let r=e.createElement(`section`);r.className=`panel merchants`,r.id=`panel-merchants`,r.setAttribute(`aria-label`,`Merchants`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Merchants`;let a=e.createElement(`p`);a.className=`hint`,a.textContent=`A reserve is the merchant’s money that you hold against its future chargebacks. A change applies from the next settlement batch.`;let o=e.createElement(`p`);o.className=`workload`;let s=e.createElement(`ul`);s.className=`merchant-list`,r.append(i,a,o,s);let c=new Map,l=new Map,u=r=>{let i=e.createElement(`li`),a=e.createElement(`article`);a.setAttribute(`aria-label`,`Merchant ${r.title}`);let o=e.createElement(`h3`);o.textContent=r.title;let s=e.createElement(`dl`),l=e.createElement(`h4`);l.textContent=`Reserve holds`;let u=e.createElement(`div`),d=e.createElement(`label`);d.textContent=`Change reserve`;let f=e.createElement(`select`);f.id=`reserve-${r.merchantId}`,d.htmlFor=f.id,r.choices.forEach((t,n)=>{let r=e.createElement(`option`);r.value=String(n),r.textContent=t.label,f.append(r)});let p=e.createElement(`button`);p.type=`button`,p.textContent=`Set reserve`,p.setAttribute(`aria-label`,`Set reserve for ${r.title}`);let m=e.createElement(`p`);m.className=`status`,m.setAttribute(`aria-live`,`polite`);let h=e.createElement(`div`);h.className=`actions`,h.append(d,f,p),a.append(o,s,l,u,h,m),i.append(a);let g={item:i,fields:s,holds:u,select:f,apply:p,note:m,current:r};return p.addEventListener(`click`,()=>{let e=Number(f.value),r=t.reserves.choices[e];if(r===void 0)return;let i=g.current;if(i.choices[e]?.current){m.textContent=`That is the reserve already set.`;return}let a=`${i.merchantId}:${i.changes}:${e}`,o=c.get(a);o===void 0&&(o=n.command(`setReserve`,{merchantId:i.merchantId,reserve:r}),c.set(a,o)),n.dispatch(o)}),g},d=(t,n)=>{let r=t.current;t.current=n;let i=t.fields;i.replaceChildren();for(let t of n.fields){let n=e.createElement(`dt`);n.textContent=t.label;let r=e.createElement(`dd`);r.textContent=t.value,i.append(n,r)}if(n.holds.length===0){let n=e.createElement(`p`);n.textContent=`No holds yet.`,t.holds.replaceChildren(n)}else{let r=e.createElement(`ul`);for(let t of n.holds){let n=e.createElement(`li`);n.textContent=t,r.append(n)}t.holds.replaceChildren(r)}if(t.apply.disabled=!n.canChange,t.select.disabled=!n.canChange,n.changes!==r.changes&&(t.note.textContent=`Reserve changed: it applies from the next settlement batch.`),t.select.dataset.touched!==`yes`){let e=n.choices.findIndex(e=>e.current);e>=0&&(t.select.value=String(e))}},f=!1,p=null;return{element:r,get open(){return f},setOpen(e){f=e,r.hidden=!e},update(e){let n=gd(e,t);if(o.textContent!==n&&(o.textContent=n),Bf(p,e)){p=e;for(let n of zf(e,t)){let e=l.get(n.merchantId);e===void 0&&(e=u(n),e.select.addEventListener(`change`,()=>e.select.dataset.touched=`yes`),l.set(n.merchantId,e),s.append(e.item)),n.changes!==e.current.changes&&delete e.select.dataset.touched,d(e,n)}}}}}var Hf=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`,Uf={consistent:`Consistent: the website matches the stock and the business described`,concerns:`Raised concerns: the website does not match the stock or the business described`},Wf={clear:`Clear`,flagged:`Flagged: a director is linked to a failed or flagged business`};function Gf(e,t){let n=t.reserves.choices.findIndex(t=>Ve(t,e));return n<0?0:n}function Kf(e,t,n){let r=n.merchants.types[t.type],i=e.work.escalations.find(e=>e.station===`applications`&&e.itemId===t.id),a=i===void 0?``:` Escalated to you by ${Pu(i.staffId,e,n)}.`;return{applicationId:t.id,title:`${t.name}, ${r.name.toLowerCase()}`,fields:[{label:`Business type`,value:`${r.name}, ${r.riskCategory} risk`},{label:`Months trading`,value:`Trading for ${Hf(t.signals.monthsTrading,`month`)}`},{label:`Website and stock check`,value:Uf[t.signals.websiteCheck]},{label:`Director check`,value:Wf[t.signals.directorCheck]},{label:`Expected monthly volume`,value:q(t.signals.expectedMonthlyVolumePence)},{label:`Average ticket`,value:q(t.signals.averageTicketPence)}],status:`Withdrawn at ${bl(t.expiresDay,n.clock.cutoffMinute)} unless you decide it first.${a}`,choices:n.reserves.choices.map(Pf),startChoice:Gf(n.reserves.starting[t.type],n)}}function qf(e,t){return et(e).map(n=>Kf(e,n,t))}function Jf(e,t){let n=et(e);if(n.length===0)return`Nothing waiting.`;let r=Math.min(...n.map(e=>e.expiresDay));return`${n.length} waiting; first withdrawn ${bl(r,t.clock.cutoffMinute)}.`}function Yf(e,t){return e===null||e.onboarding!==t.onboarding||e.work.escalations!==t.work.escalations}var Xf={a:`approveApplication`,d:`declineApplication`};function Zf(e){return typeof HTMLElement>`u`||!(e instanceof HTMLElement)?!1:e.isContentEditable||[`INPUT`,`TEXTAREA`,`SELECT`].includes(e.tagName)}function Qf(e,t,n){let r=e.createElement(`section`);r.className=`panel applications`,r.id=`panel-applications`,r.setAttribute(`aria-label`,`Merchant applications`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Merchant applications`;let a=e.createElement(`p`);a.className=`hint`,a.textContent=`Approve with a reserve, or decline. An approved merchant starts sending payments the next business day; the reserve is held from its payouts against its chargebacks. Keys: A approve with the reserve picked, D decline, on the selected application.`;let o=e.createElement(`p`);o.textContent=`No applications waiting.`;let s=e.createElement(`ol`);s.className=`queue`,r.append(i,a,o,s);let c=new Map,l=new Map,u=[],d=null,f=!1,p=null,m=(e,r)=>{let i=l.get(r);if(i===void 0)return;let a=Number(i.select.value),o=t.reserves.choices[a];if(e===`approveApplication`&&o===void 0)return;let s=e===`approveApplication`?`${e}:${r}:${a}`:`${e}:${r}`,u=c.get(s);u===void 0&&(u=e===`approveApplication`?n.command(e,{applicationId:r,reserve:o}):n.command(`declineApplication`,{applicationId:r}),c.set(s,u)),n.dispatch(u)},h=e=>{d=e;for(let[e,t]of l){let n=e===d;n?t.item.setAttribute(`aria-current`,`true`):t.item.removeAttribute(`aria-current`),t.marker.textContent=n?`Selected`:``}},g=n=>{let r=e.createElement(`li`);r.className=`application`;let i=e.createElement(`article`);i.setAttribute(`aria-label`,`Application from ${n.title}`);let a=e.createElement(`h3`);a.textContent=n.title;let o=e.createElement(`span`);o.className=`selected`;let s=e.createElement(`p`);s.className=`status`;let c=e.createElement(`dl`);for(let t of n.fields){let n=e.createElement(`dt`);n.textContent=t.label;let r=e.createElement(`dd`);r.textContent=t.value,c.append(n,r)}let l=e.createElement(`label`);l.textContent=`Reserve if approved`;let u=e.createElement(`select`);u.id=`application-reserve-${n.applicationId}`,l.htmlFor=u.id,n.choices.forEach((t,n)=>{let r=e.createElement(`option`);r.value=String(n),r.textContent=t,u.append(r)}),u.value=String(n.startChoice);let d=e.createElement(`p`);d.className=`outlook`;let f=()=>{let e=t.reserves.choices[Number(u.value)];d.textContent=e===void 0?``:Ff(e,t)};f(),u.addEventListener(`change`,f);let p=e.createElement(`div`);p.className=`actions`;let g=e.createElement(`button`);g.type=`button`,g.className=`primary`,g.textContent=`Approve`,g.setAttribute(`aria-label`,`Approve ${n.title} with the reserve picked`),g.addEventListener(`click`,()=>m(`approveApplication`,n.applicationId));let _=e.createElement(`button`);_.type=`button`,_.textContent=`Decline`,_.setAttribute(`aria-label`,`Decline ${n.title}`),_.addEventListener(`click`,()=>m(`declineApplication`,n.applicationId)),p.append(g,_);let v=e.createElement(`div`);return v.className=`actions`,v.append(l,u),i.append(a,o,s,c,v,d,p),r.append(i),r.addEventListener(`focusin`,()=>h(n.applicationId)),r.addEventListener(`click`,()=>h(n.applicationId)),{item:r,status:s,marker:o,select:u,approve:g}};return e.addEventListener(`keydown`,t=>{if(!f||t.defaultPrevented||t.ctrlKey||t.metaKey||t.altKey||Zf(t.target)||e.querySelector(`dialog[open]`)!==null)return;let n=Xf[t.key.toLowerCase()];n!==void 0&&d!==null&&(t.preventDefault(),m(n,d))}),{element:r,get open(){return f},setOpen(e){f=e,r.hidden=!e},update(n){if(!Yf(p,n))return;p={onboarding:n.onboarding,work:n.work};let r=qf(n,t),i=r.map(e=>e.applicationId),a=e.activeElement,f=!1;for(let[e,t]of l)if(!i.includes(e)){a!==null&&t.item.contains(a)&&(f=!0),t.item.remove(),l.delete(e);for(let t of[...c.keys()])t.split(`:`)[1]===e&&c.delete(t)}for(let e of r){let t=l.get(e.applicationId);t===void 0&&(t=g(e),l.set(e.applicationId,t)),t.status.textContent!==e.status&&(t.status.textContent=e.status)}i.join()!==u.join()&&(u=i,s.replaceChildren(...i.map(e=>l.get(e).item)),a instanceof HTMLElement&&a!==e.activeElement&&s.contains(a)&&a.focus({preventScroll:!0})),o.hidden=r.length>0,h(d!==null&&l.has(d)?d:i[0]??null),f&&d!==null&&l.get(d).approve.focus()}}}var $f=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`,ep={authenticated:`Authenticated`,attempted:`Attempted, not completed`,notAuthenticated:`Not authenticated`};function tp(e){return e===0?`First seen today`:`First seen ${$f(e,`day`)} ago`}function np(e,t){return e===t?`Card ${e}, IP ${t}: same country`:`Card ${e}, IP ${t}: different countries`}function rp(e,t,n){let r=nr(e,t.merchantId),i=Ge(n.merchants,r.type),a=t.signals,o=rr(t,r,n),s=q(a.amount);return{paymentId:t.id,held:t.status===`held`,title:`${s} at ${r.name}`,status:t.status===`held`?`Held for review: declined as abandoned at ${yl(n.clock.cutoffMinute)} unless you decide it first.`:``,fields:[{label:`Amount`,value:s},{label:`Merchant`,value:`${r.name} · ${i.name}, ${i.riskCategory} risk`},{label:`Merchant age`,value:`Trading for ${$f(r.monthsTrading,`month`)}`},{label:`Card`,value:`•••• ${a.cardLast4}`},{label:`Card age`,value:tp(a.cardAgeDays)},{label:`Card and IP country`,value:np(a.cardCountry,a.ipCountry)},{label:`3-D Secure`,value:ep[a.threeDs]},{label:`Card velocity`,value:`${$f(a.velocity24h,`payment`)} on this card in 24 hours`},{label:`Risk score`,value:`${a.riskScore} of 99`}],approve:`Approve earns ${q(o.approveEarns)} margin. If it is fraud, a chargeback costs ${q(o.approveRiskIfFraud)}: the ${s} plus a ${q(n.payments.chargebackFeePence)} fee.`,decline:`Decline earns ${o.declineEarns===0?`nothing`:q(o.declineEarns)}. If it is genuine, it is a false decline: ${r.name} loses ${$f(o.declineSatisfactionCostIfGenuine,`satisfaction point`)} (now ${r.satisfaction} of 100).`}}function ip(e,t){return tr(e).map(n=>rp(e,n,t))}function ap(e,t){return e===null||e.payments!==t.payments||e.merchants!==t.merchants}var op={a:`approvePayment`,d:`declinePayment`,h:`holdPayment`};function sp(e){return typeof HTMLElement>`u`||!(e instanceof HTMLElement)?!1:e.isContentEditable||[`INPUT`,`TEXTAREA`,`SELECT`].includes(e.tagName)}function cp(e,t,n){let r=e.createElement(`section`);r.className=`panel auth`,r.id=`panel-authorisation`,r.setAttribute(`aria-label`,`Authorisation queue`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Authorisation queue`;let a=e.createElement(`p`);a.className=`hint`,a.textContent=`Keys: A approve, D decline, H hold for review, on the selected payment.`;let o=e.createElement(`p`);o.textContent=`No payments waiting.`;let s=e.createElement(`ol`);s.className=`queue`,r.append(i,a,o,s);let c=new Map,l=new Map,u=[],d=null,f=!1,p=null,m=(e,t)=>{let r=`${e}:${t}`,i=c.get(r);i===void 0&&(i=n.command(e,{paymentId:t}),c.set(r,i)),n.dispatch(i)},h=e=>{d=e;for(let[e,t]of l){let n=e===d;n?t.item.setAttribute(`aria-current`,`true`):t.item.removeAttribute(`aria-current`),t.marker.textContent=n?`Selected`:``}},g=t=>{let n=e.createElement(`li`);n.className=`payment`;let r=e.createElement(`article`);r.setAttribute(`aria-label`,`Payment of ${t.title}`);let i=e.createElement(`h3`);i.textContent=t.title;let a=e.createElement(`span`);a.className=`selected`;let o=e.createElement(`p`);o.className=`status`;let s=e.createElement(`dl`);for(let n of t.fields){let t=e.createElement(`dt`);t.textContent=n.label;let r=e.createElement(`dd`);r.textContent=n.value,s.append(t,r)}let c=e.createElement(`p`);c.className=`outlook`,c.textContent=t.approve;let l=e.createElement(`p`);l.className=`outlook`,l.textContent=t.decline;let u=e.createElement(`div`);u.className=`actions`;let d=(n,r)=>{let i=e.createElement(`button`);return i.type=`button`,i.textContent=n,i.addEventListener(`click`,()=>m(r,t.paymentId)),i},f=d(`Approve`,`approvePayment`);f.classList.add(`primary`);let p=d(`Decline`,`declinePayment`),g=d(`Hold for review`,`holdPayment`);return u.append(f,p,g),r.append(i,a,o,s,c,l,u),n.append(r),n.addEventListener(`focusin`,()=>h(t.paymentId)),n.addEventListener(`click`,()=>h(t.paymentId)),{item:n,status:o,marker:a,hold:g,approve:f,key:``}};return e.addEventListener(`keydown`,t=>{if(!f||t.defaultPrevented||t.ctrlKey||t.metaKey||t.altKey||sp(t.target)||e.querySelector(`dialog[open]`)!==null)return;let n=op[t.key.toLowerCase()];n!==void 0&&d!==null&&(t.preventDefault(),m(n,d))}),{element:r,get open(){return f},setOpen(e){f=e,r.hidden=!e},update(n){if(!ap(p,n))return;p={payments:n.payments,merchants:n.merchants};let r=ip(n,t),i=r.map(e=>e.paymentId),a=e.activeElement,f=!1;for(let[e,t]of l)if(!i.includes(e)){a!==null&&t.item.contains(a)&&(f=!0),t.item.remove(),l.delete(e);for(let t of Object.values(op))c.delete(`${t}:${e}`)}for(let e of r){let t=l.get(e.paymentId);t===void 0&&(t=g(e),l.set(e.paymentId,t));let n=`${e.status}|${e.decline}`;if(t.key!==n){t.key=n,t.status.textContent=e.status,t.hold.hidden=e.held;let r=t.item.querySelectorAll(`p.outlook`);r[1].textContent=e.decline}}i.join()!==u.join()&&(u=i,s.replaceChildren(...i.map(e=>l.get(e).item)),a instanceof HTMLElement&&a!==e.activeElement&&s.contains(a)&&a.focus({preventScroll:!0})),o.hidden=r.length>0,h(d!==null&&l.has(d)?d:i[0]??null),f&&d!==null&&l.get(d).approve.focus()}}}var lp=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function up(e,t){let n=e=>({backlog:e,text:e===0?`nothing waiting`:`${e} waiting`});switch(t){case`authorisation`:return n(tr(e).length);case`disputes`:return n(In(e).length);case`settlement`:{let t=lp(cn(e).length,`capture`);return e.settlement.lastRunDay===e.clock.day?{backlog:0,text:`today’s batch run; ${t} for the next one`}:{backlog:1,text:`today’s batch not run; ${t} waiting`}}case`applications`:return n(et(e).length)}}var dp=new WeakMap;function fp(e){let t=dp.get(e);return t===void 0&&(t=e.source.kind===`rule`&&e.rule!==null?{rank:e.source.index,text:`rule ${e.source.index+1}: “${zr(e.rule,e.station,bd)}”`}:{rank:2**53-1,text:`the fallback: “${Br(e.fallback?.action??e.intended,e.station,!0)}”`},dp.set(e,t)),t}function pp(e,t){let n=[...e.staff.members,...e.staff.former].map(e=>e.id),r=e=>n.includes(e)?n.indexOf(e):n.length,i=new Map;for(let n of t){let t=fp(n),r=`${n.staffId}\u0000${t.text}`,a=i.get(r);a===void 0&&(a={staff:n.staffId,rank:t.rank,seen:i.size,short:t.rank===2**53-1?`Fallback`:`Rule ${t.rank+1}`,label:`${Pu(n.staffId,e)}, ${t.text}`,decisions:0,mistakes:0},i.set(r,a)),a.decisions+=1,n.mistake!==null&&(a.mistakes+=1)}return[...i.values()].sort((e,t)=>r(e.staff)-r(t.staff)||e.rank-t.rank||e.seen-t.seen).map(e=>({short:e.short,label:e.label,decisions:e.decisions,mistakes:e.mistakes}))}function mp(e,t){let n=e.incidents.items.filter(e=>e.station===t);return va.map(e=>{let t=0,r=0,i=0;for(let a of n){if(a.mistake!==e)continue;let n=ii(a);t+=n.lost,r+=n.fromCash,i+=n.forgone}return{kind:e,name:ya[e],lost:t,fromCash:r,forgone:i}})}function hp(e,t){let n=e.staff.members;if(n.length===0)return null;let r=ri(e),i=[];for(let a of dd){if(a.id===`ledger`)continue;let o=a.id,s=n.filter(e=>t.staff.roles[e.role].station===o);if(s.length===0)continue;let c=e.work.decisions.filter(e=>e.station===o),{backlog:l,text:u}=up(e,o);i.push({station:o,name:a.name,staff:s.map(n=>`${Pu(n.id,e,t)}${ai(e,n.id)?`, queue taken back`:``}`).join(`, `),backlog:l,backlogText:u,workedToday:c.filter(t=>t.day===e.clock.day).length,byRule:pp(e,c),losses:mp(e,o),openIncidents:r.filter(e=>e.station===o).map(e=>e.id)})}return{rows:i}}function gp(e){let t=[];return e.fromCash>0&&t.push(`${q(e.fromCash)} from your cash`),e.forgone>0&&t.push(`${q(e.forgone)} of margin forgone`),`${e.name} ${q(e.lost)}${t.length>0?` (${t.join(`; `)})`:``}`}function _p(e){let t=e.byRule.length===0?`none yet`:e.byRule.map(e=>`${e.label}: ${lp(e.decisions,`decision`)}, ${lp(e.mistakes,`mistake`)}`).join(`; `),n=e.openIncidents.length===0?`none`:`${e.openIncidents.length} (${e.openIncidents.join(`, `)})`;return[`Staffed by ${e.staff}.`,`Backlog: ${e.backlogText}.`,`Worked today: ${lp(e.workedToday,`item`)}.`,`Decisions by rule: ${t}.`,`Money lost by mistake kind: ${e.losses.map(gp).join(`; `)}.`,`Open incidents: ${n}.`]}function vp(e,t){let n=e.createElement(`section`);n.className=`panel board`,n.id=`panel-board`,n.setAttribute(`aria-label`,`Staff board`),n.hidden=!0;let r=e.createElement(`h2`);r.textContent=`Staff board`;let i=e.createElement(`p`);i.className=`status`;let a=e.createElement(`div`);n.append(r,i,a);let o=!1,s=null,c=``,l=n=>{let r=hp(n,t),o=r?.rows??[],s=o.map(e=>[e.name,..._p(e)]),l=JSON.stringify(s);l!==c&&(c=l,i.textContent=r===null?`Nobody is on staff: the board fills in once you hire.`:`${lp(o.length,`staffed station`)}. Losses are what each kind of mistake has cost so far.`,a.replaceChildren(...s.map(([t,...n])=>{let r=e.createElement(`article`);r.setAttribute(`aria-label`,t);let i=e.createElement(`h3`);i.textContent=t,r.append(i);for(let t of n){let n=e.createElement(`p`);n.textContent=t,r.append(n)}return r})))};return{element:n,get open(){return o},setOpen(e){o=e,n.hidden=!e,e&&s!==null&&l(s)},update(e){s=e,o&&l(e)}}}var yp=e=>dd.find(t=>t.id===e)?.name??e,bp={authorisation:`left, it is declined as abandoned`,disputes:`left unanswered, it is lost by default`,settlement:`left unrun, the day’s payouts slip a business day`,applications:`left undecided, the applicant withdraws`};function xp(e,t){if(t.station===`authorisation`){let n=e.payments.items.find(e=>e.id===t.itemId);return n===void 0?`Payment ${t.itemId}`:`Payment ${n.id}: ${q(n.signals.amount)} at ${nr(e,n.merchantId).name}`}if(t.station===`disputes`){let n=e.disputes.items.find(e=>e.id===t.itemId);return n===void 0?`Chargeback ${t.itemId}`:`Chargeback ${n.id}: ${q(n.amount)} on ${n.paymentId} for ${nr(e,n.merchantId).name}`}if(t.station===`applications`){let n=tt(e,t.itemId);return n===void 0?`Application ${t.itemId}`:`Application ${n.id}: ${n.name}`}return`Settlement for Day ${t.day}`}function Sp(e,t){let n=e.work.decisions.find(e=>e.id===t.decisionId);return n===void 0?``:n.source.kind===`rule`&&n.rule!==null?` by rule ${n.source.index+1}: “${zr(n.rule,t.station,bd)}”`:n.fallback===null?``:` by the fallback: “${Br(n.fallback.action,t.station,!1)}”`}function Cp(e,t){let n=Za(e).map(n=>{let r=yp(n.station);return{id:n.id,station:n.station,title:xp(e,n),why:`Escalated to you by ${Pu(n.staffId,e,t)} at ${bl(n.day,n.minute)}${Sp(e,n)}`,deadline:`Deadline: ${bl(n.deadlineDay,n.deadlineMinute)}; ${bp[n.station]}.`,openLabel:`Open ${r} for ${n.itemId}`}});return{summary:n.length===0?e.staff.members.length===0?`Nothing escalated. Once you hire, items an “escalate to me” rule hands back wait here.`:`Nothing escalated to you.`:`${n.length===1?`1 item`:`${n.length.toLocaleString(`en-GB`)} items`} your staff handed back to you. Decide each at its station before its deadline.`,rows:n}}function wp(e){let t=Za(e);return t.length===0?`Nothing waiting.`:`${t.length} waiting; first deadline ${bl(t[0].deadlineDay,t[0].deadlineMinute)}.`}function Tp(e,t,n){let r=e.createElement(`section`);r.className=`panel escalations`,r.id=`panel-escalations`,r.setAttribute(`aria-label`,`Escalated to you`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Escalated to you`;let a=e.createElement(`p`);a.className=`status`;let o=e.createElement(`div`);r.append(i,a,o);let s=!1,c=null,l=``,u=r=>{let i=Cp(r,t),s=JSON.stringify(i);s!==l&&(l=s,a.textContent=i.summary,o.replaceChildren(...i.rows.map(t=>{let r=e.createElement(`article`);r.className=`escalation`,r.setAttribute(`aria-label`,t.title);let i=e.createElement(`h3`);i.textContent=t.title;let a=e.createElement(`p`);a.textContent=t.why;let o=e.createElement(`p`);o.textContent=t.deadline;let s=e.createElement(`button`);return s.type=`button`,s.textContent=`Open ${yp(t.station)}`,s.setAttribute(`aria-label`,t.openLabel),s.addEventListener(`click`,()=>n.openStation(t.station)),r.append(i,a,o,s),r})))};return{element:r,get open(){return s},setOpen(e){s=e,r.hidden=!e,e&&c!==null&&u(c)},update(e){c=e,s&&u(e)}}}var Ep=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function Dp(e,t){let n=e.clock.day,r=yl(t.clock.cutoffMinute),i=e.settlement.lastRunDay===n,a=e.settlement.batches.at(-1),o=i&&a!==void 0?`Ran today at ${yl(a.minute)} (${a.id}). Payouts are paid at ${yl(t.clock.openMinute)} on Day ${a.payoutDay}. Payments captured from now go in the next business day’s batch.`:`Not run today. Run it before the ${r} cutoff, or today’s payouts are paid a business day late and the merchants waiting lose satisfaction.`,s=hn(e,t),c=s.map(t=>({merchant:nr(e,t.merchantId).name,fields:[{label:`Captures`,value:`${Ep(t.captures,`payment`)}, ${q(t.gross)}`},{label:`Merchant service charge`,value:q(t.msc)},{label:`Interchange and scheme fees`,value:q(t.interchange)},{label:`Your margin`,value:q(t.margin)},...t.refunds>0?[{label:`Refunds back to cardholders (no fee)`,value:q(t.refunds)}]:[],...t.recoveries>0?[{label:`Chargeback recoveries`,value:q(t.recoveries)}]:[],...t.carried<0?[{label:`Owed from an earlier batch`,value:q(-t.carried)}]:[],{label:`Reserve hold`,value:q(t.reserveHold)},{label:`Net payout`,value:q(t.payout)}]})),l=e=>s.reduce((t,n)=>t+e(n),0),u=s.length===0?`Nothing captured is waiting to settle.`:`In all: ${q(l(e=>e.gross))} captured, ${q(l(e=>e.margin))} margin, ${q(l(e=>e.reserveHold))} to reserves, ${q(l(e=>e.payout))} to pay out.`,d=e.settlement.batches.filter(e=>e.paidDay===null).flatMap(n=>n.merchants.filter(e=>e.payout-e.recovered>0).map(r=>`${bl(n.payoutDay,t.clock.openMinute)}: ${q(r.payout-r.recovered)} to ${nr(e,r.merchantId).name} (${n.id})`)),f=e.settlement.batches.slice(-5).reverse().map(e=>{let t=e.merchants.reduce((e,t)=>e+t.captures,0),n=e.merchants.reduce((e,t)=>e+t.margin,0),r=e.merchants.reduce((e,t)=>e+t.reserveHold,0);if(e.paidDay===null){let i=e.merchants.reduce((e,t)=>e+t.payout,0);return`${e.id}, ${bl(e.day,e.minute)}: ${Ep(t,`capture`)}, margin ${q(n)}, reserve holds ${q(r)}, payouts ${q(i)} to pay on Day ${e.payoutDay}.`}let i=e.merchants.reduce((e,t)=>e+(t.payoutPostingId===null?Math.max(0,t.payout-t.recovered):0),0),a=e.merchants.reduce((e,t)=>e+(t.payoutPostingId===null?0:t.payout),0),o=i>0?`, ${q(i)} withheld`:``;return`${e.id}, ${bl(e.day,e.minute)}: ${Ep(t,`capture`)}, margin ${q(n)}, reserve holds ${q(r)}, payouts ${q(a)} paid on Day ${e.paidDay}${o}.`}),p=e.settlement.missed.slice(-5).reverse().map(n=>{let r=n.merchants.map(t=>`${nr(e,t.merchantId).name} ${q(t.payout)}`).join(`, `);return`Day ${n.day} cutoff missed: ${q(n.total)} of payouts a business day late (${r}). Each lost ${Ep(t.merchants.latePayoutPenalty,`satisfaction point`)}.`});return{status:o,canRun:gn(e)===null,waiting:c,totals:u,due:d,batches:f,missed:p}}function Op(e,t){return e===null||e.payments!==t.payments||e.merchants!==t.merchants||e.settlement!==t.settlement||e.ledger!==t.ledger||e.clock.day!==t.clock.day}function kp(e,t,n){if(t.length===0){let t=e.createElement(`p`);return t.textContent=n,t}let r=e.createElement(`ul`);for(let n of t){let t=e.createElement(`li`);t.textContent=n,r.append(t)}return r}function Ap(e,t){let n=e.createElement(`section`);n.setAttribute(`aria-label`,t);let r=e.createElement(`h3`);r.textContent=t;let i=e.createElement(`div`);return n.append(r,i),{element:n,body:i}}function jp(e,t,n){let r=e.createElement(`section`);r.className=`panel settlement`,r.id=`panel-settlement`,r.setAttribute(`aria-label`,`Settlement`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Settlement`;let a=e.createElement(`p`);a.className=`status`;let o=e.createElement(`button`);o.type=`button`,o.className=`primary`,o.textContent=`Run settlement`;let s=Ap(e,`Waiting to settle`),c=e.createElement(`p`),l=Ap(e,`Payouts due`),u=Ap(e,`Batches run`),d=Ap(e,`Missed cutoffs`);r.append(i,a,o,s.element,c,l.element,u.element,d.element);let f=new Map,p=0;o.addEventListener(`click`,()=>{let e=f.get(p);e===void 0&&(e=n.command(`runSettlement`,{}),f.set(p,e)),n.dispatch(e)});let m=!1,h=null;return{element:r,get open(){return m},setOpen(e){m=e,r.hidden=!e},update(n){if(!Op(h,n))return;h=n,p=n.clock.day;let r=Dp(n,t);a.textContent=r.status,o.disabled=!r.canRun;let i=e.createElement(`div`);r.waiting.length===0&&i.append(kp(e,[],`Nothing waiting.`));for(let t of r.waiting){let n=e.createElement(`article`);n.className=`settle-line`,n.setAttribute(`aria-label`,`Settlement for ${t.merchant}`);let r=e.createElement(`h4`);r.textContent=t.merchant;let a=e.createElement(`dl`);for(let n of t.fields){let t=e.createElement(`dt`);t.textContent=n.label;let r=e.createElement(`dd`);r.textContent=n.value,a.append(t,r)}n.append(r,a),i.append(n)}s.body.replaceChildren(i),c.textContent=r.totals,l.body.replaceChildren(kp(e,r.due,`No payouts due.`)),u.body.replaceChildren(kp(e,r.batches,`No batch run yet.`)),d.body.replaceChildren(kp(e,r.missed,`No cutoff missed.`))}}}function Mp(e){return e===0?`Nothing waiting.`:`${e} waiting.`}function Np(e){let t=cn(e).length,n=`${t} capture${t===1?``:`s`}`;return e.settlement.lastRunDay===e.clock.day?t===0?`Ran today.`:`Ran today; ${n} for the next batch.`:t===0?`Not run today; nothing waiting.`:`Not run today; ${n} waiting.`}function Pp(e){let t=ri(e).length;return t===0?`None open.`:`${t} open.`}function Fp(e){let t=e.staff.members.length;return e.staff.unlocked===null?`Not open yet.`:t===0?`Open: nobody on staff yet.`:`${t===1?`1 person`:`${t} people`} on staff.`}function Ip(e,t){let n=In(e);if(n.length===0)return`Nothing waiting.`;let r=Math.min(...n.map(e=>e.deadlineDay));return`${n.length} to answer; first deadline ${bl(r,t.clock.cutoffMinute)}.`}function Lp(e,t){let n=e.createElement(`button`);return n.type=`button`,n.className=`sheet-close`,n.textContent=`Close`,n.setAttribute(`aria-label`,`Close ${t}`),n}function Rp(e,t,n,r={}){let i=e.createElement(`button`);i.type=`button`,i.setAttribute(`aria-controls`,n.element.id);let a=e=>{n.setOpen(e),i.textContent=e?`Close`:`Open`,i.setAttribute(`aria-label`,`${e?`Close`:`Open`} ${t}`),i.setAttribute(`aria-expanded`,String(e)),r.onSet?.(e)};a(!1),i.addEventListener(`click`,()=>{a(!n.open),n.open&&r.onOpen?.()});let o=Lp(e,t);return o.addEventListener(`click`,()=>{a(!1),r.onSheetClose?.()}),n.element.prepend(o),{button:i,sheetClose:o,name:t,panel:n,set:a}}function zp(e,t,n){let r=e.createElement(`section`);r.className=`desk`,r.setAttribute(`aria-label`,`Desk`);let i=Mu(e,t,{onPause:n.onPause,layout:n.layout}),a=e.createElement(`h2`);a.textContent=`Stations`;let o=e.createElement(`ul`);o.className=`stations`;let s=e.createElement(`div`);s.className=`station-sheet`,s.id=`station-list`;let c=Lp(e,`Stations`);s.append(c,a,o);let l=!1,u=yd(e,s.id,()=>{d(!l),l&&(s.tabIndex=-1,s.focus({preventScroll:!0}))}),d=e=>{l=e,r.classList.toggle(`list-open`,e),u.setOpen(e)};c.addEventListener(`click`,()=>{d(!1),u.element.focus({preventScroll:!0})});let f=e=>t=>{if(!t||!l)return;d(!1);let n=e()?.panel.element;n!==void 0&&(n.tabIndex=-1,n.focus({preventScroll:!0}))},p=()=>u.element.focus({preventScroll:!0}),m=(e,t)=>({onOpen:t,onSet:f(()=>k.get(e)),onSheetClose:p}),h=cp(e,t,n),g=jp(e,t,n),_=Ku(e,t,n),v=Vf(e,t,n),y=Qf(e,t,n),b=ud(e,t),x=kf(e,t,{...n,onOpenChange:e=>n.onHiringScreen?.(e)}),S={authorisation:h,disputes:_,settlement:g,applications:y,ledger:b},C={authorisation:e.createElement(`span`),disputes:e.createElement(`span`),settlement:e.createElement(`span`),applications:e.createElement(`span`)},w=C,T=Jd(e,t,{...n,onOpenChange:e=>n.onRulesBuilder?.(e)}),E=()=>{},D=Tp(e,t,{openStation:e=>E(e)}),O=vp(e,t),k=new Map,A=e=>{for(let t of k.values())t!==e&&t.panel.open&&t.set(!1)},j=vf(e,t,{onFollow:e=>{let t=k.get(`ledger`);b.showPayment(e),A(t),t.panel.open||t.set(!0),b.element.tabIndex=-1,b.element.focus({preventScroll:!0})}}),ee=e=>{let t=k.get(e);A(t),t.panel.open||t.set(!0),t.panel.element.tabIndex=-1,t.panel.element.focus({preventScroll:!0})},M=cf(e,t,{...n,openRules:e=>{T.selectStaff(e),ee(`rules`)},openHiring:()=>ee(`hiring`),onFollow:e=>{b.showPayment(e),ee(`ledger`)}}),N=!0,te=e.createElement(`span`);te.textContent=`Off in this build: merchants arrive pre-approved.`,te.hidden=!0;for(let t of dd){let r=e.createElement(`li`),i=e.createElement(`strong`);i.textContent=t.name,r.append(i,e.createTextNode(` · ${t.job} `));let a=S[t.id];if(a!==void 0){let i=Rp(e,t.name,a,m(t.id,()=>n.onStationOpen?.(t.id)));k.set(t.id,i);let o=w[t.id];o!==void 0&&r.append(o,e.createTextNode(` `)),r.append(i.button),t.id===`applications`&&r.append(te)}else r.append(e.createTextNode(`No work yet.`));o.append(r)}let P=e.createElement(`li`),F=e.createElement(`strong`);F.textContent=`Merchants`;let ne=Rp(e,`Merchants`,v,m(`merchants`));k.set(`merchants`,ne),P.append(F,e.createTextNode(` · Satisfaction, reserves held and reserve settings. `),ne.button),o.append(P);let re=e.createElement(`li`),ie=e.createElement(`strong`);ie.textContent=`Event feed`;let ae=Rp(e,`Event feed`,j,m(`feed`));k.set(`feed`,ae),re.append(ie,e.createTextNode(` · Money that moved without your say, and why. `),ae.button),o.append(re);let oe=e.createElement(`li`),se=e.createElement(`strong`);se.textContent=`Hiring`;let ce=e.createElement(`span`),le=Rp(e,`Hiring`,x,m(`hiring`));k.set(`hiring`,le),oe.append(se,e.createTextNode(` · Staff to work a station’s queue. `),ce,e.createTextNode(` `),le.button),o.append(oe);let ue=e.createElement(`li`),de=e.createElement(`strong`);de.textContent=`Staff rules`;let fe=Rp(e,`Staff rules`,T,m(`rules`));k.set(`rules`,fe),ue.append(de,e.createTextNode(` · How each hire works their queue, as plain sentences. `),fe.button),o.append(ue);let pe=e.createElement(`li`),me=e.createElement(`strong`);me.textContent=`Escalated to you`;let he=e.createElement(`span`),ge=Rp(e,`Escalated to you`,D,m(`escalations`));k.set(`escalations`,ge),pe.append(me,e.createTextNode(` · What your staff handed back, with its deadline. `),he,e.createTextNode(` `),ge.button),o.append(pe);let _e=e.createElement(`li`),ve=e.createElement(`strong`);ve.textContent=`Incidents`;let ye=e.createElement(`span`),be=Rp(e,`Incidents`,M,m(`incidents`));k.set(`incidents`,be),_e.append(ve,e.createTextNode(` · Staff decisions that cost money, traced, with your responses. `),ye,e.createTextNode(` `),be.button),o.append(_e);let xe=e.createElement(`li`);xe.hidden=!0;let Se=e.createElement(`strong`);Se.textContent=`Staff board`;let I=Rp(e,`Staff board`,O,m(`board`));k.set(`board`,I),xe.append(Se,e.createTextNode(` · Each staffed station’s backlog, work today, decisions by rule, losses and incidents. `),I.button),o.append(xe),r.append(i.element,s,h.element,_.element,g.element,y.element,v.element,b.element,j.element,x.element,T.element,D.element,M.element,O.element);let Ce=(e,t)=>{e.textContent!==t&&(e.textContent=t)},we=e=>{let t=k.get(e);if(t===void 0||e===`applications`&&!N)return!1;for(let e of k.values())e!==t&&e.panel.open&&e.set(!1);return t.panel.open||(t.set(!0),t.panel.element.tabIndex=-1,t.panel.element.focus({preventScroll:!0})),!0};E=e=>{we(e)&&n.onStationOpen?.(e)};let Te=e=>e.getClientRects().length>0;return n.layout?.onChange(()=>{let t=e.activeElement;if(!(t===null||Te(t))){for(let e of k.values())t===e.button&&Te(e.sheetClose)&&e.sheetClose.focus({preventScroll:!0}),t===e.sheetClose&&Te(e.button)&&e.button.focus({preventScroll:!0});s.contains(t)&&!l&&(d(!0),Te(t)||d(!1))}}),{element:r,stationsControl:u.element,update(e){if(i.update(e),u.setTotal(pd(fd(e))),Ce(C.authorisation,Mp(tr(e).length)),Ce(C.disputes,Ip(e,t)),Ce(C.settlement,Np(e)),Ce(C.applications,Jf(e,t)),N=$e(e).enabled,te.hidden!==N){te.hidden=N,C.applications.hidden=!N;let e=k.get(`applications`);e!==void 0&&(e.button.hidden=!N,!N&&e.panel.open&&e.set(!1))}h.update(e),y.update(e),_.update(e),g.update(e),v.update(e),b.update(e),j.update(e),Ce(ce,Fp(e)),x.update(e),T.update(e),Ce(he,wp(e)),D.update(e),Ce(ye,Pp(e)),M.update(e);let n=e.staff.members.length>0;xe.hidden===n&&(xe.hidden=!n),!n&&O.open&&I.set(!1),O.update(e)},openStation:we,openIncidents(){ee(`incidents`)},openFeed(){ee(`feed`)},openBoard(){return!xe.hidden&&(ee(`board`),!0)},openHiring(){A(le),x.open||le.set(!0),x.element.tabIndex=-1,x.element.focus({preventScroll:!0})},collapseStatus(){i.collapse()},hasPanel(e){return k.has(e)&&(e!==`applications`||N)},closePanels(){for(let e of k.values())e.panel.open&&e.set(!1)},openPanel(){for(let e of k.values())if(e.panel.open)return e.name;return null}}}function Bp(e){return e.what===`collateral`?`a collateral top-up to the sponsor bank`:e.what===`fine`?`the sponsor bank’s fine`:e.what===`payroll`?`the staff’s salaries on payday`:`“${e.memo}”`}function Vp(e,t){let n=e.bank.reviews.find(e=>e.period===t);if(n===void 0)throw RangeError(`no review of period ${t}`);return n}function Hp(e,t){if(t.cause===`terminated`){let n=Vp(e,t.period);return n.deferredFrom===null?`The sponsor bank terminated your account after ${n.excessiveInARow} excessive monitoring periods in a row.`:`The sponsor bank terminated your account: its termination after period ${n.deferredFrom} was deferred until after your first hire, and period ${n.period} did not pass.`}let n=t.debit;return`Cash could not cover ${Bp(n)}: ${q(n.amount)} needed, ${q(n.cashBefore)} in cash.`}function Up(e,t){let n=bl(t.day,t.minute);return t.kind===`review`?`${n} — ${Su(Vp(e,t.period))}`:t.kind===`uncovered`?`${n} — Not covered: ${Bp(t.debit)}, ${q(t.debit.amount)} against ${q(t.debit.cashBefore)} in cash.`:`${n} — ${t.memo}: ${q(t.cashChange)}, leaving ${q(t.cashAfter)} in cash.`}function Wp(e){let t=e.bank.runEnd;return t===null?null:{heading:`The run has ended: ${bl(t.day,t.minute)}`,cause:Hp(e,t),chain:t.chain.map(t=>Up(e,t))}}function Gp(e,t){let n=e.createElement(`section`);n.className=`gameover`,n.setAttribute(`role`,`alertdialog`),n.setAttribute(`aria-labelledby`,`gameover-heading`),n.hidden=!0;let r=e.createElement(`h2`);r.id=`gameover-heading`,r.tabIndex=-1;let i=e.createElement(`p`),a=e.createElement(`h3`);a.textContent=`How it came to this`;let o=e.createElement(`ol`);o.className=`chain`;let s=e.createElement(`button`);s.type=`button`,s.addEventListener(`click`,()=>t.onRewind());let c=e.createElement(`button`);c.type=`button`,c.textContent=`New game`,c.addEventListener(`click`,()=>t.onNewGame());let l=e.createElement(`p`);l.className=`actions`,l.append(s,c),n.append(r,i,a,o,l);let u=null,d=null;return{element:n,update(t,a){let c=t.bank.runEnd;if(c===u&&a===d)return;u=c,d=a;let l=Wp(t);l===null?n.hidden=!0:(r.textContent=l.heading,i.textContent=l.cause,o.replaceChildren(...l.chain.map(t=>{let n=e.createElement(`li`);return n.textContent=t,n})),s.hidden=a===null,s.textContent=a===null?``:`Rewind to the start of day ${a}`,n.hidden=!1,r.focus())}}}function Kp(e){return e.touch===!0?e.panel===null?e.inView===null?`Drag to look around and walk with the stick, or tap a station to go to it.`:e.hasWork?`${e.inView}: tap it to open it.`:`${e.inView}: no work here yet.`:`${e.panel} is open. Close it, or tap the view, to walk again.`:e.panel===null?e.inView===null?e.locked?`Walk with WASD or the arrow keys and look with the mouse. Esc pauses.`:`Click the view to look around. Walk with WASD or the arrow keys, or press 1 to 5 to go to a station.`:e.hasWork?`${e.inView}: press E or click to open it.`:`${e.inView}: no work here yet.`:`${e.panel} is open: keys are its shortcuts. Close it, or click the view, to walk again.`}function qp(e){return e.querySelector(`.walk-prompt`)}function Jp(e){let t=e.createElement(`div`);t.className=`overlay3d`;let n=e.createElement(`div`);n.className=`crosshair`,n.setAttribute(`aria-hidden`,`true`);let r=e.createElement(`p`);r.className=`prompt walk-prompt`,r.setAttribute(`role`,`status`),r.setAttribute(`aria-label`,`Garage`),t.append(n,r);let i=``;return{element:t,update(e){let n=Kp(e);n!==i&&(i=n,r.textContent=n,t.classList.toggle(`locked`,e.locked))}}}var Yp=`Save code`,Xp=`Copy your save code`,Zp=`Paste this code into the game in another browser or on another device to carry on this game there. It holds the game only: nothing about you beyond the company name you typed.`,Qp=`Your save code`,$p=`Making your save code…`,em=`The save code could not be made in this browser.`,tm=`Copy save code`,nm=`Copied.`,rm=`Select the code in the box and copy it.`,im=`Load a save code`,am=`Paste a save code from this game to carry on that game here. It replaces the game you are playing.`,om=`Paste a save code from this game to carry on that game here.`,sm=`Paste a save code`,cm=`Load save code`,lm=`Checking the save code…`,um=`Your current game has not been changed.`,dm=`Have a save code? Load it`;function fm(e,t){let n=al[e.reason];return t?`${n} ${um}`:n}function pm(e,t,n){let r=e.createElement(t);return n!==void 0&&(r.textContent=n),r}function mm(e,t,n){let r=pm(e,`label`,n);r.htmlFor=t;let i=pm(e,`textarea`);return i.id=t,i.spellcheck=!1,i.autocomplete=`off`,i.setAttribute(`autocapitalize`,`off`),i.setAttribute(`autocorrect`,`off`),i.rows=3,{label:r,box:i}}function hm(e,t){let n=pm(e,`button`,t);return n.type=`button`,n}function gm(e,t,n){let r=pm(e,`section`);r.className=`save-code-export`;let i=`${t.idPrefix}-export-heading`;r.setAttribute(`aria-labelledby`,i);let a=pm(e,`h3`,Xp);a.id=i;let{label:o,box:s}=mm(e,`${t.idPrefix}-export-code`,Qp);s.readOnly=!0;let c=pm(e,`p`,$p);c.setAttribute(`role`,`status`);let l=hm(e,tm);l.disabled=!0;let u=null;n().then(e=>{u=e,s.value=e,l.disabled=!1,c.textContent=``},()=>{c.textContent=em}),l.addEventListener(`click`,()=>{if(u===null)return;let e=()=>{s.focus(),s.select(),c.textContent=rm};if(typeof t.device.clipboard?.writeText!=`function`)return e();t.device.clipboard.writeText(u).then(()=>{c.textContent=nm},e)});let d=pm(e,`div`);return d.className=`actions`,d.append(l),r.append(a,pm(e,`p`,Zp),o,s,d,c),r}function _m(e,t){let n=pm(e,`section`);n.className=`save-code-import`;let r=`${t.idPrefix}-import-heading`;n.setAttribute(`aria-labelledby`,r);let i=pm(e,`h3`,im);i.id=r;let{label:a,box:o}=mm(e,`${t.idPrefix}-import-code`,sm),s=pm(e,`p`);s.id=`${t.idPrefix}-import-problem`,s.className=`problem`,s.setAttribute(`role`,`alert`);let c=hm(e,cm),l=e=>{c.disabled=!1,s.textContent=e,o.setAttribute(`aria-invalid`,`true`),o.setAttribute(`aria-describedby`,s.id)};c.addEventListener(`click`,()=>{c.disabled=!0,s.textContent=lm,o.removeAttribute(`aria-invalid`),t.importCode(o.value).then(e=>{if(!e.ok)return l(fm(e,t.inPlay));s.textContent=``,t.onLoad(e.state)},()=>l(fm({ok:!1,reason:`damaged`},t.inPlay)))});let u=pm(e,`div`);return u.className=`actions`,u.append(c),n.append(i,pm(e,`p`,t.inPlay?am:om),a,o,u,s),n}function vm(e,t){let n=pm(e,`div`);return n.className=`save-code`,t.exportCode!==void 0&&n.append(gm(e,t,t.exportCode)),n.append(_m(e,t)),n}function ym(e,t){let n=pm(e,`details`);return n.className=`save-code-title`,n.append(pm(e,`summary`,dm),vm(e,{...t,inPlay:!1})),n}var bm={auto:`Automatic`,low:`Low`,medium:`Medium`,high:`High`},xm=1;function Sm(e,t){let n=t.settings,r=t.onChange,i=e.createElement(`form`);i.className=`settings`,i.setAttribute(`aria-label`,`Settings`),i.addEventListener(`submit`,e=>e.preventDefault());let a=e=>`setting-${e}-${xm++}`,o=t=>{let n=e.createElement(`p`);return n.className=`hint`,n.textContent=t,n.id=a(`hint`),n},s=(t,i,a,s)=>{let c=e.createElement(`div`);c.className=`field`;let l=e.createElement(`label`);l.className=`check`;let u=e.createElement(`input`);u.type=`checkbox`,u.name=t,u.checked=s||n[t],u.disabled=s;let d=o(a);return u.setAttribute(`aria-describedby`,d.id),u.addEventListener(`change`,()=>r(t,u.checked)),l.append(u,e.createTextNode(` ${i}`)),c.append(l,d),c},c=e.createElement(`div`);c.className=`field`;let l=e.createElement(`input`);l.type=`range`,l.id=a(`fov`),l.name=`fov`,l.min=`50`,l.max=`100`,l.step=`1`,l.value=String(n.fov);let u=e.createElement(`label`);u.htmlFor=l.id,u.textContent=`Field of view `;let d=e.createElement(`output`);d.htmlFor.add(l.id),d.textContent=`${n.fov}°`,u.append(d),l.addEventListener(`input`,()=>{let e=Number(l.value);d.textContent=`${e}°`,r(`fov`,e)}),c.append(u,l);let f=e.createElement(`div`);f.className=`field`;let p=e.createElement(`select`);p.id=a(`quality`),p.name=`quality`;for(let t of Do){let r=e.createElement(`option`);r.value=t,r.textContent=bm[t],r.selected=t===n.quality,p.append(r)}let m=e.createElement(`label`);m.htmlFor=p.id,m.textContent=`Render quality`;let h=t.renderQuality??null,g=o(`Automatic lowers detail to keep the 3D view smooth.${h===null?``:` Now drawing at ${h}.`}`);return p.setAttribute(`aria-describedby`,g.id),p.addEventListener(`change`,()=>r(`quality`,p.value)),f.append(m,p,g),i.append(s(`desk2d`,`2D desk mode`,`Work at a flat desk instead of walking the 3D garage.`,!1),s(`reducedMotion`,`Reduced motion`,t.devicePrefersReducedMotion?`On, because your device asks for less motion.`:`Cuts instead of camera glides, with no head bob or camera shake.`,t.devicePrefersReducedMotion),c,f,o(t.remembered?`Settings are kept on this device.`:`This browser is not keeping data, so settings last until you close the page.`)),{element:i}}var Cm=`Fintech founder`,wm=`Start a payments company in a garage, then hire staff who run your rules.`,Tm=`Simplified: not any real processor's, card network's or bank's rules`,Em=`A personal project by its maker. No employer or vendor is behind it.`,Dm=`Preview build. Not launched yet.`,Om=`Model notes: what the game simplifies`;function km(e){return e?`notes/`:`../notes/`}function Am(e,t,n=Om){let r=e.createElement(`a`);return r.href=t,r.target=`_blank`,r.rel=`noopener`,r.textContent=n,r}function jm(e,t,n,r){let i=e.createElement(t);return i.textContent=n,r!==void 0&&(i.className=r),i}function Mm(e,t){let n=e.createElement(`p`);return n.className=`notes-link`,n.append(Am(e,t)),n}function Nm(e,t){let n=e.createElement(`section`);n.className=`title`,n.setAttribute(`aria-labelledby`,`title-heading`);let r=jm(e,`h1`,Cm);r.id=`title-heading`;let i=e.createElement(`form`);i.className=`title-form`,i.noValidate=!0;let a=jm(e,`label`,`Company name (optional)`);a.htmlFor=`company-name`;let o=e.createElement(`input`);o.id=`company-name`,o.type=`text`,o.name=`company`,o.maxLength=40,o.autocomplete=`off`,o.spellcheck=!1,o.placeholder=`Your company`;let s=jm(e,`p`,`Kept only on this device.`,`hint`),c=e.createElement(`div`);c.className=`actions`;let l=!1,u=e=>()=>{l||(l=!0,e())},d=jm(e,`p`,``,`problem`);d.id=`company-name-problem`,d.setAttribute(`role`,`alert`);let f=()=>{if(l)return;l=!0;let e=t.onStart(o.value.trim());e!==null&&(l=!1,d.textContent=e,o.setAttribute(`aria-invalid`,`true`),o.setAttribute(`aria-describedby`,d.id),o.focus())};if(t.canContinue){let n=jm(e,`button`,`Continue`,`primary`);n.type=`button`,n.addEventListener(`click`,u(t.onContinue));let r=jm(e,`button`,`New game`);r.type=`submit`,c.append(n,r)}else{let t=jm(e,`button`,`Start`,`primary`);t.type=`submit`,c.append(t)}return i.addEventListener(`submit`,e=>{e.preventDefault(),f()}),i.append(a,o,s,d,c),n.append(r,jm(e,`p`,wm,`pitch`),jm(e,`p`,Tm,`label`),jm(e,`p`,Em,`credit`),...t.preview?[jm(e,`p`,Dm)]:[],Mm(e,t.notesHref),i),{element:n}}var Pm=`https://anoopvijayan-dev.github.io/float/`,Fm=`https://www.linkedin.com/in/anoop-vijayan-580362128`,Im=`Build record: every decision and test behind the game`,Lm=`The maker on LinkedIn`,Rm=`Share my result`;function zm(e){return e?`record/`:`../record/`}var Bm=Object.freeze({pass:`passed`,warning:`a warning`,fine:`a fine`,termination:`terminated`,terminationDeferred:`termination deferred`});function Vm(e){let t=[`${e.companyName===``?`My payments company`:e.companyName} reached day ${e.clock.day} in ${Cm} with ${q(F(e.ledger,`cash`))} in cash and ${e.staff.members.length} staff.`],n=e.story.firstReview?.review;if(n!==void 0){let e=n.ratioBps===null?`no payments settled`:`chargeback ratio ${xl(n.ratioBps)}`;t.push(`First sponsor bank review: ${Bm[n.outcome]}, ${e}.`)}return t.push(`Run your own: ${Pm}`),t.join(` `)}var Hm=Object.freeze({shared:`Shared.`,copied:`Copied your result. Paste it anywhere.`,cancelled:``,unavailable:`Copy your result from the box below.`}),Um=e=>typeof e==`object`&&!!e&&e.name===`AbortError`;async function Wm(e,t){if(typeof e.share==`function`)try{return await e.share({text:t}),`shared`}catch(e){if(Um(e))return`cancelled`}if(typeof e.clipboard?.writeText==`function`)try{return await e.clipboard.writeText(t),`copied`}catch{}return`unavailable`}function Gm(e){if(e===void 0)return{};let t=typeof e.share==`function`?t=>e.share(t):void 0,n=e.clipboard!==void 0&&typeof e.clipboard.writeText==`function`?{writeText:t=>e.clipboard.writeText(t)}:void 0;return{...t===void 0?{}:{share:t},...n===void 0?{}:{clipboard:n}}}function Km(e,t,n,r){let i=e.createElement(`a`);return i.href=t,i.target=`_blank`,i.rel=r,i.textContent=n,i}function qm(e,t){let n=e.createElement(`ul`);n.className=`links`;for(let r of[Am(e,t.notesHref),Km(e,t.recordHref,Im,`noopener`),Km(e,Fm,Lm,`noopener noreferrer`)]){let t=e.createElement(`li`);t.append(r),n.append(t)}return n}var Jm=0;function Ym(e,t){let n=e.createElement(`div`);n.className=`share`;let r=e.createElement(`button`);r.type=`button`,r.textContent=Rm;let i=e.createElement(`p`);i.setAttribute(`role`,`status`);let a=e.createElement(`label`),o=e.createElement(`textarea`);o.id=`share-text-${++Jm}`,o.readOnly=!0,o.hidden=!0,a.htmlFor=o.id,a.textContent=`Your result`,a.hidden=!0,n.append(r,i,a,o);let s=async()=>{let e=t.text(),n=await Wm(t.device,e);i.textContent=Hm[n];let r=n===`unavailable`;o.value=r?e:``,o.hidden=!r,a.hidden=!r,r&&(o.focus(),o.select())};return r.addEventListener(`click`,()=>void s()),{element:n,share:s}}function Xm(e,t,n,r){let i=e.createElement(`button`);return i.type=`button`,i.textContent=t,r!==void 0&&(i.className=r),i.addEventListener(`click`,n),i}function Zm(e,t){let n=e.createElement(`dialog`);n.className=`menu`,n.setAttribute(`aria-labelledby`,`menu-heading`);let r=e.createElement(`h2`);r.id=`menu-heading`;let i=e.createElement(`div`);n.append(r,i);let a=()=>{r.textContent=`Paused`;let n=e.createElement(`div`);n.className=`actions`;let a=Xm(e,`Resume`,f,`primary`);n.append(a,Xm(e,`Settings`,o)),t.saveCode!==void 0&&n.append(Xm(e,Yp,s));let c=Ym(e,{text:t.shareText,device:t.device}),l=t.companyName?.()??``,u=e.createElement(`p`);u.className=`company`,u.textContent=l,u.hidden=l===``,i.replaceChildren(u,n,qm(e,t),c.element),a.focus()},o=()=>{r.textContent=`Settings`;let n=Xm(e,`Back`,a);i.replaceChildren(Sm(e,t.settings()).element,n),r.tabIndex=-1,r.focus()},s=()=>{if(t.saveCode===void 0)return;r.textContent=Yp;let n=Xm(e,`Back`,a);i.replaceChildren(t.saveCode(),n),r.tabIndex=-1,r.focus()},c=typeof n.showModal==`function`&&typeof n.close==`function`;c||(n.setAttribute(`role`,`dialog`),n.setAttribute(`aria-modal`,`true`));let l=()=>n.hasAttribute(`open`),u=!1,d=()=>{u&&(u=!1,t.onClose())};n.addEventListener(`close`,()=>{l()||d()});function f(){l()&&(c?n.close():(n.removeAttribute(`open`),d()))}return{element:n,get open(){return l()},show(){l()||(c?n.showModal():n.setAttribute(`open`,``),u=!0,t.onOpen(),a())},showSaveCode(){this.show(),s()},close:f}}var Qm=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`,$m=(e,t)=>e===t?`day ${e}`:`days ${e}–${t}`;function eh(e){return[...g.map(t=>({label:`Chargebacks: ${Cn[t].split(`:`)[0].toLowerCase()}`,amount:e.chargebackLosses[t]})),{label:`Sponsor bank fines`,amount:e.fines}].map((e,t)=>({...e,i:t})).filter(e=>e.amount!==0).sort((e,t)=>t.amount-e.amount||e.i-t.i).map(e=>`${e.label}: ${q(e.amount)}`)}function th(e,t,n){let r=t.costliest;if(r===null)return`No staff mistake had cost money by the review.`;let i=e.incidents.items.find(e=>e.id===r.incidentId);if(i===void 0)throw RangeError(`no incident ${r.incidentId}`);let a=Pu(i.staffId,e,n),o=[r.lost>0?`${q(r.lost)} lost`:null,r.forgone>0?`${q(r.forgone)} of margin forgone`:null].filter(e=>e!==null).join(` and `),s=$d(i),c=s===null?`No rule was behind it: nobody worked the item before its deadline.`:`The rule behind it: ${Zd(s)}`;return`${a}, ${i.id}, a “${ya[i.mistake]}” mistake: ${o}. ${c}`}function nh(e,t){let n=e.story.firstReview??null;if(n===null||!n.open||e.bank.runEnd!==null)return null;let r=n.review,i=eh(n),a=n.collateralRequired===null?`none required yet, as nothing has settled`:`${q(n.collateralRequired)} required at the last settlement`;return{heading:`Your first review: period ${r.period}, ${$m(r.fromDay,r.toDay)}`,intro:`The sponsor bank has reviewed its first period since a staff mistake cost money. This is your run at ${bl(r.day,r.minute)}. You can keep playing in the same run.`,rows:[{term:`Volume`,text:`${Qm(n.settledPayments,`payment`)} settled, worth ${q(n.settledVolume)}`},{term:`Margin`,text:`${q(n.margin)}: the merchant service charge less interchange and scheme fees`},{term:`Losses by cause`,text:n.totalLosses===0?`Nothing lost`:`${q(n.totalLosses)} in all, net of what merchants’ funds recovered and fights won back`},{term:`Chargeback ratio`,text:Su(r)},{term:`Reserves held`,text:`${q(n.reservesHeld)} of merchants’ money`},{term:`Collateral held`,text:`${q(n.collateralHeld)} of your money with the sponsor bank; ${a}`},{term:`Costliest staff mistake`,text:th(e,n,t)}],losses:i}}function rh(e,t,n){let r=e.createElement(`section`);r.className=`report`,r.setAttribute(`role`,`dialog`),r.setAttribute(`aria-labelledby`,`report-heading`),r.hidden=!0;let i=e.createElement(`h2`);i.id=`report-heading`,i.tabIndex=-1;let a=e.createElement(`p`),o=e.createElement(`dl`),s=e.createElement(`button`);s.type=`button`,s.className=`primary`,s.textContent=`Keep playing`,s.addEventListener(`click`,()=>n.dispatch(n.command(`keepPlaying`,{})));let c=e.createElement(`p`);c.className=`actions`,c.append(s);let l=null,u=Ym(e,{text:()=>l===null?``:Vm(l),device:n.device});r.append(i,a,o,c,qm(e,n),u.element);let d=null;return{element:r,update(n){l=n;let s=nh(n,t);s===null?(d=null,r.hidden=!0):n.story.firstReview!==d&&(d=n.story.firstReview??null,i.textContent=s.heading,a.textContent=s.intro,o.replaceChildren(...s.rows.flatMap(t=>{let n=e.createElement(`dt`);n.textContent=t.term;let r=e.createElement(`dd`);if(r.textContent=t.text,t.term===`Losses by cause`&&s.losses.length>0){let t=e.createElement(`ul`);t.append(...s.losses.map(t=>{let n=e.createElement(`li`);return n.textContent=t,n})),r.append(t)}return[n,r]})),r.hidden=!1,i.focus())}}}var ih=`Your progress is not being saved`,ah=`This browser is not letting the game save: its storage is turned off or full. You can keep playing, but progress will not survive closing this page. Copy a save code to keep it.`,oh=`This game is saving in another tab`,sh=`The same saved game is open in another tab, which was used more recently, so only that tab saves. This tab has stopped saving: progress here will not survive closing this page unless you copy a save code or save this tab instead.`,ch=`Get a save code`,lh=`Save this tab instead`,uh=`Got it`;function dh(e,t,n){let r=e.createElement(`button`);return r.type=`button`,r.textContent=t,r.addEventListener(`click`,n),r}function fh(e,t){let n=e.createElement(`aside`);n.className=`save-warning`,n.hidden=!0,n.setAttribute(`role`,`status`),n.setAttribute(`aria-labelledby`,`save-warning-heading`);let r=e.createElement(`h2`);r.id=`save-warning-heading`;let i=e.createElement(`p`),a=dh(e,lh,()=>t.saveHere()),o=e.createElement(`div`);o.className=`actions`,o.append(dh(e,ch,()=>t.openSaveCode()),a,dh(e,uh,()=>{n.hidden=!0})),n.append(r,i,o);let s=`idle`;return{element:n,update(e){if(e!==`unavailable`&&e!==`other-tab`){n.hidden=!0,s=e;return}if(e===s)return;s=e;let t=e===`other-tab`;r.textContent=t?oh:ih,i.textContent=t?sh:ah,a.hidden=!t,n.hidden=!1}}}var ph=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function mh(e){return e%6e4==0?ph(e/6e4,`real minute`):e%1e3==0?ph(e/1e3,`real second`):ph(e,`real millisecond`)}function hh(e){let t=e.clock;return`Game time is compressed. A business day runs from ${yl(t.openMinute)} to the ${yl(t.cutoffMinute)} settlement cutoff in ${mh(t.realMsPerBusinessDay)}. Chargeback windows, evidence deadlines, reserve hold periods and the monitoring period are all compressed by one factor: one game day stands for ${ph(t.compressionDaysPerGameDay,`real day`)}.`}var gh=`About time in this game`;function _h(e,t,n){let r=e.createElement(`aside`);r.className=`notice`,r.hidden=!0,r.setAttribute(`role`,`status`),r.setAttribute(`aria-labelledby`,`time-notice-heading`);let i=e.createElement(`h2`);i.id=`time-notice-heading`,i.textContent=gh;let a=e.createElement(`p`);a.textContent=hh(t);let o=Am(e,n.notesHref,`Model notes`),s=e.createElement(`button`);s.type=`button`,s.textContent=`Got it`,s.addEventListener(`click`,()=>{r.hidden=!0});let c=e.createElement(`div`);c.className=`actions`,c.append(s,o),r.append(i,a,c);let l=!1;return{element:r,get shown(){return l},deadlineShown(){return!l&&(l=!0,r.hidden=!1,!0)}}}var vh=Object.freeze([`prompt`,`incident`,`bank`,`other`]);function yh(e){return[...e].sort((e,t)=>vh.indexOf(e.kind)-vh.indexOf(t.kind)||t.seq-e.seq)}function bh(e){return e<1?``:`${e.toLocaleString(`en-GB`)} more waiting`}var xh=`Notices`,Sh=`Open notice: `,Ch=`Close notice`,wh=e=>(e.querySelector(`h2`)?.textContent??``).trim();function Th(e){let t=e.createElement(`div`);t.className=`notice-slot`;let n=e.createElement(`div`);n.className=`notice-summary`,n.setAttribute(`role`,`status`),n.setAttribute(`aria-label`,xh);let r=e.createElement(`button`);r.type=`button`,r.className=`notice-open`;let i=e.createElement(`span`);i.className=`notice-title`,r.append(i);let a=e.createElement(`span`);a.className=`notice-more`,n.append(r,a);let o=e.createElement(`div`);o.className=`notice-items`;let s=e.createElement(`button`);s.type=`button`,s.className=`notice-close`,s.textContent=`Close`,s.setAttribute(`aria-label`,Ch),t.append(n,o,s);let c=[],l=1,u=null,d=null,f=null,p=()=>{for(let e of c){let t=!e.element.hidden;t&&!e.shown&&(e.seq=l++),e.shown=t}let o=null;d!==null&&!d.shown&&(o=d.element,d=null);let s=yh(c.filter(e=>e.shown));u=s[0]??null,t.dataset.waiting=String(s.length),t.classList.toggle(`has-open`,d!==null);for(let e of c)e===d?e.element.dataset.open=``:delete e.element.dataset.open;let f=u===null?``:wh(u.element);i.textContent!==f&&(i.textContent=f),r.setAttribute(`aria-label`,`${Sh}${f}`);let p=bh(s.length-1);if(a.textContent!==p&&(a.textContent=p),n.hidden=u===null,o!==null&&u!==null){let t=e.activeElement;(t===null||t===e.body||o.contains(t))&&r.focus({preventScroll:!0})}},m=new MutationObserver(p);return r.addEventListener(`click`,()=>{u!==null&&(d=u,p(),d.element.tabIndex=-1,d.element.focus({preventScroll:!0}))}),s.addEventListener(`click`,()=>{d=null,p(),r.focus({preventScroll:!0})}),p(),{element:t,add(e,t){c.push({element:e,kind:t,seq:0,shown:!1}),o.append(e),m.observe(e,{attributes:!0,attributeFilter:[`hidden`],subtree:!0,childList:!0,characterData:!0}),p()},setIdle(e){f!==null&&f!==e&&f.remove(),f=e,e!==null&&e.parentElement!==t&&t.append(e)}}}var Eh=`Open event feed`;function Dh(e){return e<1?``:e===1?`1 more new entry is in the event feed.`:`${e.toLocaleString(`en-GB`)} more new entries are in the event feed.`}var Oh=new Set([`collateralToppedUp`,`fined`,`staffMistake`]);function kh(e){return e.kind===void 0||!Oh.has(e.kind)?!1:e.kind!==`staffMistake`||e.key.endsWith(`:1`)}function Ah(e,t){let n=e.filter(e=>!t.has(e.key)&&!kh(e)),r=n[0];if(r===void 0)return null;let i=Dh(n.length-1);return{heading:r.title,text:i===``?r.text:`${r.text} ${i}`}}function jh(e,t,n){let r=e.createElement(`aside`);r.className=`feed-notice`,r.hidden=!0,r.setAttribute(`aria-labelledby`,`feed-notice-heading`);let i=e.createElement(`div`);i.setAttribute(`role`,`status`);let a=e.createElement(`h2`);a.id=`feed-notice-heading`;let o=e.createElement(`p`);i.append(a,o);let s=e.createElement(`button`);s.type=`button`,s.textContent=Eh;let c=e.createElement(`button`);c.type=`button`,c.textContent=`Got it`;let l=e.createElement(`div`);l.className=`actions`,l.append(s,c),r.append(i,l);let u=null,d=[],f=null,p=e=>{_f(f,e)&&(f=e,d=gf(e,t))},m=()=>{u=new Set(d.map(e=>e.key)),r.hidden=!0};return s.addEventListener(`click`,()=>{m(),n.openFeed()}),c.addEventListener(`click`,m),{element:r,update(e){if(u===null)return;if(e.bank.runEnd!==null){r.hidden=!0;return}p(e);let t=Ah(d,u);t===null?r.hidden=!0:(a.textContent!==t.heading&&(a.textContent=t.heading),o.textContent!==t.text&&(o.textContent=t.text),r.hidden=!1)},reset(e){p(e),m()}}}var Mh=`Playing at the 2D desk`;function Nh(e){let t=e.createElement(`aside`);t.className=`switch-notice`,t.hidden=!0,t.setAttribute(`role`,`status`),t.setAttribute(`aria-labelledby`,`switch-notice-heading`);let n=e.createElement(`h2`);n.id=`switch-notice-heading`,n.textContent=Mh;let r=e.createElement(`p`),i=e.createElement(`button`);i.type=`button`,i.textContent=`Got it`,i.addEventListener(`click`,()=>{t.hidden=!0});let a=e.createElement(`div`);a.className=`actions`,a.append(i),t.append(n,r,a);let o=null;return{element:t,update(e){e!==o&&(o=e,r.textContent=e??``,t.hidden=e===null)}}}var Ph=`Skip tutorial`;function Fh(e){let{tutorial:t}=e;if(!t.active||t.prompt===null||e.bank.runEnd!==null)return null;let n=t.prompt,r=ia[n],i=n===`welcome`?0:$i.indexOf(n)+1;return{prompt:n,heading:r.heading,kicker:i===0?`Tutorial`:`Tutorial · step ${i} of ${$i.length}`,body:r.body,closeLabel:r.station===null?`Start the tutorial`:`Show me`,station:r.station}}function Ih(e,t){let n=e.createElement(`aside`);n.className=`tutorial`,n.hidden=!0,n.setAttribute(`aria-labelledby`,`tutorial-heading`);let r=e.createElement(`p`);r.className=`kicker`;let i=e.createElement(`h2`);i.id=`tutorial-heading`;let a=e.createElement(`p`),o=e.createElement(`div`);o.setAttribute(`role`,`status`),o.append(r,i,a);let s=e.createElement(`button`);s.type=`button`;let c=e.createElement(`button`);c.type=`button`,c.textContent=Ph;let l=e.createElement(`div`);l.className=`actions`,l.append(s,c),n.append(o,l);let u=null,d=()=>{},f=()=>{};return s.addEventListener(`click`,()=>d()),c.addEventListener(`click`,()=>f()),{element:n,update(e){let o=Fh(e),c=o?.prompt??null;if(c===u)return;if(u=c,n.hidden=o===null,o===null){d=()=>{},f=()=>{};return}r.textContent=o.kicker,i.textContent=o.heading,a.textContent=o.body,s.textContent=o.closeLabel;let l=t.command(`dismissTutorialPrompt`,{step:o.prompt}),p=t.command(`skipTutorial`,{});d=()=>{t.dispatch(l),o.station!==null&&t.openStation(o.station)},f=()=>t.dispatch(p)}}}var Lh=.2,Rh=.006;function zh(e,t,n=48){let r=Math.hypot(e,t),i=Math.min(r,n),a=r===0?0:e/r*i,o=r===0?0:t/r*i,s=Lh*n;return r<=s?{move:{forward:0,strafe:0},speed:0,knobX:a,knobY:o}:{move:{forward:-t/r,strafe:e/r},speed:(i-s)/(n-s),knobX:a,knobY:o}}function Bh(e,t,n){return Math.hypot(e,t)<=10&&n<=500}function Vh(e){return e.navigator.maxTouchPoints>0||e.matchMedia(`(any-pointer: coarse)`).matches}var Hh=e=>e.pointerType!==`mouse`,Uh=class{element;knob;hooks;controller=new AbortController;stickId=null;vector=zh(0,0);drag=null;constructor(e,t,n){this.hooks=n;let r=this.controller.signal;this.element=e.createElement(`div`),this.element.className=`stick`,this.element.setAttribute(`role`,`group`),this.element.setAttribute(`aria-label`,`Walk stick`),this.knob=e.createElement(`div`),this.knob.className=`knob`,this.element.append(this.knob),this.element.hidden=!0;let i=this.element;i.addEventListener(`pointerdown`,e=>{if(this.stickId===null&&n.active()){e.preventDefault(),this.stickId=e.pointerId;try{i.setPointerCapture(e.pointerId)}catch{}this.steer(e)}},{signal:r}),i.addEventListener(`pointermove`,e=>{e.pointerId===this.stickId&&this.steer(e)},{signal:r});for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])i.addEventListener(e,e=>{e.pointerId===this.stickId&&this.releaseStick()},{signal:r});t.addEventListener(`pointerdown`,e=>{Hh(e)&&this.drag===null&&n.active()&&(this.drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,startAt:e.timeStamp,lastX:e.clientX,lastY:e.clientY,far:0})},{signal:r}),t.addEventListener(`pointermove`,e=>{let t=this.drag;if(t===null||e.pointerId!==t.id)return;let r=e.clientX-t.lastX,i=e.clientY-t.lastY;t.lastX=e.clientX,t.lastY=e.clientY,t.far=Math.max(t.far,Math.hypot(e.clientX-t.startX,e.clientY-t.startY)),n.active()&&(r!==0||i!==0)&&n.look(r,i)},{signal:r}),t.addEventListener(`pointerup`,e=>{let t=this.drag;if(t===null||e.pointerId!==t.id)return;this.drag=null;let r=Math.max(t.far,Math.hypot(e.clientX-t.startX,e.clientY-t.startY));n.active()&&Bh(r,0,e.timeStamp-t.startAt)&&n.tap(e.clientX,e.clientY)},{signal:r}),t.addEventListener(`pointercancel`,e=>{this.drag!==null&&e.pointerId===this.drag.id&&(this.drag=null)},{signal:r}),t.addEventListener(`touchend`,e=>{e.cancelable&&e.preventDefault()},{signal:r,passive:!1})}get walking(){return this.element.hidden?{move:{forward:0,strafe:0},speed:0}:this.vector}sync(){let e=this.hooks.active()&&!this.hooks.panelOpen();e||this.clear(),this.element.hidden===e&&(this.element.hidden=!e)}clear(){this.releaseStick(),this.drag=null}dispose(){this.controller.abort()}steer(e){let t=this.element.getBoundingClientRect();this.vector=zh(e.clientX-(t.left+t.width/2),e.clientY-(t.top+t.height/2)),this.knob.style.transform=`translate(${this.vector.knobX}px, ${this.vector.knobY}px)`}releaseStick(){this.stickId=null,this.vector=zh(0,0),this.knob.style.transform=``}},Wh=Object.freeze({y:0,yaw:0,pitch:0,roll:0}),Gh=.006,Kh=.7,qh=Object.freeze({yaw:.03,pitch:.03,roll:.04}),Jh=1.5,Yh=Object.freeze({chargebackArrived:.4,chargebackLostByDefault:.6,runEnded:1});function Xh(e){return Yh[e.type]??0}var Zh=Math.PI*2,Qh=e=>e>1e-9?e:0,$h=class{phase=0;shaking=0;time=0;current=Wh;running=!0;get trauma(){return this.shaking}get offset(){return this.current}get moving(){return this.phase>0||this.shaking>0}setRunning(e){this.running=e,e||(this.phase=0,this.shaking=0,this.current=Wh)}shake(e,t=!1){this.running&&!t&&e>0&&(this.shaking=Math.min(1,this.shaking+e))}update(e,t,n){if(n){this.phase=0,this.shaking=0,this.current=Wh;return}this.phase=t>0?this.phase+t/Kh*Math.PI:0,this.time+=e,this.shaking=Qh(this.shaking-Jh*e/1e3);let{y:r,yaw:i,pitch:a,roll:o}=Wh;if(this.phase>0){let e=Math.sin(this.phase);r=-.03*e*e,o=Gh*e}if(this.shaking>0){let e=this.shaking*this.shaking,t=this.time/1e3;i=e*qh.yaw*Math.sin(t*Zh*23),a=e*qh.pitch*Math.sin(t*Zh*29+1),o+=e*qh.roll*Math.sin(t*Zh*17+2)}this.current=this.moving?{y:r,yaw:i,pitch:a,roll:o}:Wh}},eg=Object.freeze([Object.freeze({resolutionScale:.5,shadows:!1,effects:!1}),Object.freeze({resolutionScale:.75,shadows:!1,effects:!1}),Object.freeze({resolutionScale:1,shadows:!1,effects:!1}),Object.freeze({resolutionScale:1,shadows:!0,effects:!1}),Object.freeze({resolutionScale:1,shadows:!0,effects:!0})]),tg=eg.length-1,ng=Object.freeze({low:0,medium:2,high:tg}),rg=1e4;function ig(e){if(e.length===0)return NaN;let t=[...e].sort((e,t)=>e-t),n=t.length>>1;return t.length%2==1?t[n]:(t[n-1]+t[n])/2}function ag(e,t){return Math.min(Number.isFinite(e)&&e>0?e:1,2)*t.resolutionScale}function og(e){let t=e.resolutionScale===1?`full resolution`:`${Math.round(e.resolutionScale*100)}% resolution`;return e.shadows&&e.effects?`${t}, shadows and effects`:`${t}, ${e.shadows?`shadows`:`no shadows`}, ${e.effects?`effects`:`no effects`}`}var sg=e=>e===`auto`?tg:ng[e],cg=class{current;rung;samples=[];settling=3;quickMs=0;climbAfterMs=rg;climbed=!1;constructor(e){this.current=e,this.rung=sg(e)}get setting(){return this.current}get level(){return this.rung}get quality(){return eg[this.rung]}setSetting(e){if(e===this.current)return!1;let t=this.rung;return this.current=e,this.rung=sg(e),this.climbAfterMs=rg,this.climbed=!1,this.restart(),this.rung!==t}sample(e){if(this.current!==`auto`||!(e>0&&e<=1e3))return!1;if(this.settling>0)return--this.settling,!1;if(this.samples.push(e),this.samples.length>30&&this.samples.shift(),this.samples.length<30)return!1;let t=ig(this.samples);return t>28?(this.quickMs=0,this.rung!==0&&(this.rung=Math.max(0,this.rung-(t>56?2:1)),this.climbed&&(this.climbAfterMs*=2),this.climbed=!1,this.restart(),!0)):!(t<=20)||this.rung===tg?(this.quickMs=0,!1):(this.quickMs+=e,this.quickMs<this.climbAfterMs?!1:(this.rung+=1,this.climbed=!0,this.restart(),!0))}restart(){this.samples=[],this.settling=3,this.quickMs=0}},lg=1e3,ug=1001,dg=1002,fg=1003,pg=1004,mg=1005,hg=1006,gg=1007,_g=1008,vg=1009,yg=1010,bg=1011,xg=1012,Sg=1013,Cg=1014,wg=1015,Tg=1016,Eg=1017,Dg=1018,Og=1020,kg=35902,Ag=35899,jg=1021,Mg=1022,Ng=1023,Pg=1026,Fg=1027,Ig=1028,Lg=1029,Rg=1030,zg=1031,Bg=1033,Vg=33776,Hg=33777,Ug=33778,Wg=33779,Gg=35840,Kg=35841,qg=35842,Jg=35843,Yg=36196,Xg=37492,Zg=37496,Qg=37488,$g=37489,e_=37490,t_=37491,n_=37808,r_=37809,i_=37810,a_=37811,o_=37812,s_=37813,c_=37814,l_=37815,u_=37816,d_=37817,f_=37818,p_=37819,m_=37820,h_=37821,g_=36492,__=36494,v_=36495,y_=36283,b_=36284,x_=36285,S_=36286,C_=2300,w_=2301,T_=2302,E_=2303,D_=2400,O_=2401,k_=2402,A_=3200,j_=`srgb`,M_=`srgb-linear`,N_=`linear`,P_=`srgb`,F_=7680,I_=35044,L_=2e3;function R_(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function z_(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function B_(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function V_(){let e=B_(`canvas`);return e.style.display=`block`,e}var H_={};function U_(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function W_(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function J(...e){e=W_(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function Y(...e){e=W_(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function G_(...e){let t=e.join(` `);t in H_||(H_[t]=!0,J(...e))}function K_(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var q_={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},J_=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},Y_=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),X_=Math.PI/180,Z_=180/Math.PI;function Q_(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(Y_[e&255]+Y_[e>>8&255]+Y_[e>>16&255]+Y_[e>>24&255]+`-`+Y_[t&255]+Y_[t>>8&255]+`-`+Y_[t>>16&15|64]+Y_[t>>24&255]+`-`+Y_[n&63|128]+Y_[n>>8&255]+`-`+Y_[n>>16&255]+Y_[n>>24&255]+Y_[r&255]+Y_[r>>8&255]+Y_[r>>16&255]+Y_[r>>24&255]).toLowerCase()}function $_(e,t,n){return Math.max(t,Math.min(n,e))}function e1(e,t){return(e%t+t)%t}function t1(e,t,n){return(1-n)*e+n*t}function n1(e){return 2**Math.floor(Math.log(e)/Math.LN2)}function r1(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function i1(e,t){if(t.constructor===Float32Array)return e;let n=r1(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function a1(e,t){if(t.constructor===Float32Array)return e;let n=r1(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var o1=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=$_(this.x,e.x,t.x),this.y=$_(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=$_(this.x,e,t),this.y=$_(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar($_(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos($_(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},s1=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:J(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs($_(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},X=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(l1.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(l1.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=$_(this.x,e.x,t.x),this.y=$_(this.y,e.y,t.y),this.z=$_(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=$_(this.x,e,t),this.y=$_(this.y,e,t),this.z=$_(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar($_(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return c1.copy(this).projectOnVector(e),this.sub(c1)}reflect(e){return this.sub(c1.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos($_(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},c1=new X,l1=new s1,Z=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return G_(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(u1.makeScale(e,t)),this}rotate(e){return G_(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(u1.makeRotation(-e)),this}translate(e,t){return G_(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(u1.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},u1=new Z,d1=new Z().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),f1=new Z().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function p1(){let e={enabled:!0,workingColorSpace:M_,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=h1(e.r),e.g=h1(e.g),e.b=h1(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=g1(e.r),e.g=g1(e.g),e.b=g1(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?N_:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[M_]:{primaries:t,whitePoint:r,transfer:N_,toXYZ:d1,fromXYZ:f1,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:j_},outputColorSpaceConfig:{drawingBufferColorSpace:j_}},[j_]:{primaries:t,whitePoint:r,transfer:P_,toXYZ:d1,fromXYZ:f1,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:j_}}}),e}var m1=p1();function h1(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function g1(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var _1,v1=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{_1===void 0&&(_1=B_(`canvas`)),_1.width=e.width,_1.height=e.height;let t=_1.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=_1}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=B_(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=h1(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(h1(t[e]/255)*255):t[e]=h1(t[e]);return{data:t,width:e.width,height:e.height}}return J(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},y1=0,b1=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:y1++}),this.uuid=Q_(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(x1(r[t].image)):e.push(x1(r[t]))}else e=x1(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function x1(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?v1.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(J(`Texture: Unable to serialize Texture.`),{})}var S1=0,C1=new X,w1=class e extends J_{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=ug,i=ug,a=hg,o=_g,s=Ng,c=vg,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:S1++}),this.uuid=Q_(),this.name=``,this.source=new b1(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new o1(0,0),this.repeat=new o1(1,1),this.center=new o1(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Z,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(C1).x}get height(){return this.source.getSize(C1).y}get depth(){return this.source.getSize(C1).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){J(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?J(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case lg:e.x-=Math.floor(e.x);break;case ug:e.x=e.x<0?0:1;break;case dg:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case lg:e.y-=Math.floor(e.y);break;case ug:e.y=e.y<0?0:1;break;case dg:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};w1.DEFAULT_IMAGE=null,w1.DEFAULT_MAPPING=300,w1.DEFAULT_ANISOTROPY=1;var T1=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,r=.707106781,i=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(n=.707106781,r=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=$_(this.x,e.x,t.x),this.y=$_(this.y,e.y,t.y),this.z=$_(this.z,e.z,t.z),this.w=$_(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=$_(this.x,e,t),this.y=$_(this.y,e,t),this.z=$_(this.z,e,t),this.w=$_(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar($_(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},E1=class extends J_{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:hg,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new T1(0,0,e,t),this.scissorTest=!1,this.viewport=new T1(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new w1({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:hg,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=n,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new b1(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},D1=class extends E1{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},O1=class extends w1{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=fg,this.minFilter=fg,this.wrapR=ug,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},k1=class extends w1{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=fg,this.minFilter=fg,this.wrapR=ug,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},A1=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/j1.setFromMatrixColumn(e,0).length(),i=1/j1.setFromMatrixColumn(e,1).length(),a=1/j1.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(N1,e,P1)}lookAt(e,t,n){let r=this.elements;return L1.subVectors(e,t),L1.lengthSq()===0&&(L1.z=1),L1.normalize(),F1.crossVectors(n,L1),F1.lengthSq()===0&&(Math.abs(n.z)===1?L1.x+=1e-4:L1.z+=1e-4,L1.normalize(),F1.crossVectors(n,L1)),F1.normalize(),I1.crossVectors(L1,F1),r[0]=F1.x,r[4]=I1.x,r[8]=L1.x,r[1]=F1.y,r[5]=I1.y,r[9]=L1.y,r[2]=F1.z,r[6]=I1.z,r[10]=L1.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],ee=r[14],M=r[3],N=r[7],te=r[11],P=r[15];return i[0]=a*x+o*T+s*k+c*M,i[4]=a*S+o*E+s*A+c*N,i[8]=a*C+o*D+s*j+c*te,i[12]=a*w+o*O+s*ee+c*P,i[1]=l*x+u*T+d*k+f*M,i[5]=l*S+u*E+d*A+f*N,i[9]=l*C+u*D+d*j+f*te,i[13]=l*w+u*O+d*ee+f*P,i[2]=p*x+m*T+h*k+g*M,i[6]=p*S+m*E+h*A+g*N,i[10]=p*C+m*D+h*j+g*te,i[14]=p*w+m*O+h*ee+g*P,i[3]=_*x+v*T+y*k+b*M,i[7]=_*S+v*E+y*A+b*N,i[11]=_*C+v*D+y*j+b*te,i[15]=_*w+v*O+y*ee+b*P,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=j1.set(r[0],r[1],r[2]).length(),o=j1.set(r[4],r[5],r[6]).length(),s=j1.set(r[8],r[9],r[10]).length();i<0&&(a=-a),M1.copy(this);let c=1/a,l=1/o,u=1/s;return M1.elements[0]*=c,M1.elements[1]*=c,M1.elements[2]*=c,M1.elements[4]*=l,M1.elements[5]*=l,M1.elements[6]*=l,M1.elements[8]*=u,M1.elements[9]*=u,M1.elements[10]*=u,t.setFromRotationMatrix(M1),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=L_,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=L_,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},j1=new X,M1=new A1,N1=new X(0,0,0),P1=new X(1,1,1),F1=new X,I1=new X,L1=new X,R1=new A1,z1=new s1,B1=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin($_(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-$_(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin($_(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-$_(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin($_(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-$_(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:J(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return R1.makeRotationFromQuaternion(e),this.setFromRotationMatrix(R1,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return z1.setFromEuler(this),this.setFromQuaternion(z1,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};B1.DEFAULT_ORDER=`XYZ`;var V1=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},H1=0,U1=new X,W1=new s1,G1=new A1,K1=new X,q1=new X,J1=new X,Y1=new s1,X1=new X(1,0,0),Z1=new X(0,1,0),Q1=new X(0,0,1),$1={type:`added`},e0={type:`removed`},t0={type:`childadded`,child:null},n0={type:`childremoved`,child:null},r0=class e extends J_{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:H1++}),this.uuid=Q_(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new X,n=new B1,r=new s1,i=new X(1,1,1);function a(){r.setFromEuler(n,!1)}function o(){n.setFromQuaternion(r,void 0,!1)}n._onChange(a),r._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new A1},normalMatrix:{value:new Z}}),this.matrix=new A1,this.matrixWorld=new A1,this.matrixAutoUpdate=e.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new V1,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return W1.setFromAxisAngle(e,t),this.quaternion.multiply(W1),this}rotateOnWorldAxis(e,t){return W1.setFromAxisAngle(e,t),this.quaternion.premultiply(W1),this}rotateX(e){return this.rotateOnAxis(X1,e)}rotateY(e){return this.rotateOnAxis(Z1,e)}rotateZ(e){return this.rotateOnAxis(Q1,e)}translateOnAxis(e,t){return U1.copy(e).applyQuaternion(this.quaternion),this.position.add(U1.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(X1,e)}translateY(e){return this.translateOnAxis(Z1,e)}translateZ(e){return this.translateOnAxis(Q1,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(G1.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?K1.copy(e):K1.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),q1.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?G1.lookAt(q1,K1,this.up):G1.lookAt(K1,q1,this.up),this.quaternion.setFromRotationMatrix(G1),r&&(G1.extractRotation(r.matrixWorld),W1.setFromRotationMatrix(G1),this.quaternion.premultiply(W1.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(Y(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent($1),t0.child=e,this.dispatchEvent(t0),t0.child=null):Y(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(e0),n0.child=e,this.dispatchEvent(n0),n0.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),G1.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),G1.multiply(e.parent.matrixWorld)),e.applyMatrix4(G1),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent($1),t0.child=e,this.dispatchEvent(t0),t0.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(q1,e,J1),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(q1,Y1,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}};r0.DEFAULT_UP=new X(0,1,0),r0.DEFAULT_MATRIX_AUTO_UPDATE=!0,r0.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var i0=class extends r0{constructor(){super(),this.isGroup=!0,this.type=`Group`}},a0={type:`move`},o0=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new i0,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new i0,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new X,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new X),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new i0,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new X,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new X,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n),i!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,n),r===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(a0)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new i0;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},s0={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},c0={h:0,s:0,l:0},l0={h:0,s:0,l:0};function u0(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var d0=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=j_){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,m1.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=m1.workingColorSpace){return this.r=e,this.g=t,this.b=n,m1.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=m1.workingColorSpace){if(e=e1(e,1),t=$_(t,0,1),n=$_(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=u0(i,r,e+1/3),this.g=u0(i,r,e),this.b=u0(i,r,e-1/3)}return m1.colorSpaceToWorking(this,r),this}setStyle(e,t=j_){function n(t){t!==void 0&&parseFloat(t)<1&&J(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:J(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);J(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=j_){let n=s0[e.toLowerCase()];return n===void 0?J(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=h1(e.r),this.g=h1(e.g),this.b=h1(e.b),this}copyLinearToSRGB(e){return this.r=g1(e.r),this.g=g1(e.g),this.b=g1(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=j_){return m1.workingToColorSpace(f0.copy(this),e),Math.round($_(f0.r*255,0,255))*65536+Math.round($_(f0.g*255,0,255))*256+Math.round($_(f0.b*255,0,255))}getHexString(e=j_){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=m1.workingColorSpace){m1.workingToColorSpace(f0.copy(this),t);let n=f0.r,r=f0.g,i=f0.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)s=0,c=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=m1.workingColorSpace){return m1.workingToColorSpace(f0.copy(this),t),e.r=f0.r,e.g=f0.g,e.b=f0.b,e}getStyle(e=j_){m1.workingToColorSpace(f0.copy(this),e);let t=f0.r,n=f0.g,r=f0.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(c0),this.setHSL(c0.h+e,c0.s+t,c0.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(c0),e.getHSL(l0);let n=t1(c0.h,l0.h,t),r=t1(c0.s,l0.s,t),i=t1(c0.l,l0.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},f0=new d0;d0.NAMES=s0;var p0=class e{constructor(e,t=1,n=1e3){this.isFog=!0,this.name=``,this.color=new d0(e),this.near=t,this.far=n}clone(){return new e(this.color,this.near,this.far)}toJSON(){return{type:`Fog`,name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},m0=class extends r0{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new B1,this.environmentIntensity=1,this.environmentRotation=new B1,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},h0=new X,g0=new X,_0=new X,v0=new X,y0=new X,b0=new X,x0=new X,S0=new X,C0=new X,w0=new X,T0=new T1,E0=new T1,D0=new T1,O0=class e{constructor(e=new X,t=new X,n=new X){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),h0.subVectors(e,t),r.cross(h0);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){h0.subVectors(r,t),g0.subVectors(n,t),_0.subVectors(e,t);let a=h0.dot(h0),o=h0.dot(g0),s=h0.dot(_0),c=g0.dot(g0),l=g0.dot(_0),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,v0)!==null&&v0.x>=0&&v0.y>=0&&v0.x+v0.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,v0)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,v0.x),s.addScaledVector(a,v0.y),s.addScaledVector(o,v0.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return T0.setScalar(0),E0.setScalar(0),D0.setScalar(0),T0.fromBufferAttribute(e,t),E0.fromBufferAttribute(e,n),D0.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(T0,i.x),a.addScaledVector(E0,i.y),a.addScaledVector(D0,i.z),a}static isFrontFacing(e,t,n,r){return h0.subVectors(n,t),g0.subVectors(e,t),h0.cross(g0).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return h0.subVectors(this.c,this.b),g0.subVectors(this.a,this.b),h0.cross(g0).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;y0.subVectors(r,n),b0.subVectors(i,n),S0.subVectors(e,n);let s=y0.dot(S0),c=b0.dot(S0);if(s<=0&&c<=0)return t.copy(n);C0.subVectors(e,r);let l=y0.dot(C0),u=b0.dot(C0);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(y0,a);w0.subVectors(e,i);let f=y0.dot(w0),p=b0.dot(w0);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(b0,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return x0.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(x0,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(y0,a).addScaledVector(b0,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},k0=class{constructor(e=new X(1/0,1/0,1/0),t=new X(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(j0.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(j0.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=j0.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,j0):j0.fromBufferAttribute(r,t),j0.applyMatrix4(e.matrixWorld),this.expandByPoint(j0);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),M0.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),M0.copy(e.boundingBox)),M0.applyMatrix4(e.matrixWorld),this.union(M0)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,j0),j0.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(z0),B0.subVectors(this.max,z0),N0.subVectors(e.a,z0),P0.subVectors(e.b,z0),F0.subVectors(e.c,z0),I0.subVectors(P0,N0),L0.subVectors(F0,P0),R0.subVectors(N0,F0);let t=[0,-I0.z,I0.y,0,-L0.z,L0.y,0,-R0.z,R0.y,I0.z,0,-I0.x,L0.z,0,-L0.x,R0.z,0,-R0.x,-I0.y,I0.x,0,-L0.y,L0.x,0,-R0.y,R0.x,0];return!U0(t,N0,P0,F0,B0)||(t=[1,0,0,0,1,0,0,0,1],!U0(t,N0,P0,F0,B0))?!1:(V0.crossVectors(I0,L0),t=[V0.x,V0.y,V0.z],U0(t,N0,P0,F0,B0))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,j0).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(j0).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(A0[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),A0[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),A0[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),A0[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),A0[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),A0[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),A0[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),A0[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(A0)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},A0=[new X,new X,new X,new X,new X,new X,new X,new X],j0=new X,M0=new k0,N0=new X,P0=new X,F0=new X,I0=new X,L0=new X,R0=new X,z0=new X,B0=new X,V0=new X,H0=new X;function U0(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){H0.fromArray(e,a);let o=i.x*Math.abs(H0.x)+i.y*Math.abs(H0.y)+i.z*Math.abs(H0.z),s=t.dot(H0),c=n.dot(H0),l=r.dot(H0);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var W0=new X,G0=new o1,K0=0,q0=class extends J_{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:K0++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=I_,this.updateRanges=[],this.gpuType=wg,this.version=0,this._normalizationScale=e===void 0?void 0:r1(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)G0.fromBufferAttribute(this,t),G0.applyMatrix3(e),this.setXY(t,G0.x,G0.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)W0.fromBufferAttribute(this,t),W0.applyMatrix3(e),this.setXYZ(t,W0.x,W0.y,W0.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)W0.fromBufferAttribute(this,t),W0.applyMatrix4(e),this.setXYZ(t,W0.x,W0.y,W0.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)W0.fromBufferAttribute(this,t),W0.applyNormalMatrix(e),this.setXYZ(t,W0.x,W0.y,W0.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)W0.fromBufferAttribute(this,t),W0.transformDirection(e),this.setXYZ(t,W0.x,W0.y,W0.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?i1(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?a1(e,this.array):Math.round(e*t)}},J0=class extends q0{constructor(e,t,n){super(new Uint16Array(e),t,n)}},Y0=class extends q0{constructor(e,t,n){super(new Uint32Array(e),t,n)}},X0=class extends q0{constructor(e,t,n){super(new Float32Array(e),t,n)}},Z0=new k0,Q0=new X,$0=new X,ev=class{constructor(e=new X,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?Z0.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Q0.subVectors(e,this.center);let t=Q0.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(Q0,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):($0.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Q0.copy(e.center).add($0)),this.expandByPoint(Q0.copy(e.center).sub($0))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},tv=0,nv=new A1,rv=new r0,iv=new X,av=new k0,ov=new k0,sv=new X,cv=class e extends J_{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:tv++}),this.uuid=Q_(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(R_(e)?Y0:J0)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new Z().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return nv.makeRotationFromQuaternion(e),this.applyMatrix4(nv),this}rotateX(e){return nv.makeRotationX(e),this.applyMatrix4(nv),this}rotateY(e){return nv.makeRotationY(e),this.applyMatrix4(nv),this}rotateZ(e){return nv.makeRotationZ(e),this.applyMatrix4(nv),this}translate(e,t,n){return nv.makeTranslation(e,t,n),this.applyMatrix4(nv),this}scale(e,t,n){return nv.makeScale(e,t,n),this.applyMatrix4(nv),this}lookAt(e){return rv.lookAt(e),rv.updateMatrix(),this.applyMatrix4(rv.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(iv).negate(),this.translate(iv.x,iv.y,iv.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new X0(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&J(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new k0);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)Y(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new X(-1/0,-1/0,-1/0),new X(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];av.setFromBufferAttribute(n),this.morphTargetsRelative?(sv.addVectors(this.boundingBox.min,av.min),this.boundingBox.expandByPoint(sv),sv.addVectors(this.boundingBox.max,av.max),this.boundingBox.expandByPoint(sv)):(this.boundingBox.expandByPoint(av.min),this.boundingBox.expandByPoint(av.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Y(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ev);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)Y(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new X,1/0);else if(e){let n=this.boundingSphere.center;if(av.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];ov.setFromBufferAttribute(n),this.morphTargetsRelative?(sv.addVectors(av.min,ov.min),av.expandByPoint(sv),sv.addVectors(av.max,ov.max),av.expandByPoint(sv)):(av.expandByPoint(ov.min),av.expandByPoint(ov.max))}av.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)sv.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(sv));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)sv.fromBufferAttribute(a,t),o&&(iv.fromBufferAttribute(e,t),sv.add(iv)),r=Math.max(r,n.distanceToSquared(sv))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&Y(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){Y(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new q0(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new X,s[e]=new X;let l=new X,u=new X,d=new X,f=new o1,p=new o1,m=new o1,h=new X,g=new X;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new X,b=new X,x=new X,S=new X;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new q0(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new X,i=new X,a=new X,o=new X,s=new X,c=new X,l=new X,u=new X;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)sv.fromBufferAttribute(e,t),sv.normalize(),e.setXYZ(t,sv.x,sv.y,sv.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new q0(a,r,i)}if(this.index===null)return J(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},lv=new X,uv=new X,dv=new Z,fv=class{constructor(e=new X(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=lv.subVectors(n,t).cross(uv.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(lv),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||dv.getNormalMatrix(e),r=this.coplanarPoint(lv).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},pv=0,mv=class extends J_{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:pv++}),this.uuid=Q_(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new d0(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=F_,this.stencilZFail=F_,this.stencilZPass=F_,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){J(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?J(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new d0().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new fv().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new o1().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new o1().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},hv=new X,gv=new X,_v=new X,vv=new X,yv=class{constructor(e=new X,t=new X(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,hv)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=hv.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(hv.copy(this.origin).addScaledVector(this.direction,t),hv.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){gv.copy(e).add(t).multiplyScalar(.5),_v.copy(t).sub(e).normalize(),vv.copy(this.origin).sub(gv);let i=e.distanceTo(t)*.5,a=-this.direction.dot(_v),o=vv.dot(this.direction),s=-vv.dot(_v),c=vv.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(gv).addScaledVector(_v,d),f}intersectSphere(e,t){if(e.radius<0)return null;hv.subVectors(e.center,this.origin);let n=hv.dot(this.direction),r=hv.dot(hv)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,hv)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,j,ee,M;if(y>=b&&y>=x?(w=s,D=u,A=p,M=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,j=_,ee=v):(S=l,C=c,T=f,E=d,O=h,k=m,j=v,ee=_)):b>=x?(w=c,D=d,A=m,M=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,j=v,ee=g):(S=s,C=l,T=u,E=f,O=p,k=h,j=g,ee=v)):(w=l,D=f,A=h,M=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,j=g,ee=_):(S=c,C=s,T=d,E=u,O=m,k=p,j=_,ee=g)),w===0)return null;let N=S/w,te=C/w,P=1/w,F=T-N*D,ne=E-te*D,re=O-N*A,ie=k-te*A,ae=j-N*M,oe=ee-te*M,se=ae*ie-oe*re,ce=F*oe-ne*ae,le=re*ne-ie*F;if(r){if(se<0||ce<0||le<0)return null}else if((se<0||ce<0||le<0)&&(se>0||ce>0||le>0))return null;let ue=se+ce+le;if(ue===0)return null;let de=P*(se*D+ce*A+le*M);return(ue>0?de<0:de>0)?null:this.at(de/ue,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},bv=class extends mv{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new d0(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new B1,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},xv=new A1,Sv=new yv,Cv=new ev,wv=new X,Tv=new X,Ev=new X,Dv=new X,Ov=new X,kv=new X,Av=new X,jv=new X,Mv=class extends r0{constructor(e=new cv,t=new bv){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){let n=this.geometry,r=n.attributes.position,i=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(i&&o){kv.set(0,0,0);for(let n=0,r=i.length;n<r;n++){let r=o[n],s=i[n];r!==0&&(Ov.fromBufferAttribute(s,e),a?kv.addScaledVector(Ov,r):kv.addScaledVector(Ov.sub(t),r))}t.add(kv)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Cv.copy(n.boundingSphere),Cv.applyMatrix4(i),Sv.copy(e.ray).recast(e.near),Cv.containsPoint(Sv.origin)===!1&&(Sv.intersectSphere(Cv,wv)===null||Sv.origin.distanceToSquared(wv)>(e.far-e.near)**2)||(xv.copy(i).invert(),Sv.copy(e.ray).applyMatrix4(xv),(n.boundingBox===null||Sv.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,Sv)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);r=Pv(this,p,e,n,c,l,u,a,d,f),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);r=Pv(this,a,e,n,c,l,u,i,s,f),r&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;r=Pv(this,p,e,n,c,l,u,a,s,d),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;r=Pv(this,a,e,n,c,l,u,i,o,d),r&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function Nv(e,t,n,r,i,a,o,s){let c;if(c=t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s),c===null)return null;jv.copy(s),jv.applyMatrix4(e.matrixWorld);let l=n.ray.origin.distanceTo(jv);return l<n.near||l>n.far?null:{distance:l,point:jv.clone(),object:e}}function Pv(e,t,n,r,i,a,o,s,c,l){e.getVertexPosition(s,Tv),e.getVertexPosition(c,Ev),e.getVertexPosition(l,Dv);let u=Nv(e,t,n,r,Tv,Ev,Dv,Av);if(u){let e=new X;O0.getBarycoord(Av,Tv,Ev,Dv,e),i&&(u.uv=O0.getInterpolatedAttribute(i,s,c,l,e,new o1)),a&&(u.uv1=O0.getInterpolatedAttribute(a,s,c,l,e,new o1)),o&&(u.normal=O0.getInterpolatedAttribute(o,s,c,l,e,new X),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let t={a:s,b:c,c:l,normal:new X,materialIndex:0};O0.getNormal(Tv,Ev,Dv,t.normal),u.face=t,u.barycoord=e}return u}var Fv=class extends w1{constructor(e=null,t=1,n=1,r,i,a,o,s,c=fg,l=fg,u,d){super(null,a,o,s,c,l,r,i,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},Iv=new ev,Lv=new o1(.5,.5),Rv=new X,zv=class{constructor(e=new fv,t=new fv,n=new fv,r=new fv,i=new fv,a=new fv){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=L_,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Iv.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Iv.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Iv)}intersectsSprite(e){return Iv.center.set(0,0,0),Iv.radius=.7071067811865476+Lv.distanceTo(e.center),Iv.applyMatrix4(e.matrixWorld),this.intersectsSphere(Iv)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(Rv.x=r.normal.x>0?e.max.x:e.min.x,Rv.y=r.normal.y>0?e.max.y:e.min.y,Rv.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(Rv)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Bv=new A1,Vv=class e{constructor(){this.coordinateSystem=L_,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];Bv.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new zv),n[e].setFromProjectionMatrix(Bv,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new zv),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},Hv=class extends w1{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},Uv=class extends w1{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},Wv=class extends w1{constructor(e,t,n=Cg,r,i,a,o=fg,s=fg,c,l=Pg,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new b1(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},Gv=class extends Wv{constructor(e,t=Cg,n=301,r,i,a=fg,o=fg,s,c=Pg){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},Kv=class extends w1{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},qv=class e extends cv{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new X0(c,3)),this.setAttribute(`normal`,new X0(l,3)),this.setAttribute(`uv`,new X0(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new X;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Jv=class e extends cv{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;_(),a===!1&&(e>0&&v(!0),t>0&&v(!1)),this.setIndex(l),this.setAttribute(`position`,new X0(u,3)),this.setAttribute(`normal`,new X0(d,3)),this.setAttribute(`uv`,new X0(f,2));function _(){let a=new X,_=new X,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v}function v(n){let i=p,a=new o1,m=new X,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Yv=class e extends cv{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new X0(p,3)),this.setAttribute(`normal`,new X0(m,3)),this.setAttribute(`uv`,new X0(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},Xv=class e extends cv{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new X,d=new X,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new X0(p,3)),this.setAttribute(`normal`,new X0(m,3)),this.setAttribute(`uv`,new X0(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};function Zv(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if($v(i))i.isRenderTargetTexture?(J(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if($v(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function Qv(e){let t={};for(let n=0;n<e.length;n++){let r=Zv(e[n]);for(let e in r)t[e]=r[e]}return t}function $v(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function ey(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function ty(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:m1.workingColorSpace}var ny={clone:Zv,merge:Qv},ry=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,iy=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,ay=class extends mv{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=ry,this.fragmentShader=iy,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Zv(e.uniforms),this.uniformsGroups=ey(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new d0().setHex(r.value);break;case`v2`:this.uniforms[n].value=new o1().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new X().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new T1().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new Z().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new A1().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},oy=class extends ay{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},sy=class extends mv{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new d0(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new d0(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new o1(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new B1,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},cy=class extends mv{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=A_,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},ly=class extends mv{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function uy(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function dy(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var fy=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],i=t[n-1],i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},py=class extends fy{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:D_,endingEnd:D_}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case O_:i=e,o=2*t-n;break;case k_:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case O_:a=e,s=2*n-t;break;case k_:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},my=class extends fy{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},hy=class extends fy{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},gy=class extends fy{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=yy(n,t,g,y,r);i[p]=_y(x,o,_,b,m)}return i}};function _y(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function vy(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function yy(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=_y(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=vy(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var by=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=uy(t,this.TimeBufferType),this.values=uy(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:uy(e.times,Array),values:uy(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),dy(e.settings)&&(n.settings={inTangents:uy(e.settings.inTangents,Array),outTangents:uy(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new hy(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new my(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new py(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new gy(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case C_:t=this.InterpolantFactoryMethodDiscrete;break;case w_:t=this.InterpolantFactoryMethodLinear;break;case T_:t=this.InterpolantFactoryMethodSmooth;break;case E_:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return J(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return C_;case this.InterpolantFactoryMethodLinear:return w_;case this.InterpolantFactoryMethodSmooth:return T_;case this.InterpolantFactoryMethodBezier:return E_}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;dy(this.settings)&&(xy(this.settings.inTangents,e),xy(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;dy(this.settings)&&(Sy(this.settings.inTangents,e),Sy(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Y(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(Y(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){Y(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){Y(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&z_(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){Y(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===T_,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,dy(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function xy(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function Sy(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}by.prototype.ValueTypeName=``,by.prototype.TimeBufferType=Float32Array,by.prototype.ValueBufferType=Float32Array,by.prototype.DefaultInterpolation=w_;var Cy=class extends by{constructor(e,t,n){super(e,t,n)}};Cy.prototype.ValueTypeName=`bool`,Cy.prototype.ValueBufferType=Array,Cy.prototype.DefaultInterpolation=C_,Cy.prototype.InterpolantFactoryMethodLinear=void 0,Cy.prototype.InterpolantFactoryMethodSmooth=void 0;var wy=class extends by{constructor(e,t,n,r){super(e,t,n,r)}};wy.prototype.ValueTypeName=`color`;var Ty=class extends by{constructor(e,t,n,r){super(e,t,n,r)}};Ty.prototype.ValueTypeName=`number`;var Ey=class extends fy{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)s1.slerpFlat(i,0,a,c-o,a,c,s);return i}},Dy=class extends by{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new Ey(this.times,this.values,this.getValueSize(),e)}};Dy.prototype.ValueTypeName=`quaternion`,Dy.prototype.InterpolantFactoryMethodSmooth=void 0;var Oy=class extends by{constructor(e,t,n){super(e,t,n)}};Oy.prototype.ValueTypeName=`string`,Oy.prototype.ValueBufferType=Array,Oy.prototype.DefaultInterpolation=C_,Oy.prototype.InterpolantFactoryMethodLinear=void 0,Oy.prototype.InterpolantFactoryMethodSmooth=void 0;var ky=class extends by{constructor(e,t,n,r){super(e,t,n,r)}};ky.prototype.ValueTypeName=`vector`;var Ay=class extends r0{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new d0(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},jy=class extends Ay{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(r0.DEFAULT_UP),this.updateMatrix(),this.groundColor=new d0(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},My=new A1,Ny=new X,Py=new X,Fy=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new o1(512,512),this.mapType=vg,this.map=null,this.mapPass=null,this.matrix=new A1,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new zv,this._frameExtents=new o1(1,1),this._viewportCount=1,this._viewports=[new T1(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;Ny.setFromMatrixPosition(e.matrixWorld),t.position.copy(Ny),Py.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Py),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){My.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(My,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(My)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},Iy=new X,Ly=new s1,Ry=new X,zy=class extends r0{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new A1,this.projectionMatrix=new A1,this.projectionMatrixInverse=new A1,this.coordinateSystem=L_,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Iy,Ly,Ry),Ry.x===1&&Ry.y===1&&Ry.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Iy,Ly,Ry.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Iy,Ly,Ry),Ry.x===1&&Ry.y===1&&Ry.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Iy,Ly,Ry.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},By=new X,Vy=new o1,Hy=new o1,Uy=class extends zy{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=Z_*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(X_*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Z_*2*Math.atan(Math.tan(X_*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){By.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(By.x,By.y).multiplyScalar(-e/By.z),By.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(By.x,By.y).multiplyScalar(-e/By.z)}getViewSize(e,t){return this.getViewBounds(e,Vy,Hy),t.subVectors(Hy,Vy)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(X_*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},Wy=class extends Fy{constructor(){super(new Uy(90,1,.5,500)),this.isPointLightShadow=!0}},Gy=class extends Ay{constructor(e,t,n=0,r=2){super(e,t),this.isPointLight=!0,this.type=`PointLight`,this.distance=n,this.decay=r,this.shadow=new Wy}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},Ky=class extends zy{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},qy=class extends Ay{constructor(e,t){super(e,t),this.isAmbientLight=!0,this.type=`AmbientLight`}},Jy=-90,Yy=1,Xy=class extends r0{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new Uy(Jy,Yy,e,t);r.layers=this.layers,this.add(r);let i=new Uy(Jy,Yy,e,t);i.layers=this.layers,this.add(i);let a=new Uy(Jy,Yy,e,t);a.layers=this.layers,this.add(a);let o=new Uy(Jy,Yy,e,t);o.layers=this.layers,this.add(o);let s=new Uy(Jy,Yy,e,t);s.layers=this.layers,this.add(s);let c=new Uy(Jy,Yy,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},Zy=class extends Uy{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},Qy=`\\[\\]\\.:\\/`,$y=RegExp(`[\\[\\]\\.:\\/]`,`g`),e2=`[^\\[\\]\\.:\\/]`,t2=`[^`+Qy.replace(`\\.`,``)+`]`,n2=`((?:WC+[\\/:])*)`.replace(`WC`,e2),r2=`(WCOD+)?`.replace(`WCOD`,t2),i2=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,e2),a2=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,e2),o2=RegExp(`^`+n2+r2+i2+a2+`$`),s2=[`material`,`materials`,`bones`,`map`],c2=class{constructor(e,t,n){let r=n||l2.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},l2=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace($y,``)}static parseTrackName(e){let t=o2.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);s2.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){J(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){Y(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){Y(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){Y(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){Y(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){Y(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){Y(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){Y(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){Y(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){Y(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){Y(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};l2.Composite=c2,l2.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},l2.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},l2.prototype.GetterByBindingType=[l2.prototype._getValue_direct,l2.prototype._getValue_array,l2.prototype._getValue_arrayElement,l2.prototype._getValue_toArray],l2.prototype.SetterByBindingTypeAndVersioning=[[l2.prototype._setValue_direct,l2.prototype._setValue_direct_setNeedsUpdate,l2.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[l2.prototype._setValue_array,l2.prototype._setValue_array_setNeedsUpdate,l2.prototype._setValue_array_setMatrixWorldNeedsUpdate],[l2.prototype._setValue_arrayElement,l2.prototype._setValue_arrayElement_setNeedsUpdate,l2.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[l2.prototype._setValue_fromArray,l2.prototype._setValue_fromArray_setNeedsUpdate,l2.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var u2=new A1,d2=class{constructor(e,t,n=0,r=1/0){this.ray=new yv(e,t),this.near=n,this.far=r,this.camera=null,this.layers=new V1,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):Y(`Raycaster: Unsupported camera type: `+t.type)}setFromXRController(e){return u2.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(u2),this}intersectObject(e,t=!0,n=[]){return p2(e,this,n,t),n.sort(f2),n}intersectObjects(e,t=!0,n=[]){for(let r=0,i=e.length;r<i;r++)p2(e[r],this,n,t);return n.sort(f2),n}};function f2(e,t){return e.distance-t.distance}function p2(e,t,n,r){let i=!0;if(e.layers.test(t.layers)&&e.raycast(t,n)===!1&&(i=!1),i===!0&&r===!0){let r=e.children;for(let e=0,i=r.length;e<i;e++)p2(r[e],t,n,!0)}}(class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}});function m2(e,t,n,r){let i=h2(r);switch(n){case jg:return e*t;case Ig:case Lg:return e*t/i.components*i.byteLength;case Rg:case zg:return e*t*2/i.components*i.byteLength;case Mg:return e*t*3/i.components*i.byteLength;case Ng:case Bg:return e*t*4/i.components*i.byteLength;case Vg:case Hg:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case Ug:case Wg:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case Kg:case Jg:return Math.max(e,16)*Math.max(t,8)/4;case Gg:case qg:return Math.max(e,8)*Math.max(t,8)/2;case Yg:case Xg:case Qg:case $g:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case Zg:case e_:case t_:case n_:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case r_:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case i_:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case a_:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case o_:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case s_:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case c_:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case l_:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case u_:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case d_:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case f_:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case p_:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case m_:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case h_:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case g_:case __:case v_:return Math.ceil(e/4)*Math.ceil(t/4)*16;case y_:case b_:return Math.ceil(e/4)*Math.ceil(t/4)*8;case x_:case S_:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function h2(e){switch(e){case vg:case yg:return{byteLength:1,components:1};case xg:case bg:case Tg:return{byteLength:2,components:1};case Eg:case Dg:return{byteLength:2,components:4};case Cg:case Sg:case wg:return{byteLength:4,components:1};case kg:case Ag:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`187`}})),typeof window<`u`&&(window.__THREE__?J(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`187`);function g2(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function _2(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var Q={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},$={common:{diffuse:{value:new d0(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new Z},alphaMap:{value:null},alphaMapTransform:{value:new Z},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Z}},envmap:{envMap:{value:null},envMapRotation:{value:new Z},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Z}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Z}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Z},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Z},normalScale:{value:new o1(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Z},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Z}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Z}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Z}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new d0(0xffffff)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new d0(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Z},alphaTest:{value:0},uvTransform:{value:new Z}},sprite:{diffuse:{value:new d0(0xffffff)},opacity:{value:1},center:{value:new o1(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Z},alphaMap:{value:null},alphaMapTransform:{value:new Z},alphaTest:{value:0}}},v2={basic:{uniforms:Qv([$.common,$.specularmap,$.envmap,$.aomap,$.lightmap,$.fog]),vertexShader:Q.meshbasic_vert,fragmentShader:Q.meshbasic_frag},lambert:{uniforms:Qv([$.common,$.specularmap,$.envmap,$.aomap,$.lightmap,$.emissivemap,$.bumpmap,$.normalmap,$.displacementmap,$.fog,$.lights,{emissive:{value:new d0(0)},envMapIntensity:{value:1}}]),vertexShader:Q.meshlambert_vert,fragmentShader:Q.meshlambert_frag},phong:{uniforms:Qv([$.common,$.specularmap,$.envmap,$.aomap,$.lightmap,$.emissivemap,$.bumpmap,$.normalmap,$.displacementmap,$.fog,$.lights,{emissive:{value:new d0(0)},specular:{value:new d0(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Q.meshphong_vert,fragmentShader:Q.meshphong_frag},standard:{uniforms:Qv([$.common,$.envmap,$.aomap,$.lightmap,$.emissivemap,$.bumpmap,$.normalmap,$.displacementmap,$.roughnessmap,$.metalnessmap,$.fog,$.lights,{emissive:{value:new d0(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Q.meshphysical_vert,fragmentShader:Q.meshphysical_frag},toon:{uniforms:Qv([$.common,$.aomap,$.lightmap,$.emissivemap,$.bumpmap,$.normalmap,$.displacementmap,$.gradientmap,$.fog,$.lights,{emissive:{value:new d0(0)}}]),vertexShader:Q.meshtoon_vert,fragmentShader:Q.meshtoon_frag},matcap:{uniforms:Qv([$.common,$.bumpmap,$.normalmap,$.displacementmap,$.fog,{matcap:{value:null}}]),vertexShader:Q.meshmatcap_vert,fragmentShader:Q.meshmatcap_frag},points:{uniforms:Qv([$.points,$.fog]),vertexShader:Q.points_vert,fragmentShader:Q.points_frag},dashed:{uniforms:Qv([$.common,$.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Q.linedashed_vert,fragmentShader:Q.linedashed_frag},depth:{uniforms:Qv([$.common,$.displacementmap]),vertexShader:Q.depth_vert,fragmentShader:Q.depth_frag},normal:{uniforms:Qv([$.common,$.bumpmap,$.normalmap,$.displacementmap,{opacity:{value:1}}]),vertexShader:Q.meshnormal_vert,fragmentShader:Q.meshnormal_frag},sprite:{uniforms:Qv([$.sprite,$.fog]),vertexShader:Q.sprite_vert,fragmentShader:Q.sprite_frag},background:{uniforms:{uvTransform:{value:new Z},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Q.background_vert,fragmentShader:Q.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Z}},vertexShader:Q.backgroundCube_vert,fragmentShader:Q.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Q.cube_vert,fragmentShader:Q.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Q.equirect_vert,fragmentShader:Q.equirect_frag},distance:{uniforms:Qv([$.common,$.displacementmap,{referencePosition:{value:new X},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Q.distance_vert,fragmentShader:Q.distance_frag},shadow:{uniforms:Qv([$.lights,$.fog,{color:{value:new d0(0)},opacity:{value:1}}]),vertexShader:Q.shadow_vert,fragmentShader:Q.shadow_frag}};v2.physical={uniforms:Qv([v2.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Z},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Z},clearcoatNormalScale:{value:new o1(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Z},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Z},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Z},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Z},sheen:{value:0},sheenColor:{value:new d0(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Z},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Z},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Z},transmissionSamplerSize:{value:new o1},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Z},attenuationDistance:{value:0},attenuationColor:{value:new d0(0)},specularColor:{value:new d0(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Z},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Z},anisotropyVector:{value:new o1},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Z}}]),vertexShader:Q.meshphysical_vert,fragmentShader:Q.meshphysical_frag};var y2={r:0,b:0,g:0},b2=new A1,x2=new Z;x2.set(-1,0,0,0,1,0,0,0,1);function S2(e,t,n,r,i,a){let o=new d0(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new Mv(new qv(1,1,1),new ay({name:`BackgroundCubeMaterial`,uniforms:Zv(v2.backgroundCube.uniforms),vertexShader:v2.backgroundCube.vertexShader,fragmentShader:v2.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(b2.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(x2),l.material.toneMapped=m1.getTransfer(i.colorSpace)!==P_,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new Mv(new Yv(2,2),new ay({name:`BackgroundMaterial`,uniforms:Zv(v2.background.uniforms),vertexShader:v2.background.vertexShader,fragmentShader:v2.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=m1.getTransfer(i.colorSpace)!==P_,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(y2,ty(e)),n.buffers.color.setClear(y2.r,y2.g,y2.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function C2(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function w2(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function T2(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(J(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),f=n.logarithmicDepthBuffer===!0&&d===!1;n.reversedDepthBuffer===!0&&d===!1&&J(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&d===!0&&J(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:f,reversedDepthBuffer:d,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function E2(e){let t=this,n=null,r=0,i=!1,a=!1,o=new fv,s=new Z,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var D2=class extends D1{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new Hv(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new qv(5,5,5),i=new ay({name:`CubemapFromEquirect`,uniforms:Zv(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new Mv(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=hg),new Xy(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},O2=256,k2=3,A2=20,j2=256,M2=16,N2=3,P2=new X,F2=new d0,I2=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new Xy(1,10,null),this._boxMesh=new Mv(new qv(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=P2}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(F2));let h=new Xy(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=U2(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=H2(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(O2,n1(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?O2:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=L2(e,!1,!1),n=Math.log2(e)-k2;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=L2(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=U2()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=H2()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=z2(),this._integrationMaterial=B2());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/M2);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-N2)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(j2*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=V2());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function L2(e,t,n){return new D2(e,{minFilter:_g,generateMipmaps:t,type:Tg,colorSpace:M_,depthBuffer:n})}function R2(e,t,n){return new ay({name:e,uniforms:t,vertexShader:Q.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function z2(){return R2(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${j2}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function B2(){return R2(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:M2}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function V2(){return R2(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${A2}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function H2(){return R2(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function U2(){return R2(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function W2(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return s(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new D2(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new I2(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new I2(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function G2(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&G_(`WebGLRenderer: `+e+` extension not supported.`),t}}}function K2(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t}function u(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function d(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?Y0:J0)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}function f(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&d(e)}else d(e);return a.get(e)}function p(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}return{get:l,update:u,getWireframeAttribute:f,dispose:p}}function q2(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function J2(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:Y(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function Y2(e,t,n){let r=new WeakMap,i=new T1;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new O1(h,p,m,u);g.type=wg,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new o1(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function X2(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var Z2={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function Q2(e,t,n,r,i,a){let o=new D1(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new cv;u.setAttribute(`position`,new X0([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new X0([0,2,0,0,2,0],2));let d=new oy({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new Mv(u,d),p=new Ky(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new D1(t,n,{type:Tg,depthBuffer:!1,stencilBuffer:!1}),c=new D1(t,n,{type:Tg,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new Wv(t,n),a===!0&&(l.format=Fg,l.type=Og)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e,t){e.toneMapping=_,g=!0;let n=o,r=s;for(let i=0;i<y.length;i++){let a=y[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},m1.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=Z2[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),u.dispose(),d.dispose()}}var $2=new w1,e4=new Wv(1,1),t4=new Gv(1),n4=new O1,r4=new k1,i4=new Hv,a4=[],o4=[],s4=new Float32Array(16),c4=new Float32Array(9),l4=new Float32Array(4);function u4(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=a4[i];if(a===void 0&&(a=new Float32Array(i),a4[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function d4(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function f4(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function p4(e,t){let n=o4[t];n===void 0&&(n=new Int32Array(t),o4[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function m4(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function h4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(d4(n,t))return;e.uniform2fv(this.addr,t),f4(n,t)}}function g4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(d4(n,t))return;e.uniform3fv(this.addr,t),f4(n,t)}}function _4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(d4(n,t))return;e.uniform4fv(this.addr,t),f4(n,t)}}function v4(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(d4(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),f4(n,t)}else{if(d4(n,r))return;l4.set(r),e.uniformMatrix2fv(this.addr,!1,l4),f4(n,r)}}function y4(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(d4(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),f4(n,t)}else{if(d4(n,r))return;c4.set(r),e.uniformMatrix3fv(this.addr,!1,c4),f4(n,r)}}function b4(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(d4(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),f4(n,t)}else{if(d4(n,r))return;s4.set(r),e.uniformMatrix4fv(this.addr,!1,s4),f4(n,r)}}function x4(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function S4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(d4(n,t))return;e.uniform2iv(this.addr,t),f4(n,t)}}function C4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(d4(n,t))return;e.uniform3iv(this.addr,t),f4(n,t)}}function w4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(d4(n,t))return;e.uniform4iv(this.addr,t),f4(n,t)}}function T4(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function E4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(d4(n,t))return;e.uniform2uiv(this.addr,t),f4(n,t)}}function D4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(d4(n,t))return;e.uniform3uiv(this.addr,t),f4(n,t)}}function O4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(d4(n,t))return;e.uniform4uiv(this.addr,t),f4(n,t)}}function k4(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function A4(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_2D_SHADOW?k4(e4):$2,n.setTexture2D(t||a,i)}function j4(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||r4,i)}function M4(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_CUBE_SHADOW?k4(t4):i4,n.setTextureCube(t||a,i)}function N4(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||n4,i)}function P4(e){switch(e){case 5126:return m4;case 35664:return h4;case 35665:return g4;case 35666:return _4;case 35674:return v4;case 35675:return y4;case 35676:return b4;case 5124:case 35670:return x4;case 35667:case 35671:return S4;case 35668:case 35672:return C4;case 35669:case 35673:return w4;case 5125:return T4;case 36294:return E4;case 36295:return D4;case 36296:return O4;case 35678:case 36198:case 36298:case 36306:case 35682:return A4;case 35679:case 36299:case 36307:return j4;case 35680:case 36300:case 36308:case 36293:return M4;case 36289:case 36303:case 36311:case 36292:return N4}}function F4(e,t){e.uniform1fv(this.addr,t)}function I4(e,t){let n=u4(t,this.size,2);e.uniform2fv(this.addr,n)}function L4(e,t){let n=u4(t,this.size,3);e.uniform3fv(this.addr,n)}function R4(e,t){let n=u4(t,this.size,4);e.uniform4fv(this.addr,n)}function z4(e,t){let n=u4(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function B4(e,t){let n=u4(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function V4(e,t){let n=u4(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function H4(e,t){e.uniform1iv(this.addr,t)}function U4(e,t){e.uniform2iv(this.addr,t)}function W4(e,t){e.uniform3iv(this.addr,t)}function G4(e,t){e.uniform4iv(this.addr,t)}function K4(e,t){e.uniform1uiv(this.addr,t)}function q4(e,t){e.uniform2uiv(this.addr,t)}function J4(e,t){e.uniform3uiv(this.addr,t)}function Y4(e,t){e.uniform4uiv(this.addr,t)}function X4(e,t,n){let r=this.cache,i=t.length,a=p4(n,i);d4(r,a)||(e.uniform1iv(this.addr,a),f4(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?k4(e4):$2;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function Z4(e,t,n){let r=this.cache,i=t.length,a=p4(n,i);d4(r,a)||(e.uniform1iv(this.addr,a),f4(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||r4,a[e])}function Q4(e,t,n){let r=this.cache,i=t.length,a=p4(n,i);d4(r,a)||(e.uniform1iv(this.addr,a),f4(r,a));let o;o=this.type===e.SAMPLER_CUBE_SHADOW?k4(t4):i4;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function $4(e,t,n){let r=this.cache,i=t.length,a=p4(n,i);d4(r,a)||(e.uniform1iv(this.addr,a),f4(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||n4,a[e])}function e3(e){switch(e){case 5126:return F4;case 35664:return I4;case 35665:return L4;case 35666:return R4;case 35674:return z4;case 35675:return B4;case 35676:return V4;case 5124:case 35670:return H4;case 35667:case 35671:return U4;case 35668:case 35672:return W4;case 35669:case 35673:return G4;case 5125:return K4;case 36294:return q4;case 36295:return J4;case 36296:return Y4;case 35678:case 36198:case 36298:case 36306:case 35682:return X4;case 35679:case 36299:case 36307:return Z4;case 35680:case 36300:case 36308:case 36293:return Q4;case 36289:case 36303:case 36311:case 36292:return $4}}var t3=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=P4(t.type)}},n3=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=e3(t.type)}},r3=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},i3=/(\w+)(\])?(\[|\.)?/g;function a3(e,t){e.seq.push(t),e.map[t.id]=t}function o3(e,t,n){let r=e.name,i=r.length;for(i3.lastIndex=0;;){let a=i3.exec(r),o=i3.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){a3(n,l===void 0?new t3(s,e,t):new n3(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new r3(s),a3(n,e)),n=e}}}var s3=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);o3(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function c3(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var l3=37297,u3=0;function d3(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var f3=new Z;function p3(e){m1._getMatrix(f3,m1.workingColorSpace,e);let t=`mat3( ${f3.elements.map(e=>e.toFixed(4))} )`;switch(m1.getTransfer(e)){case N_:return[t,`LinearTransferOETF`];case P_:return[t,`sRGBTransferOETF`];default:return J(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function m3(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+d3(e.getShaderSource(t),r)}return i}function h3(e,t){let n=p3(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}var g3={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function _3(e,t){let n=g3[t];return n===void 0?(J(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var v3=new X;function y3(){return m1.getLuminanceCoefficients(v3),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${v3.x.toFixed(4)}, ${v3.y.toFixed(4)}, ${v3.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function b3(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(C3).join(`
`)}function x3(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function S3(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function C3(e){return e!==``}function w3(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function T3(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var E3=/^[ \t]*#include +<([\w\d./]+)>/gm;function D3(e){return e.replace(E3,O3)}function O3(e,t){let n=Q[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return D3(n)}var k3=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function A3(e){return e.replace(k3,j3)}function j3(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function M3(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var N3={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function P3(e){return N3[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var F3={302:`ENVMAP_MODE_REFRACTION`};function I3(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:F3[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var L3={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function R3(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:L3[e.combine]||`ENVMAP_BLENDING_NONE`}function z3(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=P3(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=I3(n),d=R3(n),f=b3(n),p=x3(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(C3).join(`
`),h.length>0&&(h+=`
`),g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(C3).join(`
`),g.length>0&&(g+=`
`)):(h=[M3(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(C3).join(`
`),g=[M3(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:Q.tonemapping_pars_fragment,n.toneMapping===0?``:_3(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,Q.colorspace_pars_fragment,h3(`linearToOutputTexel`,n.outputColorSpace),y3(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(C3).join(`
`)),o=D3(o),o=w3(o,n),o=T3(o,n),s=D3(s),s=w3(s,n),s=T3(s,n),o=A3(o),s=A3(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=c3(i,i.VERTEX_SHADER,v),x=c3(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=m3(i,b,`vertex`),n=m3(i,x,`fragment`);Y(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):J(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new s3(i,m),w=S3(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,l3)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=u3++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var B3=0,V3=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new H3(e),t.set(e,n)),n}},H3=class{constructor(e){this.id=B3++,this.code=e,this.usedTimes=0}};function U3(e){return e===1030||e===37490||e===36285}function W3(e,t,n,r,i,a){let o=new V1,s=new V3,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(i,o,l,u,m,h){let g=u.fog,_=m.geometry,v=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,b=t.get(i.envMap||v,y),x=f[i.type],S=r.precision;i.precision!==null&&(S=r.getMaxPrecision(i.precision),S!==i.precision&&J(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,S,`instead.`));let C=_.morphAttributes.position||_.morphAttributes.normal||_.morphAttributes.color,w=C===void 0?0:C.length,T=0;_.morphAttributes.position!==void 0&&(T=1),_.morphAttributes.normal!==void 0&&(T=2),_.morphAttributes.color!==void 0&&(T=3);let E,D,O,k;if(x){let e=v2[x];E=e.vertexShader,D=e.fragmentShader}else{E=i.vertexShader,D=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),O=e.id,k=t.id}let A=e.getRenderTarget(),j=e.state.buffers.depth.getReversed(),ee=m.isInstancedMesh===!0,M=m.isBatchedMesh===!0,N=!!i.map,te=!!i.matcap,P=!!b,F=P&&b.isPMREMTexture===!0,ne=!!i.aoMap,re=!!i.lightMap,ie=!!i.bumpMap&&i.wireframe===!1,ae=!!i.normalMap,oe=!!i.displacementMap,se=!!i.emissiveMap,ce=!!i.metalnessMap,le=!!i.roughnessMap,ue=i.anisotropy>0,de=i.clearcoat>0,fe=i.diffuseRoughness>0,pe=i.dispersion>0,me=i.retroreflectivity>0,he=i.iridescence>0,ge=i.sheen>0,_e=i.transmission>0,ve=ue&&!!i.anisotropyMap,ye=de&&!!i.clearcoatMap,be=de&&!!i.clearcoatNormalMap,xe=de&&!!i.clearcoatRoughnessMap,Se=fe&&!!i.diffuseRoughnessMap,I=he&&!!i.iridescenceMap,Ce=he&&!!i.iridescenceThicknessMap,we=ge&&!!i.sheenColorMap,Te=ge&&!!i.sheenRoughnessMap,L=!!i.specularMap,Ee=!!i.specularColorMap,R=!!i.specularIntensityMap,z=_e&&!!i.transmissionMap,De=_e&&!!i.thicknessMap,Oe=!!i.gradientMap,ke=!!i.alphaMap,Ae=i.alphaTest>0,je=!!i.alphaHash,Me=!!i.extensions,Ne=0;i.toneMapped&&(A===null||A.isXRRenderTarget===!0)&&(Ne=e.toneMapping);let Pe=F?b.isCompressedCubeTexture?b.image[0].mipmaps:b.mipmaps:null,Fe={shaderID:x,shaderType:i.type,shaderName:i.name,vertexShader:E,fragmentShader:D,defines:i.defines,customVertexShaderID:O,customFragmentShaderID:k,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:S,batching:M,batchingColor:M&&m._colorsTexture!==null,instancing:ee,instancingColor:ee&&m.instanceColor!==null,instancingMorph:ee&&m.morphTexture!==null,outputColorSpace:A===null?e.outputColorSpace:A.isXRRenderTarget===!0?A.texture.colorSpace:m1.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:N,matcap:te,envMap:P,envMapMode:P&&b.mapping,envMapPMREM:F,envMapMaxLod:F?Pe.length-1:null,envMapSize:F?Pe[0].width:null,aoMap:ne,lightMap:re,bumpMap:ie,normalMap:ae,displacementMap:oe,emissiveMap:se,normalMapObjectSpace:ae&&i.normalMapType===1,normalMapTangentSpace:ae&&i.normalMapType===0,packedNormalMap:ae&&i.normalMapType===0&&U3(i.normalMap.format),metalnessMap:ce,roughnessMap:le,anisotropy:ue,anisotropyMap:ve,clearcoat:de,clearcoatMap:ye,clearcoatNormalMap:be,clearcoatRoughnessMap:xe,diffuseRoughness:fe,diffuseRoughnessMap:Se,dispersion:pe,retroreflection:me,iridescence:he,iridescenceMap:I,iridescenceThicknessMap:Ce,sheen:ge,sheenColorMap:we,sheenRoughnessMap:Te,specularMap:L,specularColorMap:Ee,specularIntensityMap:R,transmission:_e,transmissionMap:z,thicknessMap:De,gradientMap:Oe,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:ke,alphaTest:Ae,alphaHash:je,combine:i.combine,mapUv:N&&p(i.map.channel),aoMapUv:ne&&p(i.aoMap.channel),lightMapUv:re&&p(i.lightMap.channel),bumpMapUv:ie&&p(i.bumpMap.channel),normalMapUv:ae&&p(i.normalMap.channel),displacementMapUv:oe&&p(i.displacementMap.channel),emissiveMapUv:se&&p(i.emissiveMap.channel),metalnessMapUv:ce&&p(i.metalnessMap.channel),roughnessMapUv:le&&p(i.roughnessMap.channel),anisotropyMapUv:ve&&p(i.anisotropyMap.channel),clearcoatMapUv:ye&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:be&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:xe&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:Se&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:I&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Ce&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:we&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:Te&&p(i.sheenRoughnessMap.channel),specularMapUv:L&&p(i.specularMap.channel),specularColorMapUv:Ee&&p(i.specularColorMap.channel),specularIntensityMapUv:R&&p(i.specularIntensityMap.channel),transmissionMapUv:z&&p(i.transmissionMap.channel),thicknessMapUv:De&&p(i.thicknessMap.channel),alphaMapUv:ke&&p(i.alphaMap.channel),vertexTangents:!!_.attributes.tangent&&(ae||ue),vertexNormals:!!_.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!_.attributes.color&&_.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!_.attributes.uv&&(N||ke),fog:!!g,useFog:i.fog===!0,fogExp2:!!g&&g.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||_.attributes.normal===void 0&&ae===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:j,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:_.attributes.position!==void 0,morphTargets:_.morphAttributes.position!==void 0,morphNormals:_.morphAttributes.normal!==void 0,morphColors:_.morphAttributes.color!==void 0,morphTargetsCount:w,morphTextureStride:T,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:Ne,decodeVideoTexture:N&&i.map.isVideoTexture===!0&&m1.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:se&&i.emissiveMap.isVideoTexture===!0&&m1.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:Me&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Me&&i.extensions.multiDraw===!0||M)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return Fe.vertexUv1s=c.has(1),Fe.vertexUv2s=c.has(2),Fe.vertexUv3s=c.has(3),c.clear(),Fe}function h(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(g(n,t),_(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function g(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function _(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function v(e){let t=f[e.type],n;if(t){let e=v2[t];n=ny.clone(e.uniforms)}else n=e.uniforms;return n}function y(t,n){let r=u.get(n);return r===void 0?(r=new z3(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function b(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function x(e){s.remove(e)}function S(){s.dispose()}return{getParameters:m,getProgramCacheKey:h,getUniforms:v,acquireProgram:y,releaseProgram:b,releaseShaderCache:x,programs:l,dispose:S}}function G3(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function K3(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function q3(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function J3(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||K3),r.length>1&&r.sort(t||q3),i.length>1&&i.sort(t||q3)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function Y3(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new J3,e.set(t,[i])):n>=r.length?(i=new J3,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function X3(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new X,color:new d0};break;case`SpotLight`:n={position:new X,direction:new X,color:new d0,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new X,color:new d0,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new X,skyColor:new d0,groundColor:new d0};break;case`RectAreaLight`:n={color:new d0,position:new X,halfWidth:new X,halfHeight:new X}}return e[t.id]=n,n}}}function Z3(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new o1};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new o1,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var Q3=0;function $3(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function e6(e){let t=new X3,n=Z3(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new X);let i=new X,a=new A1,o=new A1;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort($3);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=$.LTC_FLOAT_1,r.rectAreaLTC2=$.LTC_FLOAT_2):(r.rectAreaLTC1=$.LTC_HALF_1,r.rectAreaLTC2=$.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=Q3++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function t6(e){let t=new e6(e),n=[],r=[],i=[];function a(e){u.camera=e,n.length=0,r.length=0,i.length=0}function o(e){e.isLightProbeGrid?i.push(e):n.push(e)}function s(e){r.push(e)}function c(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)}function l(e){t.setupView(n,e)}let u={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:u,setupLights:c,setupLightsView:l,pushLight:o,pushShadow:s}}function n6(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new t6(e),t.set(n,[a])):r>=i.length?(a=new t6(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var r6=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,i6=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,a6=[new X(1,0,0),new X(-1,0,0),new X(0,1,0),new X(0,-1,0),new X(0,0,1),new X(0,0,-1)],o6=[new X(0,-1,0),new X(0,-1,0),new X(0,0,1),new X(0,0,-1),new X(0,-1,0),new X(0,-1,0)],s6=new A1,c6=new X,l6=new X;function u6(e,t,n){let r=new zv,i=new o1,a=new o1,o=new T1,s=new cy,c=new ly,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new ay({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new o1},radius:{value:4}},vertexShader:r6,fragmentShader:i6}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new cv;m.setAttribute(`position`,new q0(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new Mv(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(J(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){J(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){J(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new D1(i.x,i.y,{format:Rg,type:Tg,minFilter:hg,magFilter:hg,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new Wv(i.x,i.y,wg),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=Pg,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=fg,d.map.depthTexture.magFilter=fg}else l.isPointLight?(d.map=new D2(i.x),d.map.depthTexture=new Gv(i.x,Cg)):(d.map=new D1(i.x,i.y),d.map.depthTexture=new Wv(i.x,i.y,Cg)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=Pg,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=hg,d.map.depthTexture.magFilter=hg):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=fg,d.map.depthTexture.magFilter=fg);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let g=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);let _=d.camera.layers.mask&0xfffffffe?d.camera.layers:s.layers;for(let t=0;t<g;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),c6.setFromMatrixPosition(l.matrixWorld),e.position.copy(c6),l6.copy(e.position),l6.add(a6[t]),e.up.copy(o6[t]),e.lookAt(l6),e.updateMatrixWorld(),n.makeTranslation(-c6.x,-c6.y,-c6.z),s6.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(s6,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),b(n,s,i,l,_,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new D1(i.x,i.y,{format:Rg,type:Tg}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=y(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)b(l[e],i,a,o,s,c)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function d6(e,t){function n(){let t=!1,n=new T1,r=null,i=new T1(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?ce(e.DEPTH_TEST):le(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=q_[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?ce(e.STENCIL_TEST):le(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c={},l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new d0(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,ee=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),M=!1,N=0,te=e.getParameter(e.VERSION);te.indexOf(`WebGL`)===-1?te.indexOf(`OpenGL ES`)!==-1&&(N=parseFloat(/^OpenGL ES (\d)/.exec(te)[1]),M=N>=2):(N=parseFloat(/^WebGL (\d)/.exec(te)[1]),M=N>=1);let P=null,F={},ne=e.getParameter(e.SCISSOR_BOX),re=e.getParameter(e.VIEWPORT),ie=new T1().fromArray(ne),ae=new T1().fromArray(re);function oe(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let se={};se[e.TEXTURE_2D]=oe(e.TEXTURE_2D,e.TEXTURE_2D,1),se[e.TEXTURE_CUBE_MAP]=oe(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),se[e.TEXTURE_2D_ARRAY]=oe(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),se[e.TEXTURE_3D]=oe(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),ce(e.DEPTH_TEST),o.setFunc(3),_e(!1),ve(1),ce(e.CULL_FACE),he(0);function ce(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function le(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function ue(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function de(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function fe(t){return h!==t&&(e.useProgram(t),h=t,!0)}let pe={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};pe[103]=e.MIN,pe[104]=e.MAX;let me={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function he(t,n,r,i,a,o,s,c,l,u){if(t===0)g===!0&&(le(e.BLEND),g=!1);else if(g===!1&&(ce(e.BLEND),g=!0),t!==5){if(t!==_||u!==E){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:Y(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:Y(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:Y(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:Y(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,w.set(0,0,0),T=0,_=t,E=u}}else a||=n,o||=r,s||=i,(n!==v||a!==x)&&(e.blendEquationSeparate(pe[n],pe[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(me[r],me[i],me[o],me[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),_=t,E=!1}function ge(t,n){t.side===2?le(e.CULL_FACE):ce(e.CULL_FACE);let r=t.side===1;n&&(r=!r),_e(r),t.blending===1&&t.transparent===!1?he(0):he(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),be(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?ce(e.SAMPLE_ALPHA_TO_COVERAGE):le(e.SAMPLE_ALPHA_TO_COVERAGE)}function _e(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function ve(t){t===0?le(e.CULL_FACE):(ce(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function ye(t){t!==k&&(M&&e.lineWidth(t),k=t)}function be(t,n,r){t?(ce(e.POLYGON_OFFSET_FILL),(A!==n||j!==r)&&(A=n,j=r,o.getReversed()&&(n=-n,r=-r),e.polygonOffset(n,r))):le(e.POLYGON_OFFSET_FILL)}function xe(t){t?ce(e.SCISSOR_TEST):le(e.SCISSOR_TEST)}function Se(t){t===void 0&&(t=e.TEXTURE0+ee-1),P!==t&&(e.activeTexture(t),P=t)}function I(t,n,r){r===void 0&&(r=P===null?e.TEXTURE0+ee-1:P);let i=F[r];i===void 0&&(i={type:void 0,texture:void 0},F[r]=i),(i.type!==t||i.texture!==n)&&(P!==r&&(e.activeTexture(r),P=r),e.bindTexture(t,n||se[t]),i.type=t,i.texture=n)}function Ce(){let t=F[P];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function we(){try{e.compressedTexImage2D(...arguments)}catch(e){Y(`WebGLState:`,e)}}function Te(){try{e.compressedTexImage3D(...arguments)}catch(e){Y(`WebGLState:`,e)}}function L(){try{e.texSubImage2D(...arguments)}catch(e){Y(`WebGLState:`,e)}}function Ee(){try{e.texSubImage3D(...arguments)}catch(e){Y(`WebGLState:`,e)}}function R(){try{e.compressedTexSubImage2D(...arguments)}catch(e){Y(`WebGLState:`,e)}}function z(){try{e.compressedTexSubImage3D(...arguments)}catch(e){Y(`WebGLState:`,e)}}function De(){try{e.texStorage2D(...arguments)}catch(e){Y(`WebGLState:`,e)}}function Oe(){try{e.texStorage3D(...arguments)}catch(e){Y(`WebGLState:`,e)}}function ke(){try{e.texImage2D(...arguments)}catch(e){Y(`WebGLState:`,e)}}function Ae(){try{e.texImage3D(...arguments)}catch(e){Y(`WebGLState:`,e)}}function je(t){return d[t]===void 0?e.getParameter(t):d[t]}function Me(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function Ne(t){ie.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),ie.copy(t))}function Pe(t){ae.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ae.copy(t))}function Fe(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))}function Ie(t,n,r){let i=l.get(n).get(t);c[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),c[i]=r)}function Le(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},P=null,F={},f={},c={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new d0(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,ie.set(0,0,e.canvas.width,e.canvas.height),ae.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:ce,disable:le,bindFramebuffer:ue,drawBuffers:de,useProgram:fe,setBlending:he,setMaterial:ge,setFlipSided:_e,setCullFace:ve,setLineWidth:ye,setPolygonOffset:be,setScissorTest:xe,activeTexture:Se,bindTexture:I,unbindTexture:Ce,compressedTexImage2D:we,compressedTexImage3D:Te,texImage2D:ke,texImage3D:Ae,pixelStorei:Me,getParameter:je,updateUBOMapping:Fe,uniformBlockBinding:Ie,texStorage2D:De,texStorage3D:Oe,texSubImage2D:L,texSubImage3D:Ee,compressedTexSubImage2D:R,compressedTexSubImage3D:z,scissor:Ne,viewport:Pe,reset:Le}}function f6(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new o1,u=new WeakMap,d=new Set,f,p=new WeakMap,m=new Set,h=new FinalizationRegistry(e=>m.delete(e)),g=!1;try{g=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function _(e,t){return g?new OffscreenCanvas(e,t):B_(`canvas`)}function v(e,t,n){let r=1,i=be(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=_(n,a));let o=t?_(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),J(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&J(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function y(e){return e.generateMipmaps}function b(t){e.generateMipmap(t)}function x(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function S(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];J(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||J(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?N_:m1.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function C(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,J(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function w(e,t){return y(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function T(e){let t=new WeakRef(e);r.get(e).__ref=t,m.add(t),h.register(e,t,t)}function E(e){let t=r.get(e).__ref;t!==void 0&&(m.delete(t),h.unregister(t))}function D(e){k(e.target)}function O(e){A(e.target)}function k(e){e.removeEventListener(`dispose`,D),E(e),j(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function A(e){e.removeEventListener(`dispose`,O),E(e),M(e)}function j(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&ee(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function ee(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function M(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&k(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let N=0;function te(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function P(t,i){let a=r.get(t);if(t.isVideoTexture&&ve(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)J(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)J(`WebGLRenderer: Texture marked for update but image is incomplete`);else{le(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function F(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?ue(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let ne={[lg]:e.REPEAT,[ug]:e.CLAMP_TO_EDGE,[dg]:e.MIRRORED_REPEAT},re={[fg]:e.NEAREST,[pg]:e.NEAREST_MIPMAP_NEAREST,[mg]:e.NEAREST_MIPMAP_LINEAR,[hg]:e.LINEAR,[gg]:e.LINEAR_MIPMAP_NEAREST,[_g]:e.LINEAR_MIPMAP_LINEAR},ie={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ae(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&J(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,ne[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,ne[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,ne[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,re[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,re[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,ie[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function oe(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,D),T(n));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=te(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&ee(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function se(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ce(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=se(n.start,r.width,4),c=se(t.start,r.width,4);n.start<=i+1&&a===c&&se(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function le(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=oe(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=m1.getPrimaries(m1.workingColorSpace),r=o.colorSpace===``?null:m1.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=v(o.image,!1,i.maxTextureSize);t=ye(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=S(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);ae(c,o);let h,g=o.mipmaps,_=o.isVideoTexture!==!0,x=f.__version===void 0||l===!0,T=u.dataReady,E=w(o,t);if(o.isDepthTexture)m=C(o.format===Fg,o.type),x&&(_?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture){if(g.length>0){_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else _?(x&&n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height),T&&ce(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){_&&x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,g[0].width,g[0].height,t.depth);for(let i=0,a=g.length;i<a;i++)if(h=g[i],o.format!==1023){if(r!==null){if(_){if(T){if(o.layerUpdates.size>0){let t=m2(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else J(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?T&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],o.format===1023?_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?J(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?T&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(_){if(x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,t.width,t.height,t.depth),T){if(o.layerUpdates.size>0){let i=m2(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data)}else if(o.isData3DTexture)_?(x&&n.texStorage3D(e.TEXTURE_3D,E,m,t.width,t.height,t.depth),T&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(x){if(_)n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<E;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&x){let t=be(g[0]);n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height)}for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(_){if(x){let r=be(t);n.texStorage2D(e.TEXTURE_2D,E,m,r.width,r.height)}T&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);y(o)&&o.mipmapsAutoUpdate===!0&&b(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function ue(t,o,s){if(o.image.length!==6)return;let c=oe(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=m1.getPrimaries(m1.workingColorSpace),r=o.colorSpace===``?null:m1.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=v(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=ye(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),x=S(o.internalFormat,g,_,o.normalized,o.colorSpace),T=o.isVideoTexture!==!0,E=u.__version===void 0||c===!0,D=l.dataReady,O=w(o,h);ae(e.TEXTURE_CUBE_MAP,o);let k;if(o.isDepthTexture){if(x=C(o.format===Fg,o.type),E){if(T)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,x,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,h.width,h.height,0,g,_,null)}}else if(f){T&&E&&n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,h.width,h.height);for(let t=0;t<6;t++){k=m[t].mipmaps;for(let r=0;r<k.length;r++){let i=k[r];o.format===1023?T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,g,_,i.data):g===null?J(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):T?D&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,i.data)}}}else{if(k=o.mipmaps,T&&E){k.length>0&&O++;let t=be(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,t.width,t.height)}for(let t=0;t<6;t++)if(p){T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<k.length;r++){let i=k[r].image[t].image;T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,i.width,i.height,0,g,_,i.data)}}else{T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,g,_,m[t]);for(let r=0;r<k.length;r++){let i=k[r];T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,g,_,i.image[t])}}}y(o)&&o.mipmapsAutoUpdate===!0&&b(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function de(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=S(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),_e(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,ge(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function fe(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=C(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;_e(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ge(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ge(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=S(o.internalFormat,c,l,o.normalized,o.colorSpace);_e(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ge(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ge(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function pe(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?F(i.depthTexture,0):P(i.depthTexture,0);let u=c.__webglTexture,d=ge(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)_e(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)_e(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function me(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)pe(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?pe(i.__webglFramebuffer[0],t,0):pe(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),fe(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),fe(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let he=[];function ge(e){return Math.min(i.maxSamples,e.samples)}function _e(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function ve(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}function ye(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(m1.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&J(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):Y(`WebGLTextures: Unsupported texture color space:`,n)),t}function be(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=function(){let e=N;return e>=i.maxTextures&&J(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),N+=1,e},this.resetTextureUnits=function(){N=0},this.getTextureUnits=function(){return N},this.setTextureUnits=function(e){N=e},this.setTexture2D=P,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?le(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?le(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=F,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&de(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&me(t)},this.setupRenderTarget=function(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,O),T(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&_e(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=S(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=ge(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),fe(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),ae(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)de(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else de(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);y(i)?b(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),ae(c,a),de(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),y(a)&&b(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),ae(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)de(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else de(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);y(i)?b(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&me(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(y(a)&&a.mipmapsAutoUpdate===!0){let t=x(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),b(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(_e(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(he.length=0,he.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&he.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,he))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=me,this.setupFrameBufferTexture=de,this.useMultisampledRTT=_e,this.dispose=function(){for(let e of m){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?A(t):k(t))}m.clear(),d.clear()}}function p6(e,t){function n(n,r=``){let i,a=m1.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var m6=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,h6=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,g6=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new Kv(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new ay({vertexShader:m6,fragmentShader:h6,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Mv(new Yv(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},_6=class extends J_{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new g6,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new o1,C=null,w=null,T=new Uy;T.viewport=new T1;let E=new Uy;E.viewport=new T1;let D=[T,E],O=new Zy,k=null,A=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new o0,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new o0,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new o0,b[e]=t),t.getHandSpace()};function j(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function ee(){r.removeEventListener(`select`,j),r.removeEventListener(`selectstart`,j),r.removeEventListener(`selectend`,j),r.removeEventListener(`squeeze`,j),r.removeEventListener(`squeezestart`,j),r.removeEventListener(`squeezeend`,j),r.removeEventListener(`end`,ee),r.removeEventListener(`inputsourceschange`,M);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}k=null,A=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,ne.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),w!==null){let e=w.camera;e.fov=w.fov,e.zoom=w.zoom,e.updateProjectionMatrix(),w=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&J(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&J(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,j),r.addEventListener(`selectstart`,j),r.addEventListener(`selectend`,j),r.addEventListener(`squeeze`,j),r.addEventListener(`squeezestart`,j),r.addEventListener(`squeezeend`,j),r.addEventListener(`end`,ee),r.addEventListener(`inputsourceschange`,M),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?Fg:Pg,a=_.stencil?Og:Cg);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new D1(d.textureWidth,d.textureHeight,{format:Ng,type:vg,depthTexture:new Wv(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new D1(f.framebufferWidth,f.framebufferHeight,{format:Ng,type:vg,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),ne.setContext(r),ne.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function M(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}function N(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),O.near=E.near=T.near=t,O.far=E.far=T.far=n,(k!==O.near||A!==O.far)&&(r.updateRenderState({depthNear:O.near,depthFar:O.far}),k=O.near,A=O.far),O.layers.mask=e.layers.mask|6,T.layers.mask=O.layers.mask&-5,E.layers.mask=O.layers.mask&-3;let i=e.parent,a=O.cameras;N(O,i);for(let e=0;e<a.length;e++)N(a[e],i);O.projectionMatrix.copy(T.projectionMatrix),O.projectionMatrixInverse.copy(T.projectionMatrixInverse),w===null&&e.isPerspectiveCamera&&(w={camera:e,fov:e.fov,zoom:e.zoom}),te(e,O,i)};function te(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=Z_*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return O},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(O)},this.getCameraTexture=function(e){return g[e]};let P=null;function F(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==O.cameras.length&&(O.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=D[n];o===void 0&&(o=new Uy,o.layers.enable(n),o.viewport=new T1,D[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(O.matrix.copy(o.matrix),O.matrix.decompose(O.position,O.quaternion,O.scale)),i===!0&&O.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new Kv,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}P&&P(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}let ne=new g2;ne.setAnimationLoop(F),this.setAnimationLoop=function(e){P=e},this.dispose=function(){}}},v6=new A1,y6=new Z;y6.set(-1,0,0,0,1,0,0,0,1);function b6(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,ty(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(v6.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(y6),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function x6(e,t,n,r){let i={},a={};function o(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])}function s(e,n){let o=i[e.id];o===void 0&&(m(e),o=c(e),i[e.id]=o,e.addEventListener(`dispose`,g));let s=n.program;r.updateUBOMapping(e,s);let u=t.render.frame;a[e.id]!==u&&(l(e),a[e.id]=u)}function c(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}function l(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)u(t[n],e,n,a);else u(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function u(t,n,r,i){if(f(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=h(i,!0);d(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else d(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function d(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function f(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)p(i[n],e,n)===!0&&(t=!0);return t}return p(i,r,a)}function p(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function m(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=h(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function h(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?J(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):J(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function g(t){let n=t.target;n.removeEventListener(`dispose`,g),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function _(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}return{bind:o,update:s,dispose:_}}var S6=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),C6=null;function w6(){return C6===null&&(C6=new Fv(S6,16,16,Rg,Tg),C6.name=`DFG_LUT`,C6.minFilter=hg,C6.magFilter=hg,C6.wrapS=ug,C6.wrapT=ug,C6.generateMipmaps=!1,C6.needsUpdate=!0),C6}var T6=class{constructor(e={}){let{canvas:t=V_(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=vg}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([Bg,zg,Lg]),g=new Set([vg,Cg,xg,Og,Eg,Dg]),_=new Uint32Array(4),v=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[]},b=null,x=null,S=[],C=[],w=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,E=!1,D=null,O=null,k=null,A=null;this._outputColorSpace=j_;let j=0,ee=0,M=null,N=-1,te=null,P=new T1,F=new T1,ne=null,re=new d0(0),ie=0,ae=t.width,oe=t.height,se=1,ce=null,le=null,ue=new T1(0,0,ae,oe),de=new T1(0,0,ae,oe),fe=!1,pe=new zv,me=new Vv,he=!1,ge=!1,_e=new A1,ve=new X,ye=new T1,be={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},xe=!1;function Se(){return M===null?se:1}let I=n;function Ce(e,n){return t.getContext(e,n)}let we,Te,L,Ee,R,z,De,Oe,ke,Ae,je,Me,Ne,Pe,Fe,Ie,Le,Re,ze,Be,Ve,He,Ue;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,Ke,!1),t.addEventListener(`webglcontextrestored`,qe,!1),t.addEventListener(`webglcontextcreationerror`,Je,!1),I===null){let t=`webgl2`;if(I=Ce(t,e),I===null)throw Ce(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}We()}catch(e){throw t.removeEventListener(`webglcontextlost`,Ke,!1),t.removeEventListener(`webglcontextrestored`,qe,!1),t.removeEventListener(`webglcontextcreationerror`,Je,!1),Y(`WebGLRenderer: `+e.message),e}function We(){we=new G2(I),we.init(),Ve=new p6(I,we),Te=new T2(I,we,e,Ve),L=new d6(I,we),Te.reversedDepthBuffer&&d&&L.buffers.depth.setReversed(!0),O=I.createFramebuffer(),k=I.createFramebuffer(),A=I.createFramebuffer(),Ee=new J2(I),R=new G3,z=new f6(I,we,L,R,Te,Ve,Ee),De=new W2(T),Oe=new _2(I),He=new C2(I,Oe),ke=new K2(I,Oe,Ee,He),Ae=new X2(I,ke,Oe,He,Ee),Re=new Y2(I,Te,z),Fe=new E2(R),je=new W3(T,De,we,Te,He,Fe),Me=new b6(T,R),Ne=new Y3,Pe=new n6(we),Le=new S2(T,De,L,Ae,p,s),Ie=new u6(T,Ae,Te),Ue=new x6(I,Ee,Te,L),ze=new w2(I,we,Ee),Be=new q2(I,we,Ee),Ee.programs=je.programs,T.capabilities=Te,T.extensions=we,T.properties=R,T.renderLists=Ne,T.shadowMap=Ie,T.state=L,T.info=Ee}m!==1009&&(w=new Q2(m,t.width,t.height,o,r,i));let Ge=new _6(T,I);this.xr=Ge,this.getContext=function(){return I},this.getContextAttributes=function(){return I.getContextAttributes()},this.forceContextLoss=function(){let e=we.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=we.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return se},this.setPixelRatio=function(e){e!==void 0&&(se=e,this.setSize(ae,oe,!1))},this.getSize=function(e){return e.set(ae,oe)},this.setSize=function(e,n,r=!0){Ge.isPresenting?J(`WebGLRenderer: Can't change size while VR device is presenting.`):(ae=e,oe=n,t.width=Math.floor(e*se),t.height=Math.floor(n*se),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(ae*se,oe*se).floor()},this.setDrawingBufferSize=function(e,n,r){ae=e,oe=n,se=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009)Y(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){J(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}w.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(P)},this.getViewport=function(e){return e.copy(ue)},this.setViewport=function(e,t,n,r){e.isVector4?ue.set(e.x,e.y,e.z,e.w):ue.set(e,t,n,r),L.viewport(P.copy(ue).multiplyScalar(Se()).round())},this.getScissor=function(e){return e.copy(de)},this.setScissor=function(e,t,n,r){e.isVector4?de.set(e.x,e.y,e.z,e.w):de.set(e,t,n,r),L.scissor(F.copy(de).multiplyScalar(Se()).round())},this.getScissorTest=function(){return fe},this.setScissorTest=function(e){L.setScissorTest(fe=e)},this.setOpaqueSort=function(e){ce=e},this.setTransparentSort=function(e){le=e},this.getClearColor=function(e){return e.copy(Le.getClearColor())},this.setClearColor=function(){Le.setClearColor(...arguments)},this.getClearAlpha=function(){return Le.getClearAlpha()},this.setClearAlpha=function(){Le.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(M!==null){let t=M.texture.format;e=h.has(t)}if(e){let e=M.texture.type,t=g.has(e),n=Le.getClearColor(),r=Le.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,I.clearBufferuiv(I.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,I.clearBufferiv(I.COLOR,0,v))}else r|=I.COLOR_BUFFER_BIT}t&&(r|=I.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=I.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&I.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),D=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,Ke,!1),t.removeEventListener(`webglcontextrestored`,qe,!1),t.removeEventListener(`webglcontextcreationerror`,Je,!1),Le.dispose(),Ne.dispose(),Pe.dispose(),z.dispose(),R.dispose(),De.dispose(),Ae.dispose(),ke.dispose(),He.dispose(),Ue.dispose(),je.dispose(),Ge.dispose(),Ge.removeEventListener(`sessionstart`,tt),Ge.removeEventListener(`sessionend`,nt),rt.stop()};function Ke(e){e.preventDefault(),U_(`WebGLRenderer: Context Lost.`),E=!0}function qe(){U_(`WebGLRenderer: Context Restored.`),E=!1;let e=Ee.autoReset,t=Ie.enabled,n=Ie.autoUpdate,r=Ie.needsUpdate,i=Ie.type;We(),Ee.autoReset=e,Ie.enabled=t,Ie.autoUpdate=n,Ie.needsUpdate=r,Ie.type=i}function Je(e){Y(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function Ye(e){let t=e.target;t.removeEventListener(`dispose`,Ye),Xe(t)}function Xe(e){Ze(e),R.remove(e)}function Ze(e){let t=R.get(e).programs;t!==void 0&&(t.forEach(function(e){je.releaseProgram(e)}),e.isShaderMaterial&&je.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=be);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=mt(e,t,n,r,i);L.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=ke.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;He.setup(i,r,s,n,c);let h,g=ze;if(c!==null&&(h=Oe.get(c),g=Be,g.setIndex(h)),i.isMesh)r.wireframe===!0?(L.setLineWidth(r.wireframeLinewidth*Se()),g.setMode(I.LINES)):g.setMode(I.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),L.setLineWidth(e*Se()),i.isLineSegments?g.setMode(I.LINES):i.isLineLoop?g.setMode(I.LINE_LOOP):g.setMode(I.LINE_STRIP)}else i.isPoints?g.setMode(I.POINTS):i.isSprite&&g.setMode(I.TRIANGLES);if(i.isBatchedMesh){if(we.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?Oe.get(c).bytesPerElement:1,o=R.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(I,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function Qe(e,t,n,r){D!==null&&e.isNodeMaterial&&D.setObject(r,e),he===!0&&Fe.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,ut(e,t,r),e.side=0,e.needsUpdate=!0,ut(e,t,r),e.side=2):ut(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),D!==null&&D.renderStart(e,t,n),x=Pe.get(n),x.init(t),C.push(x),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),x.setupLights(),D!==null&&D.updateLights(x.state.lightsArray),ge=this.localClippingEnabled,he=Fe.init(this.clippingPlanes,ge),he===!0&&Fe.setGlobalState(this.clippingPlanes,t),D!==null&&Ie.render(x.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];Qe(o,n,t,e),r.add(o)}else Qe(i,n,t,e),r.add(i)}}),x=C.pop(),D!==null&&D.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=R.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}we.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let $e=null;function et(e){$e&&$e(e)}function tt(){rt.stop()}function nt(){rt.start()}let rt=new g2;rt.setAnimationLoop(et),typeof self<`u`&&rt.setContext(self),this.setAnimationLoop=function(e){$e=e,Ge.setAnimationLoop(e),e===null?rt.stop():rt.start()},Ge.addEventListener(`sessionstart`,tt),Ge.addEventListener(`sessionend`,nt),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){Y(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(E===!0)return;D!==null&&D.renderStart(e,t);let n=Ge.enabled===!0&&Ge.isPresenting===!0,r=w!==null&&(M===null||n)&&w.begin(T,M);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),Ge.enabled===!0&&Ge.isPresenting===!0&&(w===null||w.isCompositing()===!1)&&(Ge.cameraAutoUpdate===!0&&Ge.updateCamera(t),t=Ge.getCamera()),e.isScene===!0&&e.onBeforeRender(T,e,t,M),x=Pe.get(e,C.length),x.init(t),x.state.textureUnits=z.getTextureUnits(),C.push(x),_e.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?me.setFromArrayCamera(t):pe.setFromProjectionMatrix(_e,L_,t.reversedDepth),ge=this.localClippingEnabled,he=Fe.init(this.clippingPlanes,ge),b=Ne.get(e,S.length),b.init(),S.push(b),this.info.render.frame++,Ge.enabled===!0&&Ge.isPresenting===!0){let e=T.xr.getDepthSensingMesh();e!==null&&it(e,t,-1/0,T.sortObjects)}it(e,t,0,T.sortObjects),b.finish(),D!==null&&D.updateLights(x.state.lightsArray),T.sortObjects===!0&&b.sort(ce,le),xe=Ge.enabled===!1||Ge.isPresenting===!1||Ge.hasDepthSensing()===!1,xe&&Le.addToRenderList(b,e),this.info.autoReset===!0&&this.info.reset(),he===!0&&Fe.beginShadows();let i=x.state.shadowsArray;if(Ie.render(i,e,t),he===!0&&Fe.endShadows(),(r&&w.hasRenderPass())===!1){let n=b.opaque,r=b.transmissive;if(x.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)ot(n,r,e,i[t]);xe&&Le.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];at(b,e,n,n.viewport)}}else r.length>0&&ot(n,r,e,t),xe&&Le.render(e),at(b,e,t)}M!==null&&ee===0&&(z.updateMultisampleRenderTarget(M),z.updateRenderTargetMipmap(M)),r&&w.end(T),e.isScene===!0&&e.onAfterRender(T,e,t),He.resetDefaultState(),N=-1,te=null,C.pop(),C.length>0?(x=C[C.length-1],z.setTextureUnits(x.state.textureUnits),he===!0&&Fe.setGlobalState(T.clippingPlanes,x.state.camera)):x=null,S.pop(),b=S.length>0?S[S.length-1]:null,D!==null&&D.renderEnd()};function it(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)x.pushLight(e),e.castShadow&&x.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?me:pe;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&ye.setFromMatrixPosition(e.matrixWorld).applyMatrix4(_e);let i=Ae.update(e),a=e.material;a.visible&&b.push(e,i,a,n,ye.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?me:pe;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=Ae.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),ye.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),ye.copy(e.boundingSphere.center)),ye.applyMatrix4(e.matrixWorld).applyMatrix4(_e)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&b.push(e,i,c,n,ye.z,s,t)}}else a.visible&&b.push(e,i,a,n,ye.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)it(i[e],t,n,r)}function at(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;x.setupLightsView(n),he===!0&&Fe.setGlobalState(T.clippingPlanes,n),r&&L.viewport(P.copy(r)),i.length>0&&st(i,t,n),a.length>0&&st(a,t,n),o.length>0&&st(o,t,n),L.buffers.depth.setTest(!0),L.buffers.depth.setMask(!0),L.buffers.color.setMask(!0),L.setPolygonOffset(!1)}function ot(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[r.id]===void 0){let e=we.has(`EXT_color_buffer_half_float`)||we.has(`EXT_color_buffer_float`);x.state.transmissionRenderTarget[r.id]=new D1(1,1,{generateMipmaps:!0,type:e?Tg:vg,minFilter:_g,samples:Math.max(4,Te.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:m1.workingColorSpace})}let a=x.state.transmissionRenderTarget[r.id],o=r.viewport||P;a.setSize(o.z*T.transmissionResolutionScale,o.w*T.transmissionResolutionScale);let s=T.getRenderTarget(),c=T.getActiveCubeFace(),l=T.getActiveMipmapLevel();T.setRenderTarget(a),T.getClearColor(re),ie=T.getClearAlpha(),ie<1&&T.setClearColor(0xffffff,.5),T.clear(),xe&&Le.render(n);let u=T.toneMapping;T.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),x.setupLightsView(r),he===!0&&Fe.setGlobalState(T.clippingPlanes,r),st(e,n,r),z.updateMultisampleRenderTarget(a),z.updateRenderTargetMipmap(a),we.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,ct(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(z.updateMultisampleRenderTarget(a),z.updateRenderTargetMipmap(a))}T.setRenderTarget(s,c,l),T.setClearColor(re,ie),d!==void 0&&(r.viewport=d),T.toneMapping=u}function st(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&ct(o,t,n,s,l,c)}}function ct(e,t,n,r,i,a){D!==null&&i.isNodeMaterial&&D.setObject(e,i),e.onBeforeRender(T,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(T,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=2):T.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(T,t,n,r,i,a)}function lt(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function ut(e,t,n){t.isScene!==!0&&(t=be);let r=R.get(e),i=x.state.lights,a=x.state.shadowsArray,o=i.state.version,s=je.getParameters(e,i.state,a,t,n,x.state.lightProbeGridArray),c=je.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=De.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,Ye),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return pt(e,s),d}else s.uniforms=je.getUniforms(e),D!==null&&e.isNodeMaterial&&D.build(e,n,s),e.onBeforeCompile(s,T),d=je.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Fe.uniform),pt(e,s),r.needsLights=gt(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=lt(x.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function dt(e,t,n,r,i){let a=R.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=ut(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function ft(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=s3.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function pt(e,t){let n=R.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function mt(e,t,n,r,i){t.isScene!==!0&&(t=be),z.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=M===null?T.outputColorSpace:M.isXRRenderTarget===!0?M.texture.colorSpace:m1.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=De.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(M===null||M.isXRRenderTarget===!0)&&(h=T.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=R.get(r),b=x.state.lights;if(he===!0&&(ge===!0||e!==te)){let t=e===te&&r.id===N;Fe.setState(r,e,t)}let S=!1,C=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==b.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?S=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==Fe.numPlanes||v.numIntersection!==Fe.numIntersection)?S=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===lt(x.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(C=!0):S=!0:S=!0:(S=!0,v.__version=r.version);let w=v.currentProgram;(S===!0||C===!0)&&(w=C===!0?dt(r,t,i,s,h):ut(r,t,i),D&&r.isNodeMaterial&&D.onUpdateProgram(r,w,v));let E=!1,O=!1,k=!1,A=w.getUniforms(),j=v.uniforms;if(L.useProgram(w.program)&&(E=!0,O=!0,k=!0),r.id!==N&&(N=r.id,O=!0),E||te!==e){L.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),A.setValue(I,`projectionMatrix`,e.projectionMatrix),A.setValue(I,`viewMatrix`,e.matrixWorldInverse);let t=A.map.cameraPosition;t!==void 0&&t.setValue(I,ve.setFromMatrixPosition(e.matrixWorld)),Te.logarithmicDepthBuffer&&A.setValue(I,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&A.setValue(I,`isOrthographic`,e.isOrthographicCamera===!0),te!==e&&(te=e,O=!0,k=!0)}if(v.needsLights&&(b.state.sunShadowMap.length>0&&A.setValue(I,`sunShadowMap`,b.state.sunShadowMap,z),b.state.directionalShadowMap.length>0&&A.setValue(I,`directionalShadowMap`,b.state.directionalShadowMap,z),b.state.spotShadowMap.length>0&&A.setValue(I,`spotShadowMap`,b.state.spotShadowMap,z),b.state.pointShadowMap.length>0&&A.setValue(I,`pointShadowMap`,b.state.pointShadowMap,z)),i.isSkinnedMesh){A.setOptional(I,i,`bindMatrix`),A.setOptional(I,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),A.setValue(I,`boneTexture`,e.boneTexture,z))}i.isBatchedMesh&&(A.setOptional(I,i,`batchingTexture`),A.setValue(I,`batchingTexture`,i._matricesTexture,z),A.setOptional(I,i,`batchingIdTexture`),A.setValue(I,`batchingIdTexture`,i._indirectTexture,z),A.setOptional(I,i,`batchingColorTexture`),i._colorsTexture!==null&&A.setValue(I,`batchingColorTexture`,i._colorsTexture,z));let ee=n.morphAttributes;if((ee.position!==void 0||ee.normal!==void 0||ee.color!==void 0)&&Re.update(i,n,w),(O||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,A.setValue(I,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(j.envMapIntensity.value=t.environmentIntensity),j.dfgLUT!==void 0&&(j.dfgLUT.value=w6()),O){if(A.setValue(I,`toneMappingExposure`,T.toneMappingExposure),v.needsLights&&ht(j,k),a&&r.fog===!0&&Me.refreshFogUniforms(j,a),Me.refreshMaterialUniforms(j,r,se,oe,x.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=y,t=0;for(let n of x.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;j.probesSH.value=e.textures,j.probesMin.value=e.min,j.probesMax.value=e.max,j.probesResolution.value=e.resolution}s3.upload(I,ft(v),j,z)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(s3.upload(I,ft(v),j,z),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&A.setValue(I,`center`,i.center),A.setValue(I,`modelViewMatrix`,i.modelViewMatrix),A.setValue(I,`normalMatrix`,i.normalMatrix),A.setValue(I,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];Ue.update(n,w),Ue.bind(n,w)}}return w}function ht(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function gt(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return ee},this.getRenderTarget=function(){return M},this.setRenderTargetTextures=function(e,t,n){let r=R.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),R.get(e.texture).__webglTexture=t,R.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=R.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){M=e,j=t,ee=n;let r=null,i=!1,a=!1;if(e){let o=R.get(e);if(o.__useDefaultFramebuffer!==void 0){L.bindFramebuffer(I.FRAMEBUFFER,o.__webglFramebuffer),P.copy(e.viewport),F.copy(e.scissor),ne=e.scissorTest,L.viewport(P),L.scissor(F),L.setScissorTest(ne),N=-1;return}if(o.__webglFramebuffer===void 0)z.setupRenderTarget(e);else if(o.__hasExternalTextures)z.rebindTextures(e,R.get(e.texture).__webglTexture,R.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&R.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);z.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=R.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&z.useMultisampledRTT(e)===!1?R.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,P.copy(e.viewport),F.copy(e.scissor),ne=e.scissorTest}else P.copy(ue).multiplyScalar(se).floor(),F.copy(de).multiplyScalar(se).floor(),ne=fe;if(n!==0&&(r=O),L.bindFramebuffer(I.FRAMEBUFFER,r)&&L.drawBuffers(e,r),L.viewport(P),L.scissor(F),L.setScissorTest(ne),i){let r=R.get(e.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=R.get(e.textures[t]);I.framebufferTextureLayer(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=R.get(e.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,t.__webglTexture,n)}N=-1};function _t(e){let t=R.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=Te.textureFormatReadable(e.format),t.__typeReadable=Te.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){Y(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=R.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){L.bindFramebuffer(I.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+s);let u=_t(o);if(u.__formatReadable===!1){Y(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){Y(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&I.readPixels(t,n,r,i,Ve.convert(c),Ve.convert(l),a)}finally{let e=M===null?null:R.get(M).__webglFramebuffer;L.bindFramebuffer(I.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=R.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){L.bindFramebuffer(I.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+s);let d=_t(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=I.createBuffer();I.bindBuffer(I.PIXEL_PACK_BUFFER,f),I.bufferData(I.PIXEL_PACK_BUFFER,a.byteLength,I.STREAM_READ),I.readPixels(t,n,r,i,Ve.convert(l),Ve.convert(u),0),I.bindBuffer(I.PIXEL_PACK_BUFFER,null);let p=M===null?null:R.get(M).__webglFramebuffer;L.bindFramebuffer(I.FRAMEBUFFER,p);let m=I.fenceSync(I.SYNC_GPU_COMMANDS_COMPLETE,0);return I.flush(),await K_(I,m,4),I.bindBuffer(I.PIXEL_PACK_BUFFER,f),I.getBufferSubData(I.PIXEL_PACK_BUFFER,0,a),I.bindBuffer(I.PIXEL_PACK_BUFFER,null),I.deleteBuffer(f),I.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;z.setTexture2D(e,0),I.copyTexSubImage2D(I.TEXTURE_2D,n,0,0,o,s,i,a),L.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=Ve.convert(t.format),_=Ve.convert(t.type),v;t.isData3DTexture?(z.setTexture3D(t,0),v=I.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(z.setTexture2DArray(t,0),v=I.TEXTURE_2D_ARRAY):(z.setTexture2D(t,0),v=I.TEXTURE_2D),L.activeTexture(I.TEXTURE0),L.pixelStorei(I.UNPACK_FLIP_Y_WEBGL,t.flipY),L.pixelStorei(I.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),L.pixelStorei(I.UNPACK_ALIGNMENT,t.unpackAlignment);let y=L.getParameter(I.UNPACK_ROW_LENGTH),b=L.getParameter(I.UNPACK_IMAGE_HEIGHT),x=L.getParameter(I.UNPACK_SKIP_PIXELS),S=L.getParameter(I.UNPACK_SKIP_ROWS),C=L.getParameter(I.UNPACK_SKIP_IMAGES);L.pixelStorei(I.UNPACK_ROW_LENGTH,h.width),L.pixelStorei(I.UNPACK_IMAGE_HEIGHT,h.height),L.pixelStorei(I.UNPACK_SKIP_PIXELS,l),L.pixelStorei(I.UNPACK_SKIP_ROWS,u),L.pixelStorei(I.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=R.get(e),r=R.get(t),h=R.get(n.__renderTarget),g=R.get(r.__renderTarget);L.bindFramebuffer(I.READ_FRAMEBUFFER,h.__webglFramebuffer),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,R.get(e).__webglTexture,i,d+n),I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,R.get(t).__webglTexture,a,m+n)),I.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,I.DEPTH_BUFFER_BIT,I.NEAREST);L.bindFramebuffer(I.READ_FRAMEBUFFER,null),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||R.has(e)){let n=R.get(e),r=R.get(t);L.bindFramebuffer(I.READ_FRAMEBUFFER,k),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,A);for(let e=0;e<c;e++)w?I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):I.framebufferTexture2D(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,n.__webglTexture,i),T?I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):I.framebufferTexture2D(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,r.__webglTexture,a),i===0?T?I.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):I.copyTexSubImage2D(v,a,f,p,l,u,o,s):I.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,I.COLOR_BUFFER_BIT,I.NEAREST);L.bindFramebuffer(I.READ_FRAMEBUFFER,null),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?I.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?I.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):I.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?I.texSubImage2D(I.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?I.compressedTexSubImage2D(I.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):I.texSubImage2D(I.TEXTURE_2D,a,f,p,o,s,g,_,h);L.pixelStorei(I.UNPACK_ROW_LENGTH,y),L.pixelStorei(I.UNPACK_IMAGE_HEIGHT,b),L.pixelStorei(I.UNPACK_SKIP_PIXELS,x),L.pixelStorei(I.UNPACK_SKIP_ROWS,S),L.pixelStorei(I.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&I.generateMipmap(v),L.unbindTexture()},this.initRenderTarget=function(e){R.get(e).__webglFramebuffer===void 0&&z.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?z.setTextureCube(e,0):e.isData3DTexture?z.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?z.setTexture2DArray(e,0):z.setTexture2D(e,0),L.unbindTexture()},this.resetState=function(){j=0,ee=0,M=null,L.reset(),He.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return L_}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=m1._getDrawingBufferColorSpace(e),t.unpackColorSpace=m1._getUnpackColorSpace()}},E6=1.6,D6=1.8,O6=1.45,k6=.0025,A6=(e,t,n)=>Math.min(n,Math.max(t,e));function j6(e,t){return{x:e.x,y:E6+t.y,z:e.z,yaw:e.yaw+t.yaw,pitch:A6(e.pitch+t.pitch,-1.45,O6),roll:t.roll}}function M6(e){let t=Math.PI*2;return e-t*Math.floor((e+Math.PI)/t)}function N6(e,t,n,r=k6){return{...e,yaw:M6(e.yaw-t*r),pitch:A6(e.pitch-n*r,-1.45,O6)}}function P6(e,t,n){let r=n.radius,i=n.room,a=A6(e,i.minX+r,i.maxX-r),o=A6(t,i.minZ+r,i.maxZ-r);for(let e of n.obstacles){let t=e.minX-r,n=e.maxX+r,s=e.minZ-r,c=e.maxZ+r;if(a<=t||a>=n||o<=s||o>=c)continue;let l=(e,t,n)=>e>=t+r&&e<=n-r,u=[{d:a-t,x:t,z:o},{d:n-a,x:n,z:o},{d:o-s,x:a,z:s},{d:c-o,x:a,z:c}].filter(e=>l(e.x,i.minX,i.maxX)&&l(e.z,i.minZ,i.maxZ));if(u.length===0)continue;let d=u.reduce((e,t)=>t.d<e.d?t:e);a=d.x,o=d.z}return{x:A6(a,i.minX+r,i.maxX-r),z:A6(o,i.minZ+r,i.maxZ-r)}}function F6(e,t,n,r,i=D6){let a=Math.hypot(t.forward,t.strafe);if(a===0||n<=0)return e;let o=i*n/1e3,s=t.forward/a,c=t.strafe/a,l=Math.sin(e.yaw),u=Math.cos(e.yaw),d=(-l*s+u*c)*o,f=(-u*s-l*c)*o,p=Math.max(1,Math.ceil(o/(r.radius/2))),m=e.x,h=e.z;for(let e=0;e<p;e++){let e=P6(m+d/p,h+f/p,r);m=e.x,h=e.z}return{...e,x:m,z:h}}function I6(e){try{let t=e.getContext(`webgl2`,{antialias:!0,alpha:!1,powerPreference:`high-performance`});return t===null||t.isContextLost?.()===!0?null:t}catch{return null}}var L6={set:(e,t)=>globalThis.setTimeout(e,t),clear:e=>globalThis.clearTimeout(e)};function R6(e,t){let n=t.timers??L6,r=t.graceMs??3e3,i=new AbortController,a=`ok`,o=null,s=()=>{o!==null&&n.clear(o),o=null};return e.addEventListener(`webglcontextlost`,e=>{a!==`gaveUp`&&(e.preventDefault(),a!==`lost`&&(a=`lost`,o=n.set(()=>{o=null,a=`gaveUp`,i.abort(),t.onGaveUp()},r),t.onLost()))},{signal:i.signal}),e.addEventListener(`webglcontextrestored`,()=>{a===`lost`&&(s(),a=`ok`,t.onRestored())},{signal:i.signal}),{get state(){return a},dispose(){s(),i.abort()}}}var z6=Object.freeze({minX:-3,maxX:3,minZ:-3,maxZ:3,height:2.8}),B6=.3,V6=2.5,H6=35*Math.PI/180;function U6(e,t,n){let r=n.x-e,i=n.z-t;return{x:e,z:t,yaw:Math.atan2(-r,-i),pitch:Math.atan2(n.y-E6,Math.hypot(r,i))}}var W6=1.1;function G6(e,t,n,r){let i={...n,y:W6};return Object.freeze({id:e,desk:Object.freeze(t),target:Object.freeze(i),stand:Object.freeze(U6(r.x,r.z,i))})}var K6=Object.freeze([G6(`authorisation`,{minX:-2,maxX:-.4,minZ:-2.9,maxZ:-2.1},{x:-1.2,z:-2.6},{x:-1.2,z:-1.2}),G6(`disputes`,{minX:.4,maxX:2,minZ:-2.9,maxZ:-2.1},{x:1.2,z:-2.6},{x:1.2,z:-1.2}),G6(`settlement`,{minX:2.1,maxX:2.9,minZ:-.6,maxZ:1},{x:2.6,z:.2},{x:1.2,z:.2}),G6(`applications`,{minX:-2.9,maxX:-2.1,minZ:-.6,maxZ:1},{x:-2.6,z:.2},{x:-1.2,z:.2}),G6(`ledger`,{minX:.4,maxX:2,minZ:2.1,maxZ:2.9},{x:1.2,z:2.6},{x:1.2,z:1.2})]),q6=Object.freeze({room:z6,obstacles:K6.map(e=>e.desk),radius:B6}),J6=Object.freeze(U6(-1.2,2.2,K6[0].target));function Y6(e){let t=K6.find(t=>t.id===e);if(t===void 0)throw RangeError(`no station ${JSON.stringify(e)} in the garage`);return t}function X6(e,t,n=V6){let r=Math.cos(e.pitch),i=-Math.sin(e.yaw)*r,a=Math.sin(e.pitch),o=-Math.cos(e.yaw)*r,s=null,c=1/0;for(let r of t){let t=r.target.x-e.x,l=r.target.y-E6,u=r.target.z-e.z,d=Math.hypot(t,l,u);if(d===0||d>n)continue;let f=(i*t+a*l+o*u)/d,p=Math.acos(Math.min(1,Math.max(-1,f)));p<=H6&&p<c&&(s=r.id,c=p)}return s}var Z6=(e,t=.85,n=.05)=>new sy({color:e,roughness:t,metalness:n});function Q6(e,t,n,r,i,a,o,s){let c=new Mv(new qv(e,t,n),r);return c.position.set(i,a,o),s.add(c),c}function $6(e,t,n,r){let i=e.createElement(`canvas`);i.width=t,i.height=n;let a=i.getContext(`2d`);if(a===null)return null;r(a);let o=new Uv(i);return o.colorSpace=j_,o}var eb=`-apple-system, "Segoe UI", Roboto, Arial, sans-serif`;function tb(e,t,n){return $6(e,512,320,e=>{e.fillStyle=`#0d1a24`,e.fillRect(0,0,512,320),e.fillStyle=`#ffcf6e`,e.font=`bold 40px ${eb}`,e.fillText(`${n}`,28,64),e.fillStyle=`#e8eef5`,e.font=`bold 38px ${eb}`;let r=t.split(` `),i=``,a=140;for(let t of r){let n=i===``?t:`${i} ${t}`;e.measureText(n).width>456&&i!==``?(e.fillText(i,28,a),i=t,a+=48):i=n}e.fillText(i,28,a),e.fillStyle=`#9fb0c3`,e.font=`28px ${eb}`,e.fillText(`E or click to open`,28,290)})}function nb(e,t,n,r){let i=new i0;i.userData.station=t.id;let a=t.desk,o=a.maxX-a.minX,s=a.maxZ-a.minZ,c=(a.minX+a.maxX)/2,l=(a.minZ+a.maxZ)/2,u=Z6(7033398,.8),d=Z6(2830131,.5,.6);Q6(o,.05,s,u,c,.75,l,i);for(let[e,t]of[[a.minX+.05,a.minZ+.05],[a.maxX-.05,a.minZ+.05],[a.minX+.05,a.maxZ-.05],[a.maxX-.05,a.maxZ-.05]])Q6(.05,.75,.05,d,e,.375,t,i);let f=t.target,p=Math.atan2(t.stand.x-f.x,t.stand.z-f.z),m=new i0;m.position.set(f.x,f.y,f.z),m.rotation.y=p,Q6(.08,.3,.08,d,0,-.2,-.04,m),Q6(.66,.44,.04,Z6(1382428,.6,.2),0,0,-.03,m);let h=tb(e,n,r),g=new Mv(new Yv(.6,.375),new sy({color:0xffffff,map:h,emissive:new d0(0xffffff),emissiveMap:h,emissiveIntensity:.6,roughness:.4}));g.position.z=0,m.add(g),i.add(m);let _={x:Math.sin(p),z:Math.cos(p)},v=Q6(.42,.02,.14,Z6(1909808),f.x+_.x*.3,.785,f.z+_.z*.3,i);return v.rotation.y=p,i}function rb(e){let t=new m0;t.background=new d0(724240);let n=z6.maxX-z6.minX,r=z6.maxZ-z6.minZ,i=z6.height,a=new Mv(new Yv(n,r),Z6(2763822,.95));a.rotation.x=-Math.PI/2,t.add(a);let o=new Mv(new Yv(n,r),Z6(1842978,1));o.rotation.x=Math.PI/2,o.position.y=i,t.add(o);let s=new Mv(new Yv(.12,4),Z6(0xb59a3a,.9));s.rotation.x=-Math.PI/2,s.position.set(0,.002,.6),t.add(s);let c=Z6(3883078);Q6(n,i,.1,c,0,i/2,z6.minZ-.05,t),Q6(.1,i,r,c,z6.maxX+.05,i/2,0,t),Q6(.1,i,r,c,z6.minX-.05,i/2,0,t);for(let e=0;e<16;e++)Q6(n,.17,.06,Z6(e%2==1?5857384:5265246,.6,.4),0,.09+e*.175,z6.maxZ+.03,t);let l=$6(e,256,192,e=>{e.fillStyle=`#8a6d4b`,e.fillRect(0,0,256,192),e.fillStyle=`#5b452e`;for(let t=8;t<256;t+=16)for(let n=8;n<192;n+=16)e.fillRect(t-2,n-2,4,4);e.fillStyle=`#c0392b`,e.fillRect(180,50,36,80),e.fillStyle=`#2b2f33`,e.fillRect(40,30,8,110),e.fillRect(90,30,14,70)}),u=new Mv(new Yv(1.4,1.05),new sy({map:l,roughness:.9}));u.position.set(-1.2,1.95,z6.minZ+.01),t.add(u);let d=$6(e,512,320,e=>{e.fillStyle=`#eef1f2`,e.fillRect(0,0,512,320),e.fillStyle=`#1d3f8a`,e.font=`bold 30px ${eb}`,e.fillText(`How a payment moves`,24,50),e.font=`24px ${eb}`,[`Card → Me → Network → Issuer`,`Settle by 17:00`,`Reserve ≠ collateral`].forEach((t,n)=>e.fillText(t,24,120+n*60))}),f=new Mv(new Yv(1.4,.875),new sy({map:d,roughness:.5}));f.position.set(1.2,1.95,z6.minZ+.01),t.add(f),Q6(1.2,.04,.12,new sy({color:0xfff4d6,emissive:new d0(0xfff4d6),emissiveIntensity:1}),0,i-.03,-.4,t),t.add(new jy(0xdfe8f5,2763822,1.1)),t.add(new qy(0xffffff,.35));let p=new Gy(0xffe6bf,18,12,1.6);p.position.set(0,i-.2,-.4),t.add(p);let m=new Map;return K6.forEach((n,r)=>{let i=nb(e,n,dd.find(e=>e.id===n.id)?.name??n.id,r+1);t.add(i),m.set(n.id,i)}),{scene:t,stations:m}}var ib=Object.freeze({KeyW:{forward:1,strafe:0},ArrowUp:{forward:1,strafe:0},KeyS:{forward:-1,strafe:0},ArrowDown:{forward:-1,strafe:0},KeyA:{forward:0,strafe:-1},ArrowLeft:{forward:0,strafe:-1},KeyD:{forward:0,strafe:1},ArrowRight:{forward:0,strafe:1}}),ab=Object.freeze(Object.fromEntries(dd.map((e,t)=>[`Digit${t+1}`,e.id]))),ob=e=>Math.sign(e);function sb(e){let t=0,n=0,r=new Set;for(let i of e){let e=ib[i];if(e===void 0)continue;let a=`${e.forward},${e.strafe}`;r.has(a)||(r.add(a),t+=e.forward,n+=e.strafe)}return{forward:ob(t),strafe:ob(n)}}function cb(e){return ab[e.replace(/^Numpad/,`Digit`)]??null}function lb(e){return typeof HTMLElement>`u`||!(e instanceof HTMLElement)?!1:e.isContentEditable||[`INPUT`,`TEXTAREA`,`SELECT`].includes(e.tagName)}var ub=class{held=new Set;doc;canvas;hooks;releasing=!1;controller=new AbortController;constructor(e,t,n){this.doc=e,this.canvas=t,this.hooks=n;let r=this.controller.signal;e.addEventListener(`keydown`,e=>this.keydown(e),{signal:r}),e.addEventListener(`keyup`,e=>this.held.delete(e.code),{signal:r}),e.defaultView?.addEventListener(`blur`,()=>this.clear(),{signal:r}),e.addEventListener(`mousemove`,e=>{this.locked&&n.active()&&n.look(e.movementX,e.movementY)},{signal:r}),t.addEventListener(`click`,e=>this.click(e),{signal:r}),e.addEventListener(`pointerlockchange`,()=>{let e=this.locked;if(!e){let e=this.releasing;this.releasing=!1,e||n.unexpectedUnlock()}n.lockChanged(e)},{signal:r})}get locked(){return this.doc.pointerLockElement===this.canvas}get move(){return!this.hooks.active()||this.hooks.panelOpen()?{forward:0,strafe:0}:sb(this.held)}releasePointer(){this.locked&&(this.releasing=!0,this.doc.exitPointerLock())}clear(){this.held.clear()}dispose(){this.controller.abort(),this.releasePointer()}blocked(e){return!this.hooks.active()||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||lb(e.target)||this.doc.querySelector(`dialog[open]`)!==null}keydown(e){if(this.blocked(e))return;let t=cb(e.code);t===null?this.hooks.panelOpen()||(ib[e.code]===void 0?e.code===`KeyE`&&!e.repeat&&(e.preventDefault(),this.hooks.interact()):(e.preventDefault(),this.held.add(e.code))):(e.preventDefault(),this.hooks.pick(t))}click(e){if(!this.hooks.active()||e.button!==0)return;let t=e.pointerType;if(t!==`touch`&&t!==`pen`){if(this.locked)this.hooks.interact();else if(!this.hooks.clickAt(e.clientX,e.clientY)){this.hooks.beforeCapture();try{let e=this.canvas.requestPointerLock();e instanceof Promise&&e.catch(()=>void 0)}catch{}}}}},db=Object.freeze({x:z6.maxX,y:1.85,z:1.9,width:1.5,height:.94}),fb=(e,t)=>`${e} ${t}${e===1?``:`s`}`;function pb(e){if(e.length===0)return`No decisions yet`;let t=new Map;for(let n of e){let e=t.get(n.short)??{decisions:0,mistakes:0};t.set(n.short,{decisions:e.decisions+n.decisions,mistakes:e.mistakes+n.mistakes})}let n=e=>e===`Fallback`?2**53-1:Number(e.slice(5));return[...t.entries()].sort(([e],[t])=>n(e)-n(t)).map(([e,t])=>`${e===`Fallback`?`fallback`:e}: ${t.decisions}${t.mistakes>0?` (${fb(t.mistakes,`mistake`)})`:``}`).join(` · `).replace(/^fallback/,`Fallback`)}function mb(e){return e===null?[]:e.rows.slice(0,4).flatMap(e=>[{text:e.name,heading:!0},{text:`Backlog ${e.backlog} · worked today ${e.workedToday} · open incidents ${e.openIncidents.length}`,heading:!1},{text:pb(e.byRule),heading:!1},{text:`Lost: ${e.losses.map(e=>`${e.name} ${q(e.lost)}`).join(` · `)}`,heading:!1}])}var hb=`-apple-system, "Segoe UI", Roboto, Arial, sans-serif`,gb=1024,_b=640;function vb(e,t){e.fillStyle=`#f4f6f7`,e.fillRect(0,0,gb,_b),e.fillStyle=`#1b2430`,e.font=`bold 40px ${hb}`,e.textBaseline=`alphabetic`,e.fillText(`Staff board`,28,52);let n=96;for(let r of t)e.fillStyle=r.heading?`#1d3f8a`:`#1b2430`,e.font=r.heading?`bold 30px ${hb}`:`24px ${hb}`,r.heading&&(n+=8),e.fillText(r.text,28,n,968),n+=r.heading?34:30}var yb=class{mesh;canvas;texture;drawn=null;constructor(e,t){this.canvas=e.createElement(`canvas`),this.canvas.width=gb,this.canvas.height=_b;let n=this.canvas.getContext(`2d`);this.texture=n===null?null:new Uv(this.canvas),this.texture!==null&&(this.texture.colorSpace=j_);let r=new sy(this.texture===null?{color:0xf4f6f7,roughness:.6}:{map:this.texture,roughness:.6});this.mesh=new Mv(new Yv(db.width,db.height),r),this.mesh.position.set(db.x-.01,db.y,db.z),this.mesh.rotation.y=-Math.PI/2,this.mesh.name=`staff-board`,this.mesh.userData.board=!0,this.mesh.visible=!1;let i=new i0;i.add(this.mesh),t.add(i)}sync(e){let t=JSON.stringify(e);if(t===this.drawn)return!1;this.drawn=t,this.mesh.visible=e.length>0;let n=this.canvas.getContext(`2d`);return n!==null&&e.length>0&&(vb(n,e),this.texture!==null&&(this.texture.needsUpdate=!0)),!0}get object(){return this.mesh}get visible(){return this.mesh.visible}},bb=1.1,xb=.45,Sb=.65;function Cb(e,t){let n=Y6(e),r=n.stand.x-n.target.x,i=n.stand.z-n.target.z,a=Math.hypot(r,i),o=r/a,s=i/a,c=-s,l=o,u=xb+Sb*t;return{x:n.target.x+o*u+c*bb,z:n.target.z+s*u+l*bb,yaw:Math.atan2(o,s)}}var wb=e=>new sy({color:e,roughness:.8,metalness:.05});function Tb(e,t,n,r,i,a,o,s){let c=new Mv(new qv(e,t,n),r);return c.position.set(i,a,o),s.add(c),c}function Eb(e,t){let n=e.createElement(`canvas`);n.width=256,n.height=64;let r=n.getContext(`2d`);if(r===null)return null;r.fillStyle=`#f4efe6`,r.fillRect(0,0,256,64),r.fillStyle=`#1b2430`,r.font=`bold 28px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`,r.textAlign=`center`,r.textBaseline=`middle`,r.fillText(t,128,34,240);let i=new Uv(n);return i.colorSpace=j_,i}var Db=[4160684,0xb5523b,5999706,9071536,0xc9a227];function Ob(e,t,n){let r=new i0;r.name=`staff:${t.id}`,r.userData.staff=t.id;let i=wb(9136712);Tb(.5,.04,.4,i,0,.72,-.25,r);for(let[e,t]of[[-.22,-.08],[.22,-.08],[-.22,-.42],[.22,-.42]])Tb(.03,.7,.03,i,e,.35,t,r);let a=wb(2764598);Tb(.3,.015,.2,a,0,.75,-.22,r);let o=Tb(.3,.2,.012,a,0,.85,-.33,r);o.rotation.x=-.25;let s=Eb(e,t.name),c=new Mv(new qv(.22,.055,.01),s===null?wb(0xf4efe6):new sy({map:s,roughness:.9}));c.position.set(0,.77,-.07),r.add(c);let l=wb(3159099);Tb(.4,.05,.4,l,0,.45,.15,r),Tb(.4,.45,.05,l,0,.7,.35,r);let u=wb(Db[n%Db.length]),d=new Mv(new Jv(.16,.18,.55,12),u);d.position.set(0,.75,.15),r.add(d);let f=new Mv(new Xv(.11,16,12),wb(0xd9a77c));return f.position.set(0,1.15,.13),r.add(f),r}var kb=class{root=new i0;doc;drawn=``;constructor(e,t){this.doc=e,this.root.name=`staff`,t.add(this.root)}sync(e){let t=e.map(e=>`${e.id}@${e.station}`).join(`|`);if(t===this.drawn)return!1;this.drawn=t;for(let e of[...this.root.children])this.root.remove(e);let n=new Map;return e.forEach((e,t)=>{let r=n.get(e.station)??0;n.set(e.station,r+1);let i=Cb(e.station,r),a=Ob(this.doc,e,t);a.position.set(i.x,0,i.z),a.rotation.y=i.yaw,this.root.add(a)}),!0}get ids(){return this.root.children.map(e=>e.userData.staff)}};function Ab(e,t){let n=M6(t-e);return n===-Math.PI?Math.PI:n}var jb=e=>e*e*(3-2*e),Mb=class{from;to;turn;elapsed;current;constructor(e,t,n){this.from=e,this.to=t,this.turn=Ab(e.yaw,t.yaw),this.elapsed=n?600:0,this.current=n?t:e}get pose(){return this.current}get done(){return this.elapsed>=600}advance(e){if(this.done)return;if(this.elapsed+=e,this.done){this.current=this.to;return}let t=jb(this.elapsed/600),n=this.from;this.current={x:n.x+(this.to.x-n.x)*t,z:n.z+(this.to.z-n.z)*t,yaw:M6(n.yaw+this.turn*t),pitch:n.pitch+(this.to.pitch-n.pitch)*t}}},Nb=e=>dd.find(t=>t.id===e)?.name??e,Pb=100,Fb={color:724240,near:4,far:14},Ib=512;function Lb(e){e.scene.traverse(e=>{e instanceof Mv?(e.castShadow=!0,e.receiveShadow=!0):e instanceof Gy&&(e.shadow.mapSize.set(Ib,Ib),e.shadow.bias=-.002)})}function Rb(e,t){let n=e.createElement(`canvas`);n.className=`view3d`,n.setAttribute(`role`,`img`),n.setAttribute(`aria-label`,`The garage, seen in first person`);let r=I6(n);if(r===null)return null;let i;try{i=new T6({canvas:n,context:r,antialias:!0})}catch{return null}let a=e.defaultView,o=rb(e),s=new kb(e,o.scene),c=[],l=new yb(e,o.scene),u=[];Lb(o);let d=new cg(t.quality),f=new $h;f.setRunning(!1);let p=new p0(Fb.color,Fb.near,Fb.far),m=new Uy(t.fov,1,.05,30);m.rotation.order=`YXZ`;let h=Jp(e),g=t.panels,_=J6,v=null,y=!1,b=null,x=null,S=0,C=0,w=null,T=null,E=!0,D=!1,O=!1,k=()=>{let e=Math.max(1,a?.innerWidth??1),t=Math.max(1,a?.innerHeight??1);(e!==S||t!==C)&&(E=!0,S=e,C=t,i.setPixelRatio(ag(a?.devicePixelRatio??1,d.quality)),i.setSize(e,t,!1),m.aspect=e/t,m.updateProjectionMatrix())},A=()=>{let e=d.quality;i.shadowMap.enabled=e.shadows,i.shadowMap.autoUpdate=!1,i.shadowMap.needsUpdate=!0,i.toneMapping=e.effects?4:0,o.scene.fog=e.effects?p:null,o.scene.traverse(t=>{if(t instanceof Gy&&(t.castShadow=e.shadows),t instanceof Mv)for(let e of Array.isArray(t.material)?t.material:[t.material])e.needsUpdate=!0}),S=0,C=0,E=!0};A();let j=e=>{v=new Mb(_,Y6(e).stand,t.reducedMotion()),F.releasePointer(),F.clear(),ne?.clear(),g.openStation(e)||g.closePanels()},ee=new d2,M=[...o.stations.values()],N=e=>{for(let t=e;t!==null;t=t.parent){let e=t.userData.station;if(e!==void 0)return e}return null},te=(e,t)=>{let r=n.getBoundingClientRect();if(r.width===0||r.height===0)return null;let i=new o1((e-r.left)/r.width*2-1,-((t-r.top)/r.height)*2+1);ee.setFromCamera(i,m);let a=l.visible?[...M,l.object]:M,o=ee.intersectObjects(a,!0)[0];return o===void 0?null:o.object.userData.board===!0?`board`:N(o.object)},P=()=>{F.releasePointer(),F.clear(),ne?.clear(),g.openBoard()||g.closePanels()},F=new ub(e,n,{active:()=>y,panelOpen:()=>g.openPanel()!==null,look:(e,t)=>{v===null&&(_=N6(_,e,t))},interact:()=>{let e=X6(_,K6);e!==null&&j(e)},pick:j,clickAt:(e,t)=>{let n=te(e,t);return n!==null&&(n===`board`?P():j(n),!0)},beforeCapture:()=>g.closePanels(),unexpectedUnlock:()=>t.onEscape(),lockChanged:()=>void 0}),ne=t.touch?new Uh(e,n,{active:()=>y,panelOpen:()=>g.openPanel()!==null,look:(e,t)=>{v===null&&(_=N6(_,e,t,Rh))},tap:(e,t)=>{let n=te(e,t);n===`board`?P():n===null?g.closePanels():j(n)}}):null;ne!==null&&h.element.append(ne.element);let re=()=>{if(O)return;k();let e=j6(_,t.reducedMotion()?Wh:f.offset);m.position.set(e.x,e.y,e.z),m.rotation.set(e.pitch,e.yaw,e.roll),i.render(o.scene,m),w=_,T=f.offset,E=!1};i.compile(o.scene,m),re();let ie=R6(n,{onLost:()=>{O=!0},onRestored:()=>{let r=I6(n);if(r!==null){i.dispose();try{i=new T6({canvas:n,context:r,antialias:!0})}catch{t.onContextGaveUp();return}o=rb(e),s=new kb(e,o.scene),s.sync(c),l=new yb(e,o.scene),l.sync(u),Lb(o),M=[...o.stations.values()],A(),O=!1,i.compile(o.scene,m),re()}},onGaveUp:()=>t.onContextGaveUp()}),ae=e=>{if(b=null,!y)return;let n=x===null?null:e-x,r=n===null?0:Math.min(Pb,n);x=e,n!==null&&D&&d.sample(n)&&A(),k();let i=_;if(v!==null)v.advance(r),_=v.pose,v.done&&(v=null);else{let e=F.move,t=ne?.walking;_=e.forward!==0||e.strafe!==0||t===void 0?F6(_,e,r,q6):F6(_,t.move,r,q6,D6*t.speed)}let o=v===null&&_!==i?Math.hypot(_.x-i.x,_.z-i.z):0;f.update(r,o,t.reducedMotion()),ne?.sync();let s=g.openPanel(),c=s===null?X6(_,K6):null;h.update({locked:F.locked,inView:c===null?null:Nb(c),hasWork:c!==null&&g.hasPanel(c),panel:s,touch:ne!==null}),D=E||_!==w||f.offset!==T,D&&re(),b=a?.requestAnimationFrame(ae)??null},oe={canvas:n,overlay:h.element,setRunning(e){e!==y&&(y=e,f.setRunning(y),y?(x=null,D=!1,b=a?.requestAnimationFrame(ae)??null):(b!==null&&a?.cancelAnimationFrame(b),b=null,F.releasePointer(),F.clear(),ne?.sync()))},setFov(e){m.fov!==e&&(m.fov=e,m.updateProjectionMatrix(),E=!0)},setQuality(e){d.setSetting(e)&&A()},get renderQuality(){return d.quality},shake(e){f.shake(e,t.reducedMotion())},pick:j,setStaff(e){c=e,s.sync(c)&&(Lb(o),A())},setBoard(e){u=e,l.sync(e)&&(E=!0)},draw:re,dispose(){oe.setRunning(!1),ie.dispose(),F.dispose(),ne?.dispose(),i.dispose(),n.remove(),h.element.remove()}};return oe}function zb(){try{return window.localStorage}catch{return null}}function Bb(){try{return window.sessionStorage}catch{return null}}function Vb(){return crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}async function Hb(e){let n=!1,r=()=>{},i=()=>null;f(window,t=>{n=!0;try{r()}catch{}Ub(e,t,i())});let a=m(Bb()),o=zb(),s=Io(o),c=s.settings,l=s.available,u=window.matchMedia(`(prefers-reduced-motion: reduce)`),d=Vh(window);document.documentElement.dataset.touch=d?`on`:`off`;let p=()=>{let e=document.documentElement;e.dataset.motion=Fo(c,u.matches)?`reduced`:`full`,e.dataset.view=c.desk2d?`2d`:`3d`};p(),u.addEventListener(`change`,p);let h=po(Qa(crypto.getRandomValues(new Uint32Array(1))[0],S,{tutorial:!0,onboarding:zo.onboarding}),S);i=()=>h.state.seed;let g=mo(Vb()),_=null,v=!1,y=!1,b=null,x=()=>vo({desk2d:c.desk2d,fallback:b}),C=e=>e.staff.members.map(e=>({id:e.id,name:e.name,station:S.staff.roles[e.role].station})),w=[],T=[],E=e=>{let t=[e.staff,e.work.decisions,e.incidents,e.payments.items,e.disputes.items,e.settlement,e.clock.day,e.onboarding];return t.some((e,t)=>e!==w[t])&&(w=t,T=mb(hp(e,S))),T},D=()=>{},O=()=>{},k=()=>_!==null&&y&&x().scene===`3d`,A=fu(window,{openPanel:()=>document.querySelector(`main .panel:not([hidden])`),topCover:()=>document.documentElement.dataset.layout===`compact`?document.querySelector(`.slim-bar`)?.getBoundingClientRect().bottom??0:0}),j=()=>{},ee=()=>{},M=zp(document,S,{layout:A,onPause:()=>j(),command:g,dispatch:e=>void h.dispatch(e),onStationOpen:e=>{k()&&_?.pick(e)},onHiringScreen:e=>D(e),onRulesBuilder:e=>O(e)}),N=To(h,S,{newSeed:()=>crypto.getRandomValues(new Uint32Array(1))[0],command:g,onboarding:zo.onboarding}),te=$c(o),P=tl(te),F=nl(o,o===null?null:Kc(o,gc,P.kind===`current`||P.kind===`backup`?P.position:null,el(te)),el(te)),ne=t(h,S,(e,t)=>!n&&(t===`start`?F.claim(e):F.save(e))),re=()=>{ne.start(),ne.saveNow(`start`)},ie=Dl(document,S),ae=fh(document,{openSaveCode:()=>ee(),saveHere:()=>re()});F.onChange(e=>ae.update(e));let oe=Gp(document,N);h.subscribe((e,t)=>{oe.update(e,N.rewindDay());let n=t.reduce((e,t)=>Math.max(e,Xh(t)),0);n>0&&_?.shake(n),_?.setStaff(C(e)),_?.setBoard(E(e))});let se=km(zo.launch),ce=_h(document,S,{notesHref:se}),le=Nh(document),ue=[Du(document,`topUp`),Du(document,`review`)];h.subscribe(e=>{for(let t of ue)t.update(e)});let de=jh(document,S,{openFeed:()=>M.openFeed()});h.subscribe(e=>de.update(e));let fe=()=>{},pe=new go({stepMs:50,maxFrameMs:ho,onStep:e=>h.advance(e),onFrame:()=>M.update(h.state),scheduler:{request:e=>requestAnimationFrame(e),cancel:e=>cancelAnimationFrame(e)}}),me=new So(e=>{e&&!n?pe.start():pe.stop(),fe()},document.hidden?[`title`,`hidden`]:[`title`]);me.watchWorld(()=>fe()),document.addEventListener(`visibilitychange`,()=>document.hidden?me.hold(`hidden`):me.release(`hidden`)),document.addEventListener(`visibilitychange`,()=>{document.hidden&&ne.saveNow(`hidden`)}),window.addEventListener(`pagehide`,()=>ne.saveNow(`hidden`));let he=null,ge=()=>{he!==null&&clearTimeout(he),he=setTimeout(()=>{he=null,!document.hidden&&F.needsClaim()&&re()},300)};document.addEventListener(`visibilitychange`,ge),window.addEventListener(`focus`,ge),D=e=>e?me.hold(`hiring`):me.release(`hiring`),O=e=>e?me.hold(`rules`):me.release(`rules`),h.subscribe(e=>{me.running||M.update(e)});let _e=Mf(document,S,{command:g,dispatch:e=>void h.dispatch(e),openHiring:()=>M.openHiring()});h.subscribe(e=>_e.update(e)),_e.update(h.state);let ve=uf(document,S,{openIncidents:()=>M.openIncidents()});h.subscribe(e=>ve.update(e)),ve.update(h.state);let ye=Gm(navigator),be=rh(document,S,{command:g,dispatch:e=>void h.dispatch(e),notesHref:se,recordHref:zm(zo.launch),device:ye}),xe=()=>{be.update(h.state),Xi(h.state)&&h.state.bank.runEnd===null?me.hold(`report`):me.release(`report`)};h.subscribe(xe),xe();let Se=Ih(document,{command:g,dispatch:e=>void h.dispatch(e),openStation:e=>{k()?_?.pick(e):M.openStation(e)}}),I=()=>{Se.update(h.state),aa(h.state)?me.hold(`tutorial`):me.release(`tutorial`)};h.subscribe(I),I();let Ce=Th(document);Ce.add(ie.element,`other`),Ce.add(ae.element,`other`),Ce.add(Se.element,`prompt`),Ce.add(_e.element,`prompt`),Ce.add(ve.element,`incident`),Ce.add(ce.element,`other`);for(let e of ue)Ce.add(e.element,`bank`);Ce.add(de.element,`other`);let we=su(document);we.append(M.stationsControl,Ce.element);let Te=()=>{},L=Zm(document,{saveCode:()=>vm(document,{exportCode:()=>hl(h.state),importCode:vl,onLoad:e=>Te(e),device:ye,inPlay:!0,idPrefix:`menu-save-code`}),notesHref:se,recordHref:zm(zo.launch),shareText:()=>Vm(h.state),device:ye,companyName:()=>h.state.companyName,onOpen:()=>me.hold(`menu`),onClose:()=>me.release(`menu`),settings:()=>({settings:c,devicePrefersReducedMotion:u.matches,remembered:s.available,renderQuality:_===null?null:og(_.renderQuality),onChange(e,t){c=Lo(o,l,c,e,t),l=Ro(o,c),p(),fe()}})});window.addEventListener(`storage`,e=>{e.storageArea===o&&F.storageChanged(e.key,e.newValue)}),window.addEventListener(`storage`,e=>{e.key===`float.founder.settings`&&e.storageArea===o&&l&&(c=Mo(e.newValue),p(),fe())});let Ee=document.createElement(`div`);Ee.className=`overlay-slot`,fe=()=>{if(n)return;if(!v&&!c.desk2d){if(v=!0,_=Rb(document,{panels:M,fov:c.fov,quality:c.quality,reducedMotion:()=>Fo(c,u.matches),touch:d,onEscape:()=>window.setTimeout(()=>{L.open||L.show()},100),onContextGaveUp:()=>{b=`context-lost`,Ce.setIdle(null),_?.dispose(),_=null,fe()}}),_!==null){document.body.prepend(_.canvas),Ee.append(_.overlay);let e=qp(_.overlay);e!==null&&Ce.setIdle(e),_.setStaff(C(h.state)),_.setBoard(E(h.state))}else b=`no-webgl2`}let e=k();document.documentElement.dataset.scene=e?`3d`:`none`,le.update(x().reason),_!==null&&(e&&_.canvas.hidden&&_.draw(),_.canvas.hidden=!e,Ee.hidden=!e,_.setFov(c.fov),_.setQuality(c.quality),_.setRunning(e&&me.worldLive))},r=()=>{pe.stop(),y=!1,document.documentElement.dataset.scene=`none`;let e=_;_=null;try{e?.dispose()}finally{e?.canvas.remove(),document.pointerLockElement&&typeof document.exitPointerLock==`function`&&document.exitPointerLock()}},j=()=>L.show(),ee=()=>L.showSaveCode(),Te=e=>{N.restart(e),M.collapseStatus(),y&&re(),L.close()};let R=t=>{if(t!==``){let e=h.dispatch(g(`setCompanyName`,{name:t})).find(e=>e.type===`commandRejected`);if(e!==void 0)return`Choose another company name: the ${e.reason}.`}M.collapseStatus(),M.update(h.state);for(let e of ue)e.reset(h.state);return de.reset(h.state),e.replaceChildren(le.element,we,oe.element,be.element,M.element,Ee,L.element),ce.deadlineShown(),document.addEventListener(`keydown`,e=>{e.key!==`Escape`||e.defaultPrevented||n||(e.preventDefault(),L.open?L.close():L.show())}),y=!0,re(),fe(),k()?requestAnimationFrame(()=>requestAnimationFrame(()=>me.release(`title`))):me.release(`title`),null},z=()=>{let e=$c(o),t=el(e).meta===el(te).meta?tl(e):P,n=t.kind===`current`||t.kind===`backup`?t:P;(n.kind===`current`||n.kind===`backup`)&&(N.restart(n.state),R(``),n.kind===`backup`&&ie.showBackup(n.state))},De=Nm(document,{canContinue:P.kind===`current`||P.kind===`backup`,preview:!zo.launch,notesHref:se,onStart:R,onContinue:()=>z()});(P.kind===`current`||P.kind===`backup`)&&De.element.append(El(document,P.state,S)),te.kind===`newer`&&De.element.append(Al(document)),P.kind===`unreadable`&&De.element.append(Ll(document,P.code,ye)),De.element.append(ym(document,{importCode:vl,onLoad:e=>{Te(e),R(``)},device:ye,idPrefix:`title-save-code`})),e.replaceChildren(De.element),a&&(P.kind===`current`||P.kind===`backup`)&&z(),window.setTimeout(()=>fe(),0)}function Ub(e,t,n){let r=tl($c(zb())),i=r.kind===`current`||r.kind===`backup`,a=Kl(document,{report:u({error:s(t),build:gc,browser:l(navigator.userAgent),seed:n}),lastSave:i?Cl(r.state,S):null,onReload:()=>{i&&p(Bb()),window.location.reload()},device:Gm(navigator)});e.replaceChildren(a.element),a.element.querySelector(`h2`)?.focus()}var Wb=document.getElementById(`app`);Wb!==null&&Hb(Wb);