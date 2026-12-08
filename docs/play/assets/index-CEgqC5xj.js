(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();function e(e,t){return(e.clock.day-1)*t.clock.realMsPerBusinessDay+e.clock.msIntoDay}function t(t,n,r){let i=!1,a=0,o=null,s=s=>{if(!i)return!1;let c=t.state;if(a=e(c,n),c===o)return!0;let l=r(c,s);return l&&(o=c),l};return t.subscribe((t,r)=>{if(!i)return;if(r.some(e=>e.type===`dayEnded`)){s(`day end`);return}let o=e(t,n);o<a?a=o:o-a>=6e4&&s(`interval`)}),{start(){i=!0,o=null,a=e(t.state,n)},saveNow:s,get active(){return i}}}var n=512,r=`float.founder.resume`,i=e=>e.length>2e3?`${e.slice(0,1999)}…`:e;function a(e){try{return String(e)}catch{return``}}function o(e,t){try{return e[t]}catch{return}}function s(e){let t=typeof e==`object`&&e?o(e,`message`):void 0;if(typeof e==`object`&&e&&typeof t==`string`){let n=o(e,`name`),r=o(e,`stack`),a=typeof n==`string`&&n!==``?t===``?n:`${n}: ${t}`:t;return i([a,...(typeof r==`string`?r.split(`
`):[]).map(e=>e.trim()).filter((e,t)=>e!==``&&(t!==0||e!==a)).slice(0,8).map(e=>`  ${e}`)].join(`
`))}let n=a(e);return n===``?`Unknown error`:i(n)}var c=[[`Edge`,/\bEdg(?:e|A|iOS)?\/([\d.]+)/],[`Opera`,/\bOPR\/([\d.]+)/],[`Samsung Internet`,/\bSamsungBrowser\/([\d.]+)/],[`Firefox`,/\b(?:Firefox|FxiOS)\/([\d.]+)/],[`Chrome`,/\b(?:Headless)?(?:Chrome|CriOS)\/([\d.]+)/],[`Safari`,/\bVersion\/([\d.]+)[^]*\bSafari\//],[`WebKit`,/\bAppleWebKit\/([\d.]+)/]];function l(e){let t=e.slice(0,n);for(let[e,n]of c){let r=n.exec(t);if(r===null)continue;let i=/\bLinkedIn(?:App)?\b/.test(t)?` (LinkedIn in-app browser)`:``;return`${e} ${r[1]}${i}`}return`Unknown browser`}function u(e){return[`Error: ${e.error}`,`Build: ${e.build}`,`Browser: ${e.browser}`,`Seed: ${e.seed??`not known`}`].join(`
`)}function d(e){return e.startsWith(`ResizeObserver loop`)}function f(e,t){let n=!1,r=e=>{n||(n=!0,t(e))},i=e=>{let{message:t,error:n}=e,i=typeof t==`string`?t:``;d(i)||r(n??i)},a=e=>r(e.reason);return e.addEventListener(`error`,i),e.addEventListener(`unhandledrejection`,a),()=>{e.removeEventListener(`error`,i),e.removeEventListener(`unhandledrejection`,a)}}function p(e){if(e===null)return!1;try{return e.setItem(r,`1`),!0}catch{return!1}}function m(e){if(e===null)return!1;try{let t=e.getItem(r)===`1`;return e.removeItem(r),t}catch{return!1}}var h=[`cafe`,`electronics`,`subscriptions`],g=[`fraud`,`goodsNotReceived`,`notAsDescribed`,`duplicate`,`creditNotProcessed`],_=g.filter(e=>e!==`fraud`),v=[`threeDsResult`,`proofOfDelivery`,`productDescription`,`transactionRecords`,`refundRecords`,`cardholderCorrespondence`],y=[`standard`,`earlyWarning`,`excessive`],b=[`paymentsAnalyst`,`disputesAnalyst`,`settlementAnalyst`,`underwriter`];function x(e){if(typeof e==`object`&&e){for(let t of Object.values(e))x(t);Object.freeze(e)}return e}var S=x({version:12,clock:{openMinute:540,cutoffMinute:1020,realMsPerBusinessDay:12e4,compressionDaysPerGameDay:10},money:{currency:`GBP`,startingCashPence:5e5},payments:{interchangeAndSchemeBps:90,chargebackFeePence:2e3,domesticCardBps:8500,crossBorder:{genuineBps:800,fraudBps:4500},threeDsAuthenticated:{genuineBps:6e3,fraudBps:1500},threeDsAttempted:{genuineBps:2500,fraudBps:2500},newCard:{genuineBps:1500,fraudBps:5500},newCardDays:30,maxCardAgeDays:3650,highVelocity:{genuineBps:600,fraudBps:4e3},highVelocityFrom:4,maxVelocity:12,largeAmount:{genuineBps:700,fraudBps:4500},largeAmountMultipleBps:2e4,riskScore:{crossBorder:20,notAuthenticated:25,attempted:10,newCard:15,highVelocity:15,largeAmount:10,fraudUplift:15,noise:15}},merchants:{monthsTrading:{min:3,max:60},satisfactionStart:80,falseDeclinePenalty:5,latePayoutPenalty:10,leaveBelowSatisfaction:30,types:{cafe:{name:`Café`,riskCategory:`low`,mscBps:150,averageTicketPence:650,paymentsPerDay:6,startingCount:1,fraudBps:{minBps:50,maxBps:200},disputeBps:{minBps:10,maxBps:40},refundBps:{minBps:50,maxBps:150},failureBps:{minBps:5,maxBps:20}},electronics:{name:`Online electronics shop`,riskCategory:`high`,mscBps:240,averageTicketPence:18e3,paymentsPerDay:4,startingCount:1,fraudBps:{minBps:400,maxBps:1200},disputeBps:{minBps:50,maxBps:150},refundBps:{minBps:200,maxBps:500},failureBps:{minBps:10,maxBps:40}},subscriptions:{name:`Subscription box`,riskCategory:`medium`,mscBps:200,averageTicketPence:3500,paymentsPerDay:4,startingCount:0,fraudBps:{minBps:150,maxBps:400},disputeBps:{minBps:100,maxBps:300},refundBps:{minBps:100,maxBps:300},failureBps:{minBps:10,maxBps:30}}}},reserves:{rollingHoldDays:9,fixedHoldBps:2e3,fixedReleaseAfterDays:12,failedReleaseAfterDays:12,maxRollingBps:5e3,maxFixedTargetPence:2e6,choices:[{kind:`rolling`,bps:0},{kind:`rolling`,bps:500},{kind:`rolling`,bps:1e3},{kind:`rolling`,bps:2e3},{kind:`fixed`,targetPence:25e3},{kind:`fixed`,targetPence:1e5},{kind:`fixed`,targetPence:5e5}],starting:{cafe:{kind:`fixed`,targetPence:25e3},electronics:{kind:`rolling`,bps:1e3},subscriptions:{kind:`rolling`,bps:500}}},disputes:{windowDays:12,fraudDelayDays:{min:1,max:6},nonFraudDelayDays:{min:2,max:12},nonFraudReasonWeights:{goodsNotReceived:4,notAsDescribed:3,duplicate:1,creditNotProcessed:2},evidenceDays:3,fightResolveDays:{min:2,max:4},supplyBps:{proofOfDelivery:6e3,productDescription:7e3,transactionRecords:8e3,refundRecords:5e3,cardholderCorrespondence:4e3},baseWinBps:{fraud:500,goodsNotReceived:1e3,notAsDescribed:1500,duplicate:1e3,creditNotProcessed:1e3},answerBps:{fraud:{threeDsResult:1e4,proofOfDelivery:1500,productDescription:0,transactionRecords:500,refundRecords:0,cardholderCorrespondence:1500},goodsNotReceived:{threeDsResult:0,proofOfDelivery:6e3,productDescription:0,transactionRecords:0,refundRecords:0,cardholderCorrespondence:2e3},notAsDescribed:{threeDsResult:0,proofOfDelivery:0,productDescription:4500,transactionRecords:0,refundRecords:1e3,cardholderCorrespondence:2500},duplicate:{threeDsResult:0,proofOfDelivery:0,productDescription:0,transactionRecords:6500,refundRecords:1500,cardholderCorrespondence:500},creditNotProcessed:{threeDsResult:0,proofOfDelivery:0,productDescription:1500,transactionRecords:0,refundRecords:5e3,cardholderCorrespondence:1500}}},refunds:{delayDays:{min:1,max:5}},bank:{monitoringPeriodDays:3,earlyWarningBps:65,excessiveBps:90,minChargebacks:5,collateralVolumeDays:3,collateralBps:{standard:1e3,earlyWarning:2e3,excessive:3e3},collateralMinPence:5e4,finePence:1e5,terminateAfterExcessive:2},tutorial:{settlementPromptMinute:900,chargebackDelayDays:1},staff:{unlockByDay:3,candidatesPerRole:{min:2,max:3},maxSkill:5,salaryNoisePence:5e3,payPeriodDays:3,roles:{paymentsAnalyst:{name:`Payments analyst`,station:`authorisation`,salaryBasePence:4e4,salaryPerSkillPence:15e3,capacityBase:20,capacityPerSkill:10},disputesAnalyst:{name:`Disputes analyst`,station:`disputes`,salaryBasePence:45e3,salaryPerSkillPence:15e3,capacityBase:4,capacityPerSkill:2},settlementAnalyst:{name:`Settlement and reconciliation analyst`,station:`settlement`,salaryBasePence:45e3,salaryPerSkillPence:15e3,capacityBase:1,capacityPerSkill:1},underwriter:{name:`Underwriter`,station:`applications`,salaryBasePence:5e4,salaryPerSkillPence:2e4,capacityBase:2,capacityPerSkill:1}}},work:{maxRules:8,maxConditions:3,slipBaseBps:800,slipPerSkillBps:150,overloadSlipBps:2e3,maxSlipBps:5e3,judgementBaseBps:3e3,judgementPerSkillBps:600,fightFromBps:5e3,settlementRunMinute:960},incidents:{coachCostPence:3e4,coachDays:2,firstMistakeChargebackDays:1},onboarding:{firstApplicationDay:2,everyDays:2,openDays:3,maxMerchants:8,typeWeights:{cafe:2,electronics:1,subscriptions:2},unsoundBps:{cafe:1500,electronics:4e3,subscriptions:3e3},unsoundRateMultipleBps:3e4,newBusinessMonths:12,newBusiness:{soundBps:2e3,unsoundBps:6e3},websiteConcerns:{soundBps:1e3,unsoundBps:5500},directorFlagged:{soundBps:500,unsoundBps:4e3},businessDaysPerMonth:21,onePersonItemsPerDay:30}}),C=1e4;function w(e){return typeof e==`number`&&Number.isSafeInteger(e)}function T(e,t=`amount`){if(!w(e))throw RangeError(`${t} must be a whole number of pence (got ${String(e)})`);return e}function E(e,t,n){if(T(e,`value`),!Number.isSafeInteger(t))throw RangeError(`numerator must be a whole number (got ${t})`);if(!Number.isSafeInteger(n)||n<=0)throw RangeError(`denominator must be a positive whole number (got ${n})`);let r=BigInt(e)*BigInt(t),i=BigInt(n),a=r<0n,o=a?-r:r,s=o/i;return o%i*2n>=i&&(s+=1n),T(Number(a?-s:s),`result`)}function D(e,t){if(!Number.isSafeInteger(t))throw RangeError(`rate must be a whole number of basis points (got ${t})`);return E(e,t,C)}var O=[`cash`,`founderCapital`,`networkSettlement`,`collateral`,`margin`,`interchangeAndSchemeFees`,`chargebackFees`,`chargebackLosses`,`fines`,`salaries`,`coaching`,`founderLoan`,`returnedToCardholders`],k=[`unsettled`,`reserve`],A=/^merchant:([a-z0-9-]{1,32}):(unsettled|reserve)$/;function j(e,t){let n=`merchant:${e}:${t}`;if(!M(n))throw RangeError(`bad merchant id ${JSON.stringify(e)}`);return n}function M(e){return typeof e==`string`?O.includes(e)||A.test(e):!1}var N=class extends Error{name=`LedgerError`},P=Object.freeze({currency:`GBP`,postings:Object.freeze([]),nextSeq:1});function ee(e){if(e.lines.length<2)throw new N(`a posting needs at least two lines`);if(e.memo.trim()===``)throw new N(`a posting needs a memo`);let t=0n;for(let n of e.lines){if(!M(n.account))throw new N(`unknown account ${JSON.stringify(n.account)}`);try{T(n.amount,`amount on ${n.account}`)}catch(e){throw new N(e.message)}if(n.amount===0)throw new N(`zero line on ${n.account}`);t+=BigInt(n.amount)}if(t!==0n)throw new N(`posting does not balance: lines sum to ${t} pence`)}function F(e,t){ee(t);let n={id:`p${e.nextSeq}`,seq:e.nextSeq,currency:e.currency,day:t.day,minute:t.minute,memo:t.memo,lines:t.lines.map(e=>({account:e.account,amount:e.amount}))};return{ledger:{currency:e.currency,postings:[...e.postings,n],nextSeq:e.nextSeq+1},posting:n}}function I(e,t){let n=0n;for(let r of e.postings)for(let e of r.lines)e.account===t&&(n+=BigInt(e.amount));return re(n,`balance of ${t}`)}function te(e){let t=new Map;for(let n of e.postings)for(let e of n.lines)t.set(e.account,(t.get(e.account)??0n)+BigInt(e.amount));let n=new Map;for(let[e,r]of t)n.set(e,re(r,`balance of ${e}`));return n}var ne=BigInt(2**53-1);function re(e,t){if(e>ne||e<-ne)throw RangeError(`${t} must be a whole number of pence (got ${e}, beyond the safe range)`);return Number(e)}function ie(e){let t=0n;for(let n of e.postings)for(let e of n.lines)t+=BigInt(e.amount);return t}function ae(e,t,n=2**53-1){let r=new Map;for(let n of e.postings){let e=t(n);if(e===null)continue;let i=r.get(e.key);if(i===void 0)r.set(e.key,{memo:e.memo,postings:[n]});else if(i.postings[0].day!==n.day)throw new N(`fold group ${JSON.stringify(e.key)} spans more than one business day`);else i.postings.push(n)}let i=new Map,a=new Set;for(let{memo:t,postings:o}of r.values()){let r=oe(o,n);if(r===null)continue;let s=o[o.length-1],c={id:s.id,seq:s.seq,currency:e.currency,day:s.day,minute:s.minute,memo:t,lines:r};ee(c),i.set(s.id,c);for(let e of o)e!==s&&a.add(e.id)}if(i.size===0)return e;let o=[];for(let t of e.postings)a.has(t.id)||o.push(i.get(t.id)??t);return{currency:e.currency,postings:o,nextSeq:e.nextSeq}}function oe(e,t){let n=new Map;for(let t of e)for(let e of t.lines)n.set(e.account,(n.get(e.account)??0n)+BigInt(e.amount));let r=BigInt(Math.min(t,2**53-1)),i=[];for(let e of[...n.keys()].sort()){let t=n.get(e);if(t>r||-t>r)return null;t!==0n&&i.push({account:e,amount:Number(t)})}return i.length===0?null:i}var se=4294967296;function ce(e){return typeof e==`number`&&Number.isInteger(e)&&e>=0&&e<se}function le(e){let t=e+0x9e3779b9|0;return t=Math.imul(t^t>>>16,0x85ebca6b),t=Math.imul(t^t>>>13,0xc2b2ae35),(t^t>>>16)>>>0}function ue(e){if(!ce(e))throw RangeError(`seed must be an integer from 0 to 2^32 - 1 (got ${String(e)})`);let t=le(e),n=le(t),r=le(n),i={s:[t,n,r,le(r)]};for(let e=0;e<12;e++)i=de(i).rng;return i}function de(e){let[t,n,r,i]=e.s,a=(t+n|0)+i|0;return i=i+1|0,t=n^n>>>9,n=r+(r<<3)|0,r=r<<21|r>>>11,r=r+a|0,{value:a>>>0,rng:{s:[t>>>0,n>>>0,r>>>0,i>>>0]}}}function fe(e,t){if(!Number.isInteger(t)||t<1||t>se)throw RangeError(`n must be an integer from 1 to 2^32 (got ${t})`);let n=se-se%t,r=e;for(;;){let e=de(r);if(e.value<n)return{value:e.value%t,rng:e.rng};r=e.rng}}function pe(e,t,n){if(!Number.isInteger(t)||!Number.isInteger(n)||n<t)throw RangeError(`need integers with min <= max (got ${t}, ${n})`);let r=fe(e,n-t+1);return{value:t+r.value,rng:r.rng}}function me(e,t){if(!Number.isInteger(t)||t<0||t>1e4)throw RangeError(`bps must be an integer from 0 to 10000 (got ${t})`);let n=fe(e,1e4);return{value:n.value<t,rng:n.rng}}var he=[`IE`,`FR`,`DE`,`NL`,`ES`,`IT`,`PL`,`RO`,`US`,`BR`,`NG`,`IN`],ge=[`GB`,...he],_e=[`Bramble`,`Marlow`,`Quillon`,`Juniper`,`Tallowby`,`Embervale`,`Saffronet`,`Wrenfield`,`Cobbleway`,`Larchmere`],ve={cafe:[`Coffee House`,`Espresso Bar`,`Tea Rooms`],electronics:[`Gadget Depot`,`Circuit Store`,`Tech Outlet`],subscriptions:[`Box Club`,`Monthly Crate`,`Parcel Club`]};function ye(e,t){let n=fe(e,t.length);return{value:t[n.value],rng:n.rng}}function be(e,t,n){let r=ve[t],i=[];for(let e of _e)for(let t of r)n.has(`${e} ${t}`)||i.push(`${e} ${t}`);if(i.length===0)throw RangeError(`no free merchant name left for type ${t}`);return ye(e,i)}function xe(e,t){return ye(e,ge.filter(e=>e!==t))}function L(e){return ye(e,he)}function Se(e){let t=fe(e,1e4);return{value:String(t.value).padStart(4,`0`),rng:t.rng}}var Ce=[`Ada`,`Bilal`,`Cerys`,`Dev`,`Elif`,`Femi`,`Greta`,`Hamish`,`Ines`,`Jonah`,`Kiran`,`Lowri`,`Mateo`,`Niamh`,`Oskar`,`Priya`],we=[`Ashcombe`,`Brindlow`,`Carrowmere`,`Dunholt`,`Elsworth`,`Fenwray`,`Gallowfield`,`Hartlebury`,`Ivelton`,`Kestrow`,`Lanyard`,`Morrowby`];function R(e,t){let n=[];for(let e of Ce)for(let r of we)t.has(`${e} ${r}`)||n.push(`${e} ${r}`);if(n.length===0)throw RangeError(`no free person name left`);return ye(e,n)}var Te=Object.freeze({day:1,msIntoDay:0});function z(e,t){let n=t.cutoffMinute-t.openMinute;return t.openMinute+Math.floor(e.msIntoDay*n/t.realMsPerBusinessDay)}function B(e,t){return t.realMsPerBusinessDay-e.msIntoDay}function Ee(e,t,n){if(!Number.isSafeInteger(t)||t<0)throw RangeError(`elapsed time must be whole milliseconds, 0 or more (got ${t})`);if(t>30*n.realMsPerBusinessDay)throw RangeError(`elapsed time must be at most 30 business days (got ${t} ms)`);let r=[],{day:i,msIntoDay:a}=e,o=t;for(;o>=n.realMsPerBusinessDay-a;)o-=n.realMsPerBusinessDay-a,r.push({type:`dayEnded`,day:i}),i+=1,a=0,r.push({type:`dayStarted`,day:i});return a+=o,r.length===0&&t===0?{clock:e,events:r}:{clock:{day:i,msIntoDay:a},events:r}}var De=Object.freeze({holds:Object.freeze([]),uses:Object.freeze([]),changes:Object.freeze([]),nextHoldSeq:1});function Oe(e,t){return 0-I(e,j(t,`reserve`))}function ke(e,t,n){for(let[r,i]of[[`total`,e],[`unsettled`,t],[`reserve`,n]])if(!Number.isSafeInteger(i)||i<0)throw RangeError(`${r} must be a whole number of pence, 0 or more (got ${i})`);let r=Math.min(e,t),i=Math.min(e-r,n);return{fromUnsettled:r,fromReserve:i,fromCash:e-r-i}}function Ae(e,t){let n=0;for(let r of e.uses)r.holdId===t.id&&(n+=r.amount);return t.amount-n}function je(e,t,n,r,i){if(n===0)return e;if(!(n>0))throw RangeError(`a reserve use must be above zero (got ${n})`);let a=n,o=[];for(let n of e.reserves.holds){if(a===0)break;if(n.merchantId!==t||n.releasedDay!==null)continue;let s=Math.min(a,Ae(e.reserves,n));s<=0||(o.push({holdId:n.id,merchantId:t,chargebackId:r,amount:s,day:i}),a-=s)}if(a>0)throw RangeError(`the reserve held from ${t} cannot cover ${n}`);return{...e,reserves:{...e.reserves,uses:[...e.reserves.uses,...o]}}}function Me(e,t,n,r){return t<=0?0:e.kind===`rolling`?D(t,e.bps):Math.min(D(t,r.fixedHoldBps),Math.max(0,e.targetPence-n))}function Ne(e,t,n){return t.failedDay===null?e.releaseDay===null?t.leftDay===null?null:t.leftDay+n.fixedReleaseAfterDays:e.releaseDay:t.failedDay+n.failedReleaseAfterDays}function Pe(e,t,n,r,i,a){if(!(n>0))throw RangeError(`a reserve hold must be above zero (got ${n})`);let{ledger:o,posting:s}=F(e.ledger,{day:r.day,minute:r.minute,memo:`Reserve hold from ${t.name}'s payout, batch ${r.batchId}`,lines:[{account:j(t.id,`unsettled`),amount:n},{account:j(t.id,`reserve`),amount:-n}]}),c=t.reserve.kind,l={id:`hold-${e.reserves.nextHoldSeq}`,merchantId:t.id,kind:c,amount:n,batchId:r.batchId,takenDay:r.day,postingId:s.id,releaseDay:c===`rolling`?r.day+i.reserves.rollingHoldDays:null,releasedDay:null,releasePostingId:null};return a.push({type:`reserveHeld`,holdId:l.id,merchantId:t.id,amount:n,batchId:r.batchId,releaseDay:l.releaseDay,postingId:s.id}),{...e,ledger:o,reserves:{...e.reserves,holds:[...e.reserves.holds,l],nextHoldSeq:e.reserves.nextHoldSeq+1}}}function Fe(e,t){return t.failedDay!==null||e.releaseDay===null}function Ie(e){let t=new Set;for(let n of e.disputes.items)(n.status===`open`||n.status===`fighting`)&&t.add(n.merchantId);return t}function Le(e,t,n){let r=[],i=new Map(e.merchants.map(e=>[e.id,e])),a=Ie(e),o=e.ledger,s=!1,c=e.reserves.holds.map(c=>{if(c.releasedDay!==null)return c;let l=i.get(c.merchantId);if(l===void 0)throw RangeError(`hold ${c.id} is for unknown merchant ${c.merchantId}`);let u=Ne(c,l,n.reserves);if(u===null||u>t||a.has(l.id)&&Fe(c,l))return c;let d=Ae(e.reserves,c);if(d===0)return c;let f=F(o,{day:t,minute:n.clock.openMinute,memo:`Reserve release to ${l.name}: hold ${c.id} from day ${c.takenDay}`,lines:[{account:j(l.id,`reserve`),amount:d},{account:`cash`,amount:-d}]});return o=f.ledger,s=!0,r.push({type:`reserveReleased`,holdId:c.id,merchantId:l.id,amount:d,postingId:f.posting.id}),{...c,releasedDay:t,releasePostingId:f.posting.id}});return s?{state:{...e,ledger:o,reserves:{...e.reserves,holds:c}},events:r}:{state:e,events:r}}function Re(e){if(typeof e!=`object`||!e)return!1;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function ze(e,t){if(!Re(e))return`reserve must be a setting`;if(e.kind===`rolling`){if(Object.keys(e).length!==2||!Object.hasOwn(e,`bps`))return`a rolling reserve takes only a share in basis points`;let n=e.bps;return!Number.isSafeInteger(n)||n<0||n>t.maxRollingBps?`a rolling reserve's share must be a whole number of basis points from 0 to ${t.maxRollingBps}`:{kind:`rolling`,bps:n}}if(e.kind===`fixed`){if(Object.keys(e).length!==2||!Object.hasOwn(e,`targetPence`))return`a fixed reserve takes only a target in pence`;let n=e.targetPence;return!Number.isSafeInteger(n)||n<=0||n>t.maxFixedTargetPence?`a fixed reserve's target must be a whole number of pence from 1 to ${t.maxFixedTargetPence}`:{kind:`fixed`,targetPence:n}}return`reserve kind must be rolling or fixed`}function Be(e,t){return e.kind===`rolling`?t.kind===`rolling`&&e.bps===t.bps:t.kind===`fixed`&&e.targetPence===t.targetPence}function Ve(e,t,n){if(typeof t!=`string`||t.length===0||t.length>32)return`merchant id must be 1 to 32 characters`;let r=e.merchants.find(e=>e.id===t);return r===void 0?`no merchant ${t}`:r.status===`active`?Be(r.reserve,n)?`${r.name}'s reserve is already set so`:null:`${r.name} has ${r.status}`}function He(e,t,n,r){let i=Ve(e,t,n);if(i!==null)throw RangeError(i);let a=e.merchants.find(e=>e.id===t),o={merchantId:t,day:e.clock.day,minute:z(e.clock,r.clock),from:a.reserve,to:n};return{state:{...e,merchants:e.merchants.map(e=>e.id===t?{...e,reserve:n}:e),reserves:{...e.reserves,changes:[...e.reserves.changes,o]}},events:[{type:`reserveChanged`,merchantId:t,from:a.reserve,to:n}]}}function Ue(e,t){return e.reserves.changes.filter(e=>e.merchantId===t).length}function We(e,t){return e.types[t]}function Ge(e,t){return pe(e,t.minBps,t.maxBps)}function Ke(e,t,n){let r=We(t,n.type),i=e,a=be(i,n.type,n.takenNames);i=a.rng;let o=pe(i,t.monthsTrading.min,t.monthsTrading.max);i=o.rng;let s=Ge(i,r.fraudBps);i=s.rng;let c=Ge(i,r.disputeBps);i=c.rng;let l=Ge(i,r.refundBps);i=l.rng;let u=Ge(i,r.failureBps);return i=u.rng,{merchant:{id:n.id,name:a.value,type:n.type,monthsTrading:o.value,firstPaymentDay:n.firstPaymentDay,satisfaction:t.satisfactionStart,status:`active`,leftDay:null,failedDay:null,reserve:n.reserve,profile:{fraudBps:s.value,disputeBps:c.value,refundBps:l.value,failureBps:u.value}},rng:i}}function qe(e,t,n){let r=[],i=new Set,a=e;for(let e of h)for(let o=0;o<t.types[e].startingCount;o++){let o=Ke(a,t,{id:`m${r.length+1}`,type:e,firstPaymentDay:1,takenNames:i,reserve:n.starting[e]});a=o.rng,i.add(o.merchant.name),r.push(o.merchant)}return{merchants:r,rng:a}}function Je(e,t){let n=Math.min(100,Math.max(0,e.satisfaction+t));return n===e.satisfaction?e:{...e,satisfaction:n}}function Ye(e,t,n){let r=[],i=e.merchantRng,a=n.merchants.leaveBelowSatisfaction,o=e.merchants.map(o=>{if(o.status!==`active`||o.firstPaymentDay>t)return o;let s=me(i,o.profile.failureBps);if(i=s.rng,s.value){let i=0-I(e.ledger,j(o.id,`unsettled`));return r.push({type:`merchantFailed`,merchantId:o.id,day:t,withheld:Math.max(0,i),reserveHeld:Oe(e.ledger,o.id),reserveReleaseDay:t+n.reserves.failedReleaseAfterDays}),{...o,status:`failed`,failedDay:t}}return o.satisfaction<a?(r.push({type:`merchantLeft`,merchantId:o.id,day:t,satisfaction:o.satisfaction,threshold:a}),{...o,status:`left`,leftDay:t}):o});return r.length===0&&i===e.merchantRng?{state:e,events:r}:{state:{...e,merchantRng:i,merchants:r.length===0?e.merchants:o},events:r}}var Xe=e=>ue((e^0x6a09e667)>>>0);function Ze(e,t,n){return{rng:Xe(e),enabled:t,applications:[],nextDay:n.onboarding.firstApplicationDay,nextId:1}}function Qe(e){return e.onboarding??{rng:Xe(e.seed),enabled:!0,applications:[],nextDay:1,nextId:1}}function $e(e){return Qe(e).applications.filter(e=>e.status===`pending`)}function et(e,t){return Qe(e).applications.find(e=>e.id===t)}function tt(e,t){return Math.min(1e4,E(e,t.onboarding.unsoundRateMultipleBps,1e4))}function nt(e,t){let n=e.profile;return e.truth.sound?n:{fraudBps:tt(n.fraudBps,t),disputeBps:tt(n.disputeBps,t),refundBps:n.refundBps,failureBps:tt(n.failureBps,t)}}function rt(e,t){let n=t.merchants.types[e];return n.paymentsPerDay*n.averageTicketPence*t.onboarding.businessDaysPerMonth}function it(e){return e.merchants.filter(e=>e.status===`active`).length+$e(e).length}function at(e,t,n){return me(e,t?n.soundBps:n.unsoundBps)}function ot(e,t){return _e.some(n=>ve[e].some(e=>!t.has(`${n} ${e}`)))}function st(e,t,n){let r=n.onboarding,i=new Set([...e.merchants.map(e=>e.name),...$e(e).map(e=>e.name)]),a=h.filter(e=>r.typeWeights[e]>0&&ot(e,i)),o=a.reduce((e,t)=>e+r.typeWeights[t],0);if(o===0)return null;let s=Qe(e).rng,c=fe(s,o);s=c.rng;let l=c.value,u=a.find(e=>(l-=r.typeWeights[e])<0),d=me(s,r.unsoundBps[u]);s=d.rng;let f=!d.value,p=at(s,f,r.newBusiness);s=p.rng;let m=n.merchants.monthsTrading,g=p.value?{min:m.min,max:r.newBusinessMonths-1}:{min:r.newBusinessMonths,max:m.max},_=pe(s,g.min,g.max);s=_.rng;let v=at(s,f,r.websiteConcerns);s=v.rng;let y=at(s,f,r.directorFlagged);s=y.rng;let b=Ke(s,n.merchants,{id:`applicant`,type:u,firstPaymentDay:t+1,takenNames:i,reserve:n.reserves.starting[u]});s=b.rng;let x=n.merchants.types[u];return{application:{id:`app-${Qe(e).nextId}`,name:b.merchant.name,type:u,arrivedDay:t,expiresDay:t+r.openDays,signals:{monthsTrading:_.value,websiteCheck:v.value?`concerns`:`consistent`,directorCheck:y.value?`flagged`:`clear`,expectedMonthlyVolumePence:rt(u,n),averageTicketPence:x.averageTicketPence},truth:{sound:f},profile:b.merchant.profile,status:`pending`,decision:null},rng:s}}function ct(e,t){let n=Qe(e);return{...e,onboarding:{...n,applications:n.applications.map(e=>e.id===t.id?t:e)}}}function lt(e,t){if(typeof t!=`string`)return`application id must be text`;let n=et(e,t);return n===void 0?`no application ${t.slice(0,32)}`:n.status===`pending`?null:`application ${n.id} is already ${n.status}`}function ut(e,t,n,r,i){let a=lt(e,t);if(a!==null)throw RangeError(a);let o=et(e,t),s=e.clock.day,c={id:`m${e.merchants.length+1}`,name:o.name,type:o.type,monthsTrading:o.signals.monthsTrading,firstPaymentDay:s+1,satisfaction:i.merchants.satisfactionStart,status:`active`,leftDay:null,failedDay:null,reserve:n,profile:nt(o,i)},l={day:s,minute:z(e.clock,i.clock),by:r,action:`approve`,reserve:n,merchantId:c.id};return{state:ct({...e,merchants:[...e.merchants,c]},{...o,status:`approved`,decision:l}),events:[{type:`applicationApproved`,applicationId:t,merchantId:c.id,by:r,firstPaymentDay:c.firstPaymentDay}]}}function dt(e,t,n,r){let i=lt(e,t);if(i!==null)throw RangeError(i);let a=et(e,t),o={day:e.clock.day,minute:z(e.clock,r.clock),by:n,action:`decline`,reserve:null,merchantId:null};return{state:ct(e,{...a,status:`declined`,decision:o}),events:[{type:`applicationDeclined`,applicationId:t,by:n}]}}function ft(e,t,n){return ut(e,t.id,n.reserves.starting[t.type],`preApproved`,n)}function pt(e,t,n){let r=Qe(e);if(t<r.nextDay)return{state:e,events:[]};let i=t+n.onboarding.everyDays;if(it(e)>=n.onboarding.maxMerchants)return{state:{...e,onboarding:{...r,nextDay:i}},events:[]};let a=st(e,t,n);if(a===null)return{state:{...e,onboarding:{...r,nextDay:i}},events:[]};let o={...e,onboarding:{...r,rng:a.rng,nextDay:i,nextId:r.nextId+1,applications:[...r.applications,a.application]}},s=[{type:`applicationArrived`,applicationId:a.application.id,day:t}];if(r.enabled)return{state:o,events:s};let c=ft(o,a.application,n);return{state:c.state,events:[...s,...c.events]}}function mt(e,t){let n=[],r=Qe(e),i=r.applications.map(e=>e.status!==`pending`||e.expiresDay>t?e:(n.push({type:`applicationWithdrawn`,applicationId:e.id,day:t}),{...e,status:`withdrawn`}));return n.length===0?{state:e,events:n}:{state:{...e,onboarding:{...r,applications:i}},events:n}}function ht(e,t,n){let r=Qe(e);if(r.enabled===t)return{state:e,events:[]};let i={...e,onboarding:{...r,enabled:t}},a=[];if(!t)for(let e of $e(i)){let t=ft(i,e,n);i=t.state,a.push(...t.events)}return{state:i,events:a}}function gt(e,t){return t!==`applications`||Qe(e).enabled}function _t(e,t,n){return gt(e,n.staff.roles[t].station)}var vt=[`reviewPayment`,`respondChargeback`,`runSettlement`];function yt(e){return{rng:ue((e^0x5be0cd19)>>>0),jobs:{reviewPayment:!1,respondChargeback:!1,runSettlement:!1},unlocked:null,prompt:!1,candidates:[],members:[],former:[],nextId:1}}function bt(e){return e.staff.members.length>0||e.staff.former.length>0}function xt(e,t,n){let r=n.staff.roles[e];return{salaryPence:r.salaryBasePence+r.salaryPerSkillPence*(t-1),capacity:r.capacityBase+r.capacityPerSkill*(t-1)}}function St(e,t){return new Set([...e.members.map(e=>e.name),...e.candidates.filter(e=>e.role!==t).map(e=>e.name)])}function Ct(e,t,n){let r=n.staff,i=St(e,t),a=e.rng,o=e.nextId,s=pe(a,r.candidatesPerRole.min,r.candidatesPerRole.max);a=s.rng;let c=[];for(let e=0;e<s.value;e++){let e=R(a,i),s=pe(e.rng,1,r.maxSkill),l=pe(s.rng,-r.salaryNoisePence,r.salaryNoisePence);a=l.rng,i.add(e.value);let u=xt(t,s.value,n);c.push({id:`staff-${o++}`,role:t,name:e.value,skill:s.value,salaryPence:u.salaryPence+l.value,capacity:u.capacity})}let l=e.candidates.filter(e=>e.role!==t);return{...e,rng:a,nextId:o,candidates:[...l,...c]}}function wt(e,t,n,r){if(e.staff.unlocked!==null)return{state:e,events:[]};let i={...e.staff,unlocked:{...t,why:n},prompt:!bt(e)};for(let t of b)_t(e,t,r)&&(i=Ct(i,t,r));return{state:{...e,staff:i},events:[{type:`hiringUnlocked`,why:n,...t}]}}function Tt(e,t,n,r){let i=e.staff.jobs[t]?e.staff.jobs:{...e.staff.jobs,[t]:!0},a=i===e.staff.jobs?e:{...e,staff:{...e.staff,jobs:i}};return vt.every(e=>i[e])?wt(a,n,`coreJobs`,r):{state:a,events:[]}}function Et(e,t,n){return t<n.staff.unlockByDay?{state:e,events:[]}:wt(e,{day:t,minute:n.clock.cutoffMinute},`dayEnd`,n)}function Dt(e,t,n){if(typeof t!=`string`)return`candidate id must be text`;if(e.staff.unlocked===null)return`hiring has not unlocked yet`;let r=e.staff.candidates.find(e=>e.id===t);return r===void 0?`no candidate ${t}`:_t(e,r.role,n)?null:`the ${n.staff.roles[r.role].name} role has no queue: merchants arrive pre-approved`}function Ot(e,t,n,r){let i=Dt(e,t,r);if(i!==null)throw RangeError(i);let a=e.staff.candidates.find(e=>e.id===t),o={...a,hiredDay:n.day,hiredMinute:n.minute},s=Ct({...e.staff,prompt:!1,members:[...e.staff.members,o]},a.role,r);return{state:{...e,staff:s},events:[{type:`staffHired`,staffId:o.id,role:o.role,salaryPence:o.salaryPence}]}}function kt(e){if(!e.staff.prompt)throw RangeError(`no hiring prompt is showing`);return{state:{...e,staff:{...e.staff,prompt:!1}},events:[{type:`hirePromptDismissed`}]}}var At=Object.freeze({assessments:Object.freeze([]),reviews:Object.freeze([]),founderLoans:Object.freeze([]),deferredTermination:null,runEnd:null}),jt=e=>y.indexOf(e),Mt=(e,t)=>jt(e)>=jt(t)?e:t;function Nt(e,t){if(!Number.isSafeInteger(e)||e<1)throw RangeError(`day must be a whole number from 1 (got ${e})`);return Pt(Math.floor((e-1)/t.monitoringPeriodDays)+1,t)}function Pt(e,t){let n=t.monitoringPeriodDays;return{period:e,fromDay:(e-1)*n+1,toDay:e*n}}function Ft(e,t,n){if(e<n.minChargebacks)return`standard`;let r=n=>e*C>=n*t;return r(n.excessiveBps)?`excessive`:r(n.earlyWarningBps)?`earlyWarning`:`standard`}function It(e,t,n){let r=e=>e>=t.fromDay&&e<=t.toDay,i=0;for(let t of e.disputes.items)r(t.arrivedDay)&&(i+=1);let a=0;for(let t of e.settlement.batches)r(t.day)&&(a+=t.paymentIds.length);return{...t,chargebacks:i,settled:a,ratioBps:a===0?null:E(i,C,a),applies:i>=n.bank.minChargebacks,band:Ft(i,a,n.bank)}}function Lt(e,t){return It(e,Nt(e.clock.day,t.bank),t)}function Rt(e){return I(e.ledger,`collateral`)}function zt(e,t){let n=t.bank,r=e.clock.day,i=Math.max(1,r-n.collateralVolumeDays+1),a=0;for(let t of e.settlement.batches)if(!(t.day<i||t.day>r))for(let e of t.merchants)a+=e.gross;let o=Lt(e,t).band,s=e.bank.reviews[e.bank.reviews.length-1],c=s===void 0?`standard`:s.band,l=Mt(o,c),u=n.collateralBps[l],d=D(a,u);return{fromDay:i,toDay:r,volume:a,ratioBand:o,reviewBand:c,band:l,bps:u,byVolume:d,minimum:n.collateralMinPence,required:Math.max(d,n.collateralMinPence)}}function Bt(e,t){if(e===void 0)return[{kind:`first`}];let n=[];return jt(t.band)>jt(e.band)&&n.push({kind:`band`,from:e.band,to:t.band,source:t.reviewBand===t.band&&jt(t.reviewBand)>jt(t.ratioBand)?`review`:`ratio`}),t.volume>e.volume&&n.push({kind:`volume`,from:e.volume,to:t.volume}),n}function Vt(e,t,n,r){let i=zt(e,r),a=Rt(e),o=Math.max(0,i.required-a),s=e.bank.assessments[e.bank.assessments.length-1],c=o>0?Bt(s,i):[],l=`Collateral top-up to the sponsor bank at ${t}`,u=e=>({...i,...n,batchId:t,heldBefore:a,topUp:o,postingId:e,reasons:c});if(o===0)return{state:Qt(e,{assessments:[...e.bank.assessments,u(null)]}),events:[]};let d=Jt(e,o,n,l);e=d.state;let f=I(e.ledger,`cash`);if(f<o)return Xt(Qt(e,{assessments:[...e.bank.assessments,u(null)]}),`cashShortfall`,n,{what:`collateral`,memo:l,amount:o,cashBefore:f,postingId:null},null);let p=F(e.ledger,{...n,memo:l,lines:[{account:`collateral`,amount:o},{account:`cash`,amount:-o}]});return{state:Qt({...e,ledger:p.ledger},{assessments:[...e.bank.assessments,u(p.posting.id)]}),events:[...d.events,{type:`collateralToppedUp`,batchId:t,required:i.required,heldBefore:a,amount:o,postingId:p.posting.id,reasons:c}]}}function Ht(e,t,n){return e===`standard`?`pass`:e===`earlyWarning`?`warning`:t>=n.terminateAfterExcessive?`termination`:`fine`}function Ut(e,t,n){let r=n.bank,i=Nt(t,r);if(i.toDay!==t)return{state:e,events:[]};let a=It(e,i,n),o=e.bank.reviews[e.bank.reviews.length-1],s=a.band===`excessive`?(o?.excessiveInARow??0)+1:0,c=Ht(a.band,s,r),l=bt(e),u=e.bank.deferredTermination,d=l&&u!==null&&c!==`pass`&&c!==`termination`,f=c===`termination`&&!l?`terminationDeferred`:d?`termination`:c,p=d?u:null,m=f===`pass`?null:f===`terminationDeferred`?u??i.period:u,h=n.clock.cutoffMinute,g={earlyWarningBps:r.earlyWarningBps,excessiveBps:r.excessiveBps,minChargebacks:r.minChargebacks,terminateAfterExcessive:r.terminateAfterExcessive},_=f===`fine`?r.finePence:0,v=e=>({...a,day:t,minute:h,outcome:f,excessiveInARow:s,thresholds:g,fine:_,finePostingId:e,deferredFrom:p});e=Qt(e,{deferredTermination:m});let y=e=>({type:`bankReviewed`,period:e.period,outcome:f,chargebacks:e.chargebacks,settled:e.settled,ratioBps:e.ratioBps,band:e.band,fine:_,postingId:e.finePostingId}),b={day:t,minute:h};if(f===`termination`){let t=v(null),n=Xt(Qt(e,{reviews:[...e.bank.reviews,t]}),`terminated`,b,null,t.period);return{state:n.state,events:[y(t),...n.events]}}if(_===0){let t=v(null);return{state:Qt(e,{reviews:[...e.bank.reviews,t]}),events:[y(t)]}}let x=`Sponsor bank fine for monitoring period ${i.period}: chargeback ratio excessive`,S=Jt(e,_,b,x);e=S.state;let C=I(e.ledger,`cash`);if(C<_){let t=v(null),n=Xt(Qt(e,{reviews:[...e.bank.reviews,t]}),`cashShortfall`,b,{what:`fine`,memo:x,amount:_,cashBefore:C,postingId:null},null);return{state:n.state,events:[y(t),...n.events]}}let w=F(e.ledger,{...b,memo:x,lines:[{account:`fines`,amount:_},{account:`cash`,amount:-_}]}),T=v(w.posting.id);return{state:Qt({...e,ledger:w.ledger},{reviews:[...e.bank.reviews,T]}),events:[...S.events,y(T)]}}var Wt=e=>{let t=0;for(let n of e.lines)n.account===`cash`&&(t+=n.amount);return t};function Gt(e){let t=new Map;for(let n of e.settlement.batches)for(let e of n.merchants)e.postingId!==null&&t.set(e.postingId,n.id);let n=[],r,i=0;for(let a of e.ledger.postings){let e=Wt(a),o=t.get(a.id);if(o===void 0&&e===0)continue;let s={postingId:a.id,seq:a.seq,day:a.day,minute:a.minute,memo:a.memo,change:e};if(o!==void 0&&o===r){i+=1;let t=n[n.length-1];n[n.length-1]={...s,memo:`Settlement ${o}: ${i} merchant lines netted`,change:t.change+e}}else r=o,i=1,n.push(s)}return n}function Kt(e,t){if(t.bank.runEnd!==null||t===e)return{state:t,events:[]};if(!bt(t))return Yt(e,t);let n=e.ledger.nextSeq,r=0,i=null;for(let e of Gt(t)){if(r>=0&&r+e.change<0){let a={what:`posting`,memo:e.memo,amount:-e.change,cashBefore:r,postingId:e.postingId},o={day:e.day,minute:e.minute};if(e.seq>=n)return Xt(t,`cashShortfall`,o,a,null);i={debit:a,at:o}}r+=e.change}return r<0&&i!==null?Xt(t,`cashShortfall`,i.at,i.debit,null):{state:t,events:[]}}function qt(e,t,n,r){if(bt(e))throw RangeError(`the founder lends only before the first hire`);let i=F(e.ledger,{...n,memo:`Founder loan to cover ${r}`,lines:[{account:`cash`,amount:t},{account:`founderLoan`,amount:-t}]}),a={...n,amount:t,postingId:i.posting.id,covers:r};return{state:Qt({...e,ledger:i.ledger},{founderLoans:[...e.bank.founderLoans,a]}),events:[{type:`founderLoanDrawn`,amount:t,postingId:i.posting.id}]}}function Jt(e,t,n,r){let i=t-I(e.ledger,`cash`);return i<=0||bt(e)?{state:e,events:[]}:qt(e,i,n,`“${r}”`)}function Yt(e,t){let n=I(t.ledger,`cash`);if(n>=0)return{state:t,events:[]};let r=0,i;for(let n of Gt(t))i===void 0&&n.seq>=e.ledger.nextSeq&&r>=0&&r+n.change<0&&(i=n),r+=n.change;let a=i??Gt(t)[Gt(t).length-1];return qt(t,-n,{day:a.day,minute:a.minute},`“${a.memo}”`)}function Xt(e,t,n,r,i){if(e.bank.runEnd!==null)throw RangeError(`the run has already ended`);if(!bt(e))throw RangeError(`the run cannot end before the first hire`);return{state:Qt(e,{runEnd:{...n,cause:t,debit:r,period:i,chain:Zt(e,t,n,r)}}),events:[{type:`runEnded`,cause:t,...n}]}}function Zt(e,t,n,r){let i=e=>({kind:`review`,period:e.period,day:e.day,minute:e.minute});if(t===`terminated`){let t=e.bank.reviews,n=t.length;for(;n>0&&t[n-1].outcome!==`pass`;)--n;return t.slice(n).map(i).slice(-20)}let a=Math.max(1,n.day-1),o=[],s=0;for(let t of Gt(e))s+=t.change,t.day<a||t.change>=0||o.push({kind:`posting`,postingId:t.postingId,day:t.day,minute:t.minute,memo:t.memo,cashChange:t.change,cashAfter:s});for(let t of e.bank.reviews){if(t.day<a||t.outcome===`pass`)continue;let e=o.findIndex(e=>e.day>t.day||e.day===t.day&&e.minute>t.minute||e.kind===`posting`&&e.postingId===t.finePostingId);o.splice(e===-1?o.length:e,0,i(t))}return r!==null&&r.postingId===null&&o.push({kind:`uncovered`,...n,debit:r}),o.slice(-20)}function Qt(e,t){return{...e,bank:{...e.bank,...t}}}var $t=`A refund is the merchant choosing to give a customer their money back. It comes out of the merchant’s own funds and goes back to the cardholder in the next settlement batch, with no chargeback fee, and it does not count towards your chargeback ratio. A chargeback is the cardholder’s bank taking the money back: it costs a fee, counts towards the ratio, and if it is lost it is recovered from the merchant’s unsettled funds, then its reserve, and only then from your cash.`;function en(e){return{rng:ue((e^0xbb67ae85)>>>0),scheduled:[],items:[],nextSeq:1}}function tn(e,t,n){if(t.status!==`captured`||t.decision===null)throw RangeError(`payment ${t.id} is not captured`);if(t.truth.fraudulent||t.truth.disputed)return e;let r=e.merchants.find(e=>e.id===t.merchantId);if(r===void 0)throw RangeError(`no merchant ${t.merchantId}`);let i=me(e.refunds.rng,r.profile.refundBps);if(!i.value)return{...e,refunds:{...e.refunds,rng:i.rng}};let a=pe(i.rng,n.refunds.delayDays.min,n.refunds.delayDays.max);if(a.value<1)throw RangeError(`refund delay ${a.value} is the day of approval`);let o=t.decision.day,s={paymentId:t.id,approvedDay:o,refundDay:o+a.value};return{...e,refunds:{...e.refunds,rng:a.rng,scheduled:[...e.refunds.scheduled,s]}}}function nn(e,t,n,r){if(t.status!==`captured`)throw RangeError(`payment ${t.id} is not captured`);if(e.refunds.items.some(e=>e.paymentId===t.id))throw RangeError(`payment ${t.id} is already refunded`);if(e.disputes.items.some(e=>e.paymentId===t.id))throw RangeError(`payment ${t.id} is already charged back`);let i=e.merchants.find(e=>e.id===t.merchantId),a=t.signals.amount,o=`refund-${e.refunds.nextSeq}`,{ledger:s,posting:c}=F(e.ledger,{...n,memo:`Refund ${o} of ${t.id} by ${i.name}: back to the cardholder in the next settlement, no fee`,lines:[{account:j(i.id,`unsettled`),amount:a},{account:`networkSettlement`,amount:-a}]}),l={id:o,paymentId:t.id,merchantId:i.id,amount:a,...n,postingId:c.id,batchId:null};return r.push({type:`refundMade`,refundId:o,paymentId:t.id,merchantId:i.id,amount:a,postingId:c.id}),{...e,ledger:s,refunds:{...e.refunds,items:[...e.refunds.items,l],nextSeq:e.refunds.nextSeq+1}}}function rn(e,t,n){let r=e.refunds.scheduled.filter(e=>e.refundDay<=t);if(r.length===0)return{state:e,events:[]};let i=[],a={...e,refunds:{...e.refunds,scheduled:e.refunds.scheduled.filter(e=>e.refundDay>t)}};for(let e of r){let r=a.payments.items.find(t=>t.id===e.paymentId);if(r===void 0)throw RangeError(`no payment ${e.paymentId}`);a.merchants.find(e=>e.id===r.merchantId)?.status!==`failed`&&(a=nn(a,r,{day:t,minute:n.clock.openMinute},i))}return{state:a,events:i}}function an(e,t){return e.refunds.items.filter(e=>e.merchantId===t&&e.batchId===null)}var on=Object.freeze({batches:Object.freeze([]),missed:Object.freeze([]),lastRunDay:null,nextBatchSeq:1});function sn(e){let t=new Set;for(let n of e.settlement.batches)for(let e of n.paymentIds)t.add(e);let n=e.payments.items.filter(e=>e.status===`captured`&&!t.has(e.id)),r=e=>Number((e.capturePostingId??`p0`).slice(1));return n.sort((e,t)=>r(e)-r(t))}var cn={refunds:0,recoveries:0,carried:0};function ln(e,t,n,r,i=cn){let a=t.reduce((e,t)=>e+t.signals.amount,0),o=D(a,We(r.merchants,e.type).mscBps),s=D(a,r.payments.interchangeAndSchemeBps),{refunds:c,recoveries:l,carried:u}=i,d=u+a-c-l-o,f=e.status===`failed`,p=f?0:Me(e.reserve,d,n,r.reserves);return{merchantId:e.id,captures:t.length,gross:a,msc:o,interchange:s,margin:o-s,refunds:c,recoveries:l,carried:u,reserveHold:p,payout:f?0:Math.max(0,d-p)}}function un(e,t){let n=[];for(let r of e.settlement.batches)if(r.paidDay===null)for(let e of r.merchants)e.merchantId===t&&e.payout-e.recovered>0&&n.push({batchId:r.id,amount:e.payout-e.recovered});return n}function dn(e,t){return e.disputes.items.filter(e=>e.merchantId===t&&e.recovery!==null&&e.recovery.fromNextBatch>0&&e.recovery.batchId===null)}function fn(e,t,n){let r=e.merchants.find(e=>e.id===t);if(r===void 0)throw RangeError(`no merchant ${t}`);let i=0-I(e.ledger,j(t,`unsettled`)),a=un(e,t).reduce((e,t)=>e+t.amount,0),o=D(sn(e).filter(e=>e.merchantId===t).reduce((e,t)=>e+t.signals.amount,0),We(n.merchants,r.type).mscBps),s=Math.max(0,i-a-o);return{payouts:a,nextBatch:s,total:a+s}}function pn(e,t,n,r){let i=fn(e,t,r);if(!(n>=0)||n>i.total)throw RangeError(`${t}'s unsettled funds cannot cover ${n}`);let a=Math.min(n,i.payouts),o=a;if(a===0)return{state:e,fromPayouts:0,fromNextBatch:n};let s=e.settlement.batches.map(e=>{if(e.paidDay!==null||a===0)return e;let n=!1,r=e.merchants.map(e=>{if(e.merchantId!==t||a===0)return e;let r=Math.min(a,e.payout-e.recovered);return r<=0?e:(a-=r,n=!0,{...e,recovered:e.recovered+r})});return n?{...e,merchants:r}:e});return{state:{...e,settlement:{...e.settlement,batches:s}},fromPayouts:o,fromNextBatch:n-o}}function mn(e,t){let n=sn(e),r=[];for(let i of e.merchants){let a=n.filter(e=>e.merchantId===i.id),o=an(e,i.id).reduce((e,t)=>e+t.amount,0),s=dn(e,i.id).reduce((e,t)=>e+(t.recovery?.fromNextBatch??0),0);if(a.length===0&&o===0&&s===0)continue;let c=a.reduce((e,t)=>e+t.signals.amount,0),l=0-I(e.ledger,j(i.id,`unsettled`))-un(e,i.id).reduce((e,t)=>e+t.amount,0)-c+o+s;r.push(ln(i,a,Oe(e.ledger,i.id),t,{refunds:o,recoveries:s,carried:l}))}return r}function hn(e){return e.settlement.lastRunDay===e.clock.day?`settlement already ran on day ${e.clock.day}; later captures go in the next business day's batch`:null}var gn=e=>e.filter(e=>e.amount!==0);function _n(e,t,n=`player`){let r=hn(e);if(r!==null)throw RangeError(r);let i=e.clock.day,a=z(e.clock,t.clock),o=`batch-${e.settlement.nextBatchSeq}`,s=sn(e),c=mn(e,t),l=[],u=[],d=e,f=[];for(let e of c){let n=d.merchants.find(t=>t.id===e.merchantId),r=j(n.id,`unsettled`),s=gn([{account:`networkSettlement`,amount:e.refunds-e.gross},{account:`cash`,amount:e.gross-e.interchange-e.refunds},{account:r,amount:e.msc},{account:`margin`,amount:-e.margin}]),c=null;if(s.length>0){let t=F(d.ledger,{day:i,minute:a,memo:`Settlement ${o}: ${n.name}, ${e.captures} capture${e.captures===1?``:`s`}${e.refunds>0?`, ${vn(an(d,n.id).length,`refund`)} netted`:``}`,lines:s});d={...d,ledger:t.ledger},c=t.posting.id}let l=null;e.reserveHold>0&&(d=Pe(d,n,e.reserveHold,{batchId:o,day:i,minute:a},t,u),l=d.reserves.holds[d.reserves.holds.length-1].id),f.push({...e,recovered:0,postingId:c,holdId:l,payoutPostingId:null})}d=yn(d,new Set(c.map(e=>e.merchantId)),o);let p={id:o,day:i,minute:a,by:n,paymentIds:s.map(e=>e.id),merchants:f,payoutDay:i+1,paidDay:null};return l.push({type:`settlementRan`,batchId:o,day:i,payoutDay:p.payoutDay,captures:s.length,payout:f.reduce((e,t)=>e+t.payout,0),margin:f.reduce((e,t)=>e+t.margin,0)}),l.push(...u),d={...d,settlement:{...d.settlement,batches:[...d.settlement.batches,p],lastRunDay:i,nextBatchSeq:d.settlement.nextBatchSeq+1}},{state:d,events:l}}var vn=(e,t)=>`${e} ${t}${e===1?``:`s`}`;function yn(e,t,n){let r=e.refunds.items.map(e=>e.batchId===null&&t.has(e.merchantId)?{...e,batchId:n}:e),i=e.disputes.items.map(e=>e.recovery!==null&&e.recovery.fromNextBatch>0&&e.recovery.batchId===null&&t.has(e.merchantId)?{...e,recovery:{...e.recovery,batchId:n}}:e);return{...e,refunds:{...e.refunds,items:r},disputes:{...e.disputes,items:i}}}function bn(e,t,n){let r=[],i=e.ledger,a=!1,o=e.settlement.batches.map(o=>{if(o.paidDay!==null||o.payoutDay>t)return o;a=!0;let s=o.merchants.map(a=>{let s=a.payout-a.recovered;if(s<=0)return a;let c=e.merchants.find(e=>e.id===a.merchantId);if(c.status===`failed`)return r.push({type:`payoutWithheld`,batchId:o.id,merchantId:c.id,amount:s}),a;let l=F(i,{day:t,minute:n.clock.openMinute,memo:`Payout to ${c.name} for ${o.id}${a.recovered>0?`, less chargeback recoveries`:``}`,lines:[{account:j(c.id,`unsettled`),amount:s},{account:`cash`,amount:-s}]});return i=l.ledger,r.push({type:`payoutPaid`,batchId:o.id,merchantId:c.id,amount:s,postingId:l.posting.id}),{...a,payoutPostingId:l.posting.id}});return{...o,merchants:s,paidDay:t}});return a?{state:{...e,ledger:i,settlement:{...e.settlement,batches:o}},events:r}:{state:e,events:r}}function xn(e,t,n){if(e.settlement.lastRunDay===t)return{state:e,events:[]};let r=new Set(e.merchants.filter(e=>e.status===`failed`).map(e=>e.id)),i=mn(e,n).filter(e=>e.captures>0&&!r.has(e.merchantId));if(i.length===0)return{state:e,events:[]};let a=[],o=i.map(e=>({merchantId:e.merchantId,payout:e.payout})),s={day:t,merchants:o,total:o.reduce((e,t)=>e+t.payout,0)};a.push({type:`payoutsDelayed`,day:t,earliestPayoutDay:t+2,merchants:o,total:s.total});let c=new Set(o.map(e=>e.merchantId)),l=e.merchants.map(e=>{if(!c.has(e.id))return e;let r=Je(e,-n.merchants.latePayoutPenalty);return r!==e&&a.push({type:`merchantSatisfactionChanged`,merchantId:e.id,from:e.satisfaction,to:r.satisfaction,cause:`latePayout`,day:t}),r});return{state:{...e,merchants:l,settlement:{...e.settlement,missed:[...e.settlement.missed,s]}},events:a}}var Sn=Object.freeze({fraud:`Fraud: the cardholder says they did not make it`,goodsNotReceived:`Goods not received`,notAsDescribed:`Not as described`,duplicate:`Duplicate processing`,creditNotProcessed:`Credit not processed`}),Cn=Object.freeze({threeDsResult:`3-D Secure authentication result`,proofOfDelivery:`Proof of delivery or collection`,productDescription:`Product description and terms shown at checkout`,transactionRecords:`Records showing separate transactions`,refundRecords:`Refund and returns records`,cardholderCorrespondence:`Correspondence with the cardholder`});function wn(e){return e.charAt(0).toLowerCase()+e.slice(1)}var Tn=`lost by default: deadline missed`;function En(e){return{rng:ue((e^0x6a09e667)>>>0),scheduled:[],items:[],nextSeq:1}}function Dn(e,t,n){let r=n.baseWinBps[e];for(let i of t)r+=n.answerBps[e][i];return Math.min(C,r)}function On(e,t){return pe(e,t.min,t.max)}function kn(e,t){let n=fe(e,_.reduce((e,n)=>e+t.nonFraudReasonWeights[n],0)),r=n.value;for(let e of _)if(r-=t.nonFraudReasonWeights[e],r<0)return{value:e,rng:n.rng};throw RangeError(`reason weights do not add up`)}function An(e,t,n){if(t.status!==`captured`||t.decision===null)throw RangeError(`payment ${t.id} is not captured`);if(!t.truth.fraudulent&&!t.truth.disputed)return e;let r=n.disputes,i=e.disputes.rng,a=`fraud`;if(!t.truth.fraudulent){let e=kn(i,r);a=e.value,i=e.rng}let o=On(i,a===`fraud`?r.fraudDelayDays:r.nonFraudDelayDays);if(i=o.rng,o.value<1||o.value>r.windowDays)throw RangeError(`chargeback delay ${o.value} is outside windowDays`);let s=t.decision.day,c={paymentId:t.id,reason:a,approvedDay:s,arrivalDay:s+o.value};return{...e,disputes:{...e.disputes,rng:i,scheduled:[...e.disputes.scheduled,c]}}}function jn(e,t,n){let r=[],i=e;for(let e of v){if(e===`threeDsResult`){t.signals.threeDs===`authenticated`&&r.push(e);continue}let a=me(i,n.supplyBps[e]);i=a.rng,a.value&&r.push(e)}return{value:r,rng:i}}function Mn(e,t){let n=e.payments.items.find(e=>e.id===t);if(n===void 0)throw RangeError(`no payment ${t}`);return n}function Nn(e,t){return e.merchants.find(e=>e.id===t)?.name??t}function Pn(e,t,n){let r=e.disputes.scheduled.filter(e=>e.arrivalDay<=t);if(r.length===0)return{state:e,events:[]};let i=[],a=n.clock.openMinute,o=n.payments.chargebackFeePence,{ledger:s}=e,{rng:c,nextSeq:l}=e.disputes,u=[...e.disputes.items];for(let d of r){let r=Mn(e,d.paymentId),f=r.decision;if(r.status!==`captured`||f===null)throw RangeError(`chargeback on payment ${r.id}, which is not captured`);let p=`cb-${l}`;l+=1;let m=r.signals.amount,h=F(s,{day:t,minute:a,memo:`Chargeback ${p} on ${r.id} for ${Nn(e,r.merchantId)}: ${Sn[d.reason]}`,lines:[{account:`chargebackLosses`,amount:m},{account:`chargebackFees`,amount:o},{account:`cash`,amount:-(m+o)}]});s=h.ledger;let g=jn(c,r,n.disputes);c=g.rng;let _={id:p,paymentId:r.id,merchantId:r.merchantId,reason:d.reason,amount:m,fee:o,approvedBy:{by:f.by,day:f.day,minute:f.minute},heldBy:`player`,arrivedDay:t,deadlineDay:t+n.disputes.evidenceDays,debitPostingId:h.posting.id,available:g.value,status:`open`,response:null,outcome:null,recovery:null};u.push(_),i.push({type:`chargebackArrived`,chargebackId:p,paymentId:r.id,merchantId:r.merchantId,reason:d.reason,amount:m,fee:o,deadlineDay:_.deadlineDay,postingId:h.posting.id})}let d=e.disputes.scheduled.filter(e=>e.arrivalDay>t);return{state:{...e,ledger:s,disputes:{rng:c,scheduled:d,items:u,nextSeq:l}},events:i}}function Fn(e){return e.disputes.items.filter(e=>e.status===`open`)}function In(e,t){if(!Array.isArray(e)||e.length>v.length)return`evidence must be a list of evidence kinds`;if(e.length===0)return`a fight needs at least one piece of evidence`;let n=new Set;for(let r of e){if(typeof r!=`string`||!v.includes(r))return`evidence must be a list of evidence kinds`;let e=r;if(n.has(e))return`${Cn[e]} is given twice`;if(!t.available.includes(e))return`the merchant cannot supply ${wn(Cn[e])}`;n.add(e)}return v.filter(e=>n.has(e))}function Ln(e,t){if(typeof t!=`string`)return`chargeback id must be text`;if(t.length===0||t.length>32)return`chargeback id must be 1 to 32 characters`;let n=e.disputes.items.find(e=>e.id===t);return n===void 0?`no chargeback ${t}`:n.status===`open`?e.clock.day>n.deadlineDay?`chargeback ${t}'s deadline has passed`:null:`chargeback ${t} has already been responded to`}function Rn(e,t){return{...e,disputes:{...e.disputes,items:e.disputes.items.map(e=>e.id===t.id?t:e)}}}function zn(e,t,n,r,i){let a=e.disputes.items.find(e=>e.id===t);if(a===void 0)throw RangeError(`no chargeback ${t}`);if(a.recovery!==null)throw RangeError(`chargeback ${t} is already recovered`);if(a.status!==`accepted`&&a.status!==`lost`&&a.status!==`lostByDefault`)throw RangeError(`chargeback ${t} is not lost`);let o=a.merchantId,s=a.amount+a.fee,c=ke(s,fn(e,o,r).total,Math.max(0,Oe(e.ledger,o))),l=pn(e,o,c.fromUnsettled,r),u=je(l.state,o,c.fromReserve,t,n.day),d=c.fromUnsettled+c.fromReserve,f=null;if(d>0){let r=Math.min(a.amount,d),i=[{account:j(o,`unsettled`),amount:c.fromUnsettled},{account:j(o,`reserve`),amount:c.fromReserve},{account:`chargebackLosses`,amount:-r},{account:`chargebackFees`,amount:-(d-r)}],s=F(u.ledger,{...n,memo:`Recovery of ${t} from ${Nn(e,o)}: unsettled funds, then reserve`,lines:i.filter(e=>e.amount!==0)});u={...u,ledger:s.ledger},f=s.posting.id}let p={total:s,...c,fromPayouts:l.fromPayouts,fromNextBatch:l.fromNextBatch,batchId:null,...n,postingId:f},m=u.disputes.items.find(e=>e.id===t);return i.push({type:`chargebackRecovered`,chargebackId:t,merchantId:o,total:s,...c,postingId:f}),Rn(u,{...m,recovery:p})}function Bn(e,t,n,r=`player`){let i=Ln(e,t);if(i!==null)throw RangeError(i);let a=e.disputes.items.find(e=>e.id===t),o={day:e.clock.day,minute:z(e.clock,n.clock)},s={...a,heldBy:r,status:`accepted`,response:{action:`accept`,by:r,...o,evidence:[],winBps:0,resolveDay:null},outcome:{result:`accepted`,...o,text:`accepted`,heldBy:r,returnPostingId:null}},c=[{type:`chargebackAccepted`,chargebackId:t,by:r}];return{state:zn(Rn(e,s),t,o,n,c),events:c}}function Vn(e,t,n,r,i=`player`){let a=Ln(e,t);if(a!==null)throw RangeError(a);let o=e.disputes.items.find(e=>e.id===t),s=i!==`player`&&n.length===0?[]:In(n,o);if(typeof s==`string`)throw RangeError(s);let c=On(e.disputes.rng,r.disputes.fightResolveDays),l=e.clock.day,u=Dn(o.reason,s,r.disputes),d=l+c.value,f={...o,heldBy:i,status:`fighting`,response:{action:`fight`,by:i,day:l,minute:z(e.clock,r.clock),evidence:s,winBps:u,resolveDay:d}};return{state:Rn({...e,disputes:{...e.disputes,rng:c.rng}},f),events:[{type:`chargebackFought`,chargebackId:t,by:i,evidence:s,winBps:u,resolveDay:d}]}}function Hn(e,t,n){let r=e.disputes.items.filter(e=>e.status===`fighting`&&(e.response?.resolveDay??1/0)<=t);if(r.length===0)return{state:e,events:[]};let i=[],a=n.clock.openMinute,{ledger:o}=e,{rng:s}=e.disputes,c=new Map,l=[];for(let e of r){let n=me(s,e.response.winBps);if(s=n.rng,n.value){let n=F(o,{day:t,minute:a,memo:`Chargeback ${e.id} on ${e.paymentId} won: amount returned, fee kept by the network`,lines:[{account:`cash`,amount:e.amount},{account:`chargebackLosses`,amount:-e.amount}]});o=n.ledger,c.set(e.id,{...e,status:`won`,outcome:{result:`won`,day:t,minute:a,text:`won`,heldBy:e.heldBy,returnPostingId:n.posting.id}}),i.push({type:`chargebackWon`,chargebackId:e.id,amountReturned:e.amount,postingId:n.posting.id})}else c.set(e.id,{...e,status:`lost`,outcome:{result:`lost`,day:t,minute:a,text:`lost`,heldBy:e.heldBy,returnPostingId:null}}),i.push({type:`chargebackLost`,chargebackId:e.id}),l.push(e.id)}let u=e.disputes.items.map(e=>c.get(e.id)??e),d={...e,ledger:o,disputes:{...e.disputes,rng:s,items:u}};for(let e of l)d=zn(d,e,{day:t,minute:a},n,i);return{state:d,events:i}}function Un(e,t,n){let r=[],i=n.clock.cutoffMinute,a=[],o=e.disputes.items.map(e=>e.status!==`open`||e.deadlineDay>t?e:(a.push(e.id),r.push({type:`chargebackLostByDefault`,chargebackId:e.id,heldBy:e.heldBy,deadlineDay:e.deadlineDay}),{...e,status:`lostByDefault`,outcome:{result:`lostByDefault`,day:t,minute:i,text:Tn,heldBy:e.heldBy,returnPostingId:null}}));if(a.length===0)return{state:e,events:r};let s={...e,disputes:{...e.disputes,items:o}};for(let e of a)s=zn(s,e,{day:t,minute:i},n,r);return{state:s,events:r}}var Wn=Object.freeze({scheduled:Object.freeze([]),items:Object.freeze([]),nextSeq:1});function Gn(e,t){return E(e,t.largeAmountMultipleBps,1e4)}function Kn(e,t,n){return{crossBorder:e.cardCountry!==e.ipCountry,notAuthenticated:e.threeDs===`notAuthenticated`,attempted:e.threeDs===`attempted`,newCard:e.cardAgeDays<n.newCardDays,highVelocity:e.velocity24h>=n.highVelocityFrom,largeAmount:e.amount>=Gn(t,n)}}function qn(e,t,n,r){let i=r.riskScore,a=n;return e.crossBorder&&(a+=i.crossBorder),e.notAuthenticated&&(a+=i.notAuthenticated),e.attempted&&(a+=i.attempted),e.newCard&&(a+=i.newCard),e.highVelocity&&(a+=i.highVelocity),e.largeAmount&&(a+=i.largeAmount),t&&(a+=i.fraudUplift),Math.min(99,Math.max(0,a))}var Jn=class{rng;constructor(e){this.rng=e}chance(e){let t=me(this.rng,e);return this.rng=t.rng,t.value}between(e,t){let n=pe(this.rng,e,t);return this.rng=n.rng,n.value}below(e){let t=fe(this.rng,e);return this.rng=t.rng,t.value}take(e){let t=e(this.rng);return this.rng=t.rng,t.value}},Yn=(e,t)=>t?e.fraudBps:e.genuineBps;function Xn(e,t,n,r,i){let a=new Jn(e),o=a.chance(t.profile.fraudBps),s=!o&&a.chance(t.profile.disputeBps),c=Gn(n.averageTicketPence,r),l=a.chance(Yn(r.largeAmount,o))?a.between(c,2*c):a.between(Math.max(1,Math.floor(n.averageTicketPence/4)),c-1),u=a.chance(Yn(r.crossBorder,o)),d=a.chance(r.domesticCardBps)?`GB`:a.take(L),f=u?a.take(e=>xe(e,d)):d,p=a.below(1e4),m=Yn(r.threeDsAuthenticated,o),h=p<m?`authenticated`:p<m+Yn(r.threeDsAttempted,o)?`attempted`:`notAuthenticated`,g=a.chance(Yn(r.newCard,o))?a.between(0,r.newCardDays-1):a.between(r.newCardDays,r.maxCardAgeDays),_=a.chance(Yn(r.highVelocity,o))?a.between(r.highVelocityFrom,r.maxVelocity):a.between(1,r.highVelocityFrom-1),v=a.take(Se),y=a.between(-r.riskScore.noise,r.riskScore.noise),b={amount:l,cardAgeDays:g,cardCountry:d,ipCountry:f,threeDs:h,velocity24h:_},x=qn(Kn(b,n.averageTicketPence,r),o,y,r);return{payment:{id:i.id,merchantId:t.id,day:i.day,arrivalMs:i.arrivalMs,signals:{...b,cardLast4:v,riskScore:x},truth:{fraudulent:o,disputed:s},status:`pending`,decision:null,capturePostingId:null},rng:a.rng}}function Zn(e){return{min:Math.ceil(e/2),max:e+Math.floor(e/2)}}function Qn(e,t,n){let r=new Jn(e.rng),i=[];for(let a of e.merchants){if(a.status!==`active`||a.firstPaymentDay>t)continue;let e=We(n.merchants,a.type),o=Zn(e.paymentsPerDay),s=r.between(o.min,o.max);for(let t=0;t<s;t++)i.push({merchant:a,type:e})}for(let e=i.length-1;e>0;e--){let t=r.below(e+1);[i[e],i[t]]=[i[t],i[e]]}let a=i.length===0?0:Math.floor(n.clock.realMsPerBusinessDay/i.length),o=e.payments.nextSeq,s=[];for(let[e,c]of i.entries()){let i=e*a+r.below(a),l=Xn(r.rng,c.merchant,c.type,n.payments,{id:`pay-${o}`,day:t,arrivalMs:i});r.rng=l.rng,o+=1,s.push(l.payment)}return{...e,rng:r.rng,payments:{...e.payments,scheduled:[...e.payments.scheduled,...s],nextSeq:o}}}function $n(e,t,n){let{scheduled:r}=e.payments,i=0;for(;i<r.length&&r[i].arrivalMs<t;)i++;if(i===0)return e;let a=r.slice(0,i);for(let e of a)n.push({type:`paymentArrived`,paymentId:e.id,merchantId:e.merchantId});return{...e,payments:{...e.payments,scheduled:r.slice(i),items:[...e.payments.items,...a]}}}function er(e){return e.payments.items.filter(e=>e.status===`pending`||e.status===`held`)}function tr(e,t){let n=e.merchants.find(e=>e.id===t);if(n===void 0)throw RangeError(`no merchant ${t}`);return n}function nr(e,t,n){let r=We(n.merchants,t.type),i=e.signals.amount;return{approveEarns:D(i,r.mscBps)-D(i,n.payments.interchangeAndSchemeBps),approveRiskIfFraud:i+n.payments.chargebackFeePence,declineEarns:0,declineSatisfactionCostIfGenuine:n.merchants.falseDeclinePenalty}}function rr(e,t,n){if(typeof t!=`string`)return`payment id must be text`;if(t.length===0||t.length>32)return`payment id must be 1 to 32 characters`;let r=e.payments.items.find(e=>e.id===t);return r===void 0?`no payment ${t} in the queue`:r.status!==`pending`&&r.status!==`held`?`payment ${t} is already decided`:n===`hold`&&r.status===`held`?`payment ${t} is already held`:null}function ir(e,t){return{...e,payments:{...e.payments,items:e.payments.items.map(e=>e.id===t.id?t:e)}}}function ar(e,t,n,r,i,a,o=`player`){let s=ir(e,{...t,status:`declined`,decision:{action:`decline`,by:o,reason:n,...r}});if(a.push({type:`paymentDeclined`,paymentId:t.id,merchantId:t.merchantId,reason:n}),!t.truth.fraudulent&&n!==`merchantStopped`){let e=tr(s,t.merchantId),n=Je(e,-i.merchants.falseDeclinePenalty);n!==e&&(s={...s,merchants:s.merchants.map(t=>t.id===e.id?n:t)},a.push({type:`merchantSatisfactionChanged`,merchantId:e.id,from:e.satisfaction,to:n.satisfaction,cause:`falseDecline`,paymentId:t.id}))}return s}function or(e,t,n,r,i=`player`){let a=rr(e,t,n);if(a!==null)throw RangeError(a);let o=e.payments.items.find(e=>e.id===t),s={day:e.clock.day,minute:z(e.clock,r.clock)},c=[];if(n===`hold`)return c.push({type:`paymentHeld`,paymentId:t,merchantId:o.merchantId}),{state:ir(e,{...o,status:`held`}),events:c};if(n===`decline`)return{state:ar(e,o,`decided`,s,r,c,i),events:c};let l=tr(e,o.merchantId),u=o.signals.amount,{ledger:d,posting:f}=F(e.ledger,{...s,memo:`Capture ${o.id} for ${l.name}`,lines:[{account:`networkSettlement`,amount:u},{account:j(l.id,`unsettled`),amount:-u}]});c.push({type:`paymentCaptured`,paymentId:t,merchantId:l.id,amount:u,postingId:f.id});let p={...o,status:`captured`,decision:{action:`approve`,by:i,reason:`decided`,...s},capturePostingId:f.id};return{state:ir({...e,ledger:d},p),events:c}}function sr(e,t,n){let r=[],i=e;for(let a of e.payments.items)a.status===`held`&&(i=ar(i,a,`abandoned`,{day:t,minute:n.clock.cutoffMinute},n,r));return{state:i,events:r}}function cr(e,t,n,r){let i=[],a=e;for(let o of e.payments.items)o.status!==`pending`&&o.status!==`held`||!t.has(o.merchantId)||(a=ar(a,o,`merchantStopped`,n,r,i));return{state:a,events:i}}var lr=[`authorisation`,`disputes`,`settlement`,`applications`],ur={authorisation:[`approve`,`decline`,`escalate`],disputes:[`accept`,`fight`,`escalate`],settlement:[`run`,`escalate`],applications:[`approve`,`decline`,`escalate`]},dr=[`lt`,`le`,`gt`,`ge`,`eq`,`ne`],fr=[`eq`,`ne`],pr=Object.freeze({rules:Object.freeze([]),fallback:Object.freeze({action:`judgement`})}),mr=1e10,hr=[{value:`yes`,label:`yes`},{value:`no`,label:`no`}],gr=[{value:`fraud`,label:`fraud`},{value:`goodsNotReceived`,label:`goods not received`},{value:`notAsDescribed`,label:`not as described`},{value:`duplicate`,label:`duplicate processing`},{value:`creditNotProcessed`,label:`credit not processed`}],_r=[{value:`low`,label:`low`},{value:`medium`,label:`medium`},{value:`high`,label:`high`}],vr={cafe:`café`,electronics:`online electronics shop`,subscriptions:`subscription box`},yr={authorisation:[{id:`amount`,kind:`number`,label:`the amount`,unit:`money`,min:0,max:mr},{id:`riskScore`,kind:`number`,label:`the risk score`,unit:`score`,min:0,max:99},{id:`crossBorder`,kind:`choice`,label:`card country differs from IP country`,options:hr},{id:`threeDs`,kind:`choice`,label:`the 3-D Secure result`,options:[{value:`authenticated`,label:`authenticated`},{value:`attempted`,label:`attempted only`},{value:`notAuthenticated`,label:`not authenticated`}]},{id:`cardAgeDays`,kind:`number`,label:`the card’s age`,unit:`days`,min:0,max:1e5},{id:`velocity24h`,kind:`number`,label:`payments on the card in 24 hours`,unit:`count`,min:0,max:1e3},{id:`merchantMonths`,kind:`number`,label:`the merchant’s months trading`,unit:`months`,min:0,max:1e4},{id:`merchantRisk`,kind:`choice`,label:`the merchant’s risk category`,options:_r}],disputes:[{id:`reason`,kind:`choice`,label:`the reason`,options:gr},{id:`amount`,kind:`number`,label:`the amount`,unit:`money`,min:0,max:mr},{id:`winChance`,kind:`number`,label:`the win chance with the best evidence`,unit:`percent`,min:0,max:1e4},{id:`threeDsEvidence`,kind:`choice`,label:`a 3-D Secure result to send`,options:hr},{id:`daysToDeadline`,kind:`number`,label:`business days to the deadline`,unit:`days`,min:0,max:1e3}],settlement:[{id:`capturesWaiting`,kind:`number`,label:`the captures waiting`,unit:`count`,min:0,max:1e6},{id:`amountWaiting`,kind:`number`,label:`the amount waiting`,unit:`money`,min:0,max:mr}],applications:[{id:`businessType`,kind:`choice`,label:`the business type`,options:h.map(e=>({value:e,label:vr[e]}))},{id:`riskCategory`,kind:`choice`,label:`the risk category`,options:_r},{id:`monthsTrading`,kind:`number`,label:`the months trading`,unit:`months`,min:0,max:1e4},{id:`websiteCheck`,kind:`choice`,label:`the website and stock check`,options:[{value:`consistent`,label:`consistent`},{value:`concerns`,label:`raised concerns`}]},{id:`directorCheck`,kind:`choice`,label:`the director check`,options:[{value:`clear`,label:`clear`},{value:`flagged`,label:`flagged`}]},{id:`expectedMonthlyVolume`,kind:`number`,label:`the expected monthly volume`,unit:`money`,min:0,max:mr},{id:`averageTicket`,kind:`number`,label:`the average ticket`,unit:`money`,min:0,max:mr}]};function br(e,t){return yr[e].find(e=>e.id===t)}function xr(e){return e.kind===`number`?dr:fr}function Sr(e,t){let n=t[e.signal];if(n===void 0)return!1;let r=e.value;switch(e.comparison){case`eq`:return n===r;case`ne`:return n!==r;case`lt`:return typeof n==`number`&&typeof r==`number`&&n<r;case`le`:return typeof n==`number`&&typeof r==`number`&&n<=r;case`gt`:return typeof n==`number`&&typeof r==`number`&&n>r;case`ge`:return typeof n==`number`&&typeof r==`number`&&n>=r}}function Cr(e,t){return e.conditions.every(e=>Sr(e,t))}function wr(e,t){for(let[n,r]of e.rules.entries())if(Cr(r,t))return{source:{kind:`rule`,index:n},action:r.action};return{source:{kind:`fallback`},action:e.fallback.action}}function Tr(e){if(typeof e!=`object`||!e)return!1;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function Er(e,t){return Object.keys(e).every(e=>t.includes(e))&&t.every(t=>Object.hasOwn(e,t))}function Dr(e,t,n){if(!Tr(e)||!Er(e,[`signal`,`comparison`,`value`]))return`${n} must have a signal, a comparison and a value`;let r=typeof e.signal==`string`?br(t,e.signal):void 0;if(r===void 0)return`${n} tests a signal the ${t} station does not show`;if(typeof e.comparison!=`string`||!xr(r).includes(e.comparison))return`${n} compares ${r.label} in a way it cannot be compared`;let i=e.value;if(r.kind===`number`){if(typeof i!=`number`||!Number.isSafeInteger(i)||i<r.min||i>r.max)return`${n} needs a whole number from ${r.min} to ${r.max} for ${r.label}`}else if(typeof i!=`string`||!r.options.some(e=>e.value===i))return`${n} needs one of ${r.label}’s options`;return{signal:r.id,comparison:e.comparison,value:i}}var Or=(e,t)=>typeof t==`string`&&ur[e].includes(t);function kr(e,t,n){let r=n.work;if(!Tr(e)||!Er(e,[`rules`,`fallback`])||!Array.isArray(e.rules))return`rules must be a list of rules and a fallback`;if(e.rules.length>r.maxRules)return`at most ${r.maxRules} rules, then the fallback`;let i=[];for(let[n,a]of e.rules.entries()){let e=`rule ${n+1}`;if(!Tr(a)||!Er(a,[`conditions`,`action`]))return`${e} must have conditions and an action`;if(!Array.isArray(a.conditions)||a.conditions.length===0)return`${e} needs at least one condition`;if(a.conditions.length>r.maxConditions)return`${e} has more than ${r.maxConditions} conditions`;let o=[];for(let[n,r]of a.conditions.entries()){let i=Dr(r,t,`${e}, condition ${n+1},`);if(typeof i==`string`)return i;o.push(i)}if(!Or(t,a.action))return`${e} has an action the ${t} station does not offer`;i.push({conditions:o,action:a.action})}let a=e.fallback;return!Tr(a)||!Er(a,[`action`])?`the fallback must have an action`:a.action!==`judgement`&&!Or(t,a.action)?`the fallback has an action the ${t} station does not offer`:{rules:i,fallback:{action:a.action}}}var Ar={lt:`is less than`,le:`is at most`,gt:`is more than`,ge:`is at least`,eq:`is`,ne:`is not`},jr=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function Mr(e,t,n){if(e.kind===`choice`)return e.options.find(e=>e.value===t)?.label??String(t);let r=t;switch(e.unit){case`money`:return n.money(r);case`percent`:return n.percent(r);case`days`:return jr(r,`day`);case`months`:return jr(r,`month`);case`count`:case`score`:return r.toLocaleString(`en-GB`)}}function Nr(e){return Ar[e]}function Pr(e,t,n){let r=br(t,e.signal);return r===void 0?`${e.signal} ${Ar[e.comparison]} ${String(e.value)}`:`${r.label} ${Ar[e.comparison]} ${Mr(r,e.value,n)}`}var Fr={authorisation:{approve:`approve it`,decline:`decline it`,escalate:`escalate it to me`,judgement:`use your judgement`},disputes:{accept:`accept it`,fight:`fight it with the best evidence the merchant can supply`,escalate:`escalate it to me`,judgement:`use your judgement`},settlement:{run:`run settlement`,escalate:`escalate it to me`,judgement:`use your judgement`},applications:{approve:`approve it with its type’s standard reserve`,decline:`decline it`,escalate:`escalate it to me`,judgement:`use your judgement`}};function Ir(e,t){return Fr[e][t]??t}var Lr={authorisation:`payment`,disputes:`chargeback`,settlement:`day’s settlement batch`,applications:`merchant application`};function Rr(e,t,n){return`If ${e.conditions.map(e=>Pr(e,t,n)).join(` and `)}, ${Ir(t,e.action)}.`}function zr(e,t,n){return`${n?`For any ${Lr[t]} no rule matches`:`For every ${Lr[t]}`}, ${Ir(t,e)}.`}function Br(e,t){return zr(e.fallback.action,t,e.rules.length>0)}function Vr(e,t,n){return[...e.rules.map((e,r)=>`${r+1}. ${Rr(e,t,n)}`),Br(e,t)]}var Hr=[`chargedBack`,`falseDecline`,`chargebackAccepted`,`deadlineMissed`,`payoutsDelayed`,`soundDeclined`],Ur=Object.freeze({chargedBack:`lost`,falseDecline:`forgone`,chargebackAccepted:`lost`,deadlineMissed:`lost`,payoutsDelayed:`delayed`,soundDeclined:`forgone`}),Wr=[`editRule`,`coach`,`move`,`takeBack`,`hire`,`letGo`],Gr=Object.freeze({items:Object.freeze([]),coaching:Object.freeze([]),leavers:Object.freeze([]),benched:Object.freeze([]),nextId:1}),Kr=e=>e!==`player`,qr=(e,t)=>JSON.stringify(e.source)===JSON.stringify(t.source)&&JSON.stringify(e.rule)===JSON.stringify(t.rule)&&JSON.stringify(e.fallback)===JSON.stringify(t.fallback);function Jr(e,t,n,r,i){return e.incidents.items.find(e=>e.status===`open`&&e.staffId===t&&e.mistake===n&&e.station===r&&(n!==`yourRule`||i!==null&&qr(e,i)))}function Yr(e,t,n,r,i,a,o){let s=e.incidents,c=Jr(e,t,r,n,i);if(c!==void 0){o.push({type:`incidentCostAdded`,incidentId:c.id,cause:a.cause,amount:a.amount});let t=s.items.map(e=>e===c?{...e,costs:[...e.costs,a]}:e);return{...e,incidents:{...s,items:t}}}let l={id:`inc-${s.nextId}`,staffId:t,station:n,mistake:r,source:i?.source??null,rule:i?.rule??null,fallback:i?.fallback??null,day:a.day,minute:a.minute,costs:[a],status:`open`,response:null};return o.push({type:`incidentRaised`,incidentId:l.id,staffId:t,mistake:r,cause:a.cause,amount:a.amount}),{...e,incidents:{...s,items:[...s.items,l],nextId:s.nextId+1}}}function Xr(e,t,n){let r=!1,i=e.incidents.items.map(e=>e.costs.some(t)?(r=!0,{...e,costs:e.costs.map(e=>t(e)?n(e):e)}):e);return r?{...e,incidents:{...e.incidents,items:i}}:e}function Zr(e,t,n){for(let r=e.work.decisions.length-1;r>=0;r--){let i=e.work.decisions[r];if(i.station===t&&i.itemId===n)return i}}var Qr=(e,t)=>e===void 0?t:{day:e.day,minute:e.minute};function $r(e,t,n){let r=[];if(e.staff.members.length===0&&e.staff.former.length===0)return{state:e,events:r};let i=new Map(e.ledger.postings.map(e=>[e.id,e])),a={day:e.clock.day,minute:z(e.clock,n.clock)},o=e;for(let e of t)switch(e.type){case`staffDecided`:{let t=e;if(t.station===`applications`&&t.done===`decline`&&t.mistake!==null){let e=et(o,t.itemId);if(e===void 0||!e.truth.sound)break;let i=o.work.decisions.find(e=>e.id===t.decisionId),a={cause:`soundDeclined`,decisionId:i.id,paymentId:null,chargebackId:null,settlementDay:null,day:i.day,minute:i.minute,amount:ii(e.type,n),fromCash:null,postingIds:[]};o=Yr(o,t.staffId,`applications`,t.mistake,i,a,r);break}if(t.station!==`authorisation`||t.done!==`decline`||t.mistake===null)break;let i=o.payments.items.find(e=>e.id===t.itemId);if(i===void 0||i.truth.fraudulent)break;let a=o.work.decisions.find(e=>e.id===t.decisionId),s=nr(i,tr(o,i.merchantId),n).approveEarns,c={cause:`falseDecline`,decisionId:a.id,paymentId:i.id,chargebackId:null,settlementDay:null,day:a.day,minute:a.minute,amount:s,fromCash:null,postingIds:[]};o=Yr(o,t.staffId,`authorisation`,t.mistake,a,c,r);break}case`chargebackArrived`:{let t=e,n=Zr(o,`authorisation`,t.paymentId);if(n===void 0||n.done!==`approve`||n.mistake===null)break;let s=Qr(i.get(t.postingId),a),c=t.amount+t.fee,l={cause:`chargedBack`,decisionId:n.id,paymentId:t.paymentId,chargebackId:t.chargebackId,settlementDay:null,...s,amount:c,fromCash:c,postingIds:[t.postingId]};o=Yr(o,n.staffId,`authorisation`,n.mistake,n,l,r);break}case`chargebackWon`:{let t=e;o=Xr(o,e=>e.cause===`chargedBack`&&e.chargebackId===t.chargebackId,e=>({...e,fromCash:(e.fromCash??0)-t.amountReturned,postingIds:[...e.postingIds,t.postingId]}));break}case`chargebackRecovered`:{let t=e,n=t.postingId===null?[]:[t.postingId];o=Xr(o,e=>e.cause===`chargedBack`&&e.chargebackId===t.chargebackId,e=>({...e,fromCash:t.fromCash,postingIds:[...e.postingIds,...n]}));let a=o.disputes.items.find(e=>e.id===t.chargebackId),s=a?.outcome;if(a===void 0||s==null||!Kr(s.heldBy))break;let c=Qr(t.postingId===null?void 0:i.get(t.postingId),{day:s.day,minute:s.minute}),l={decisionId:null,paymentId:a.paymentId,chargebackId:a.id,settlementDay:null,...c,amount:t.total,fromCash:t.fromCash,postingIds:[a.debitPostingId,...n]};if(s.result===`lostByDefault`)o=Yr(o,s.heldBy,`disputes`,`slip`,null,{...l,cause:`deadlineMissed`},r);else if(s.result===`accepted`){let e=Zr(o,`disputes`,a.id);if(e===void 0||e.done!==`accept`||e.mistake===null)break;o=Yr(o,e.staffId,`disputes`,e.mistake,e,{...l,cause:`chargebackAccepted`,decisionId:e.id},r)}break}case`payoutsDelayed`:{let t=e,i=o.work.decisions.find(e=>e.station===`settlement`&&e.day===t.day);if(i===void 0||i.done!==`skip`||i.mistake===null)break;let a={cause:`payoutsDelayed`,decisionId:i.id,paymentId:null,chargebackId:null,settlementDay:t.day,day:t.day,minute:n.clock.cutoffMinute,amount:t.total,fromCash:null,postingIds:[]};o=Yr(o,i.staffId,`settlement`,i.mistake,i,a,r);break}}return{state:o,events:r}}function ei(e){return e.incidents.items.filter(e=>e.status===`open`).reverse()}function ti(e){let t=0,n=0,r=0,i=0;for(let a of e.costs){let e=Ur[a.cause];e===`lost`?(t+=a.amount,n+=a.fromCash??0):e===`forgone`?r+=a.amount:i+=a.amount}return{lost:t,fromCash:n,forgone:r,delayed:i}}function ni(e,t){return e.incidents.benched.includes(t)}function ri(e,t){return e.incidents.coaching.find(e=>e.staffId===t&&!e.done)}function ii(e,t){return D(rt(e,t),t.merchants.types[e].mscBps-t.payments.interchangeAndSchemeBps)}function ai(e,t){let n=Object.keys(t.staff.roles).find(n=>t.staff.roles[n].station===e);if(n===void 0)throw RangeError(`no role works ${e}`);return n}function oi(e,t,n){return t.skill>=n.staff.maxSkill?`${t.name} is already at the top skill level`:ri(e,t.id)===void 0?null:`${t.name} is already being coached`}function si(e,t,n){let r=n.staff.roles[t.role].station;return lr.filter(t=>t!==r&&_t(e,ai(t,n),n))}var ci=e=>e.length<=1?e.join(``):`${e.slice(0,-1).join(`, `)} or ${e[e.length-1]}`;function li(e,t,n,r,i){if(typeof t!=`string`||t.length===0||t.length>32)return`incident id must be 1 to 32 characters`;let a=e.incidents.items.find(e=>e.id===t);if(a===void 0)return`no incident ${t}`;if(a.status!==`open`)return`incident ${t} is already closed`;if(typeof n!=`string`||!Wr.includes(n))return`response must be one of ${Wr.join(`, `)}`;let o=e.staff.members.find(e=>e.id===a.staffId);if(o===void 0)return`that staff member has left`;if(n===`move`){if(typeof r!=`string`||!si(e,o,i).includes(r))return`${o.name} can move to ${ci(si(e,o,i))||`no other station`}`}else if(r!==void 0)return`only a move takes a station`;return n===`coach`?oi(e,o,i):n===`takeBack`&&ni(e,o.id)?`you already took back ${o.name}'s queue`:null}function ui(e,t){if(!e.disputes.items.some(e=>e.status===`open`&&e.heldBy===t))return e;let n=e.disputes.items.map(e=>e.status===`open`&&e.heldBy===t?{...e,heldBy:`player`}:e);return{...e,disputes:{...e.disputes,items:n}}}var di=(e,t)=>({...e,work:{...e.work,rules:e.work.rules.filter(e=>e.staffId!==t)}}),fi=(e,t)=>ni(e,t)?{...e,incidents:{...e.incidents,benched:e.incidents.benched.filter(e=>e!==t)}}:e;function pi(e,t,n){let r=n.staff.payPeriodDays,i=t-(t-1)%r,a=t-Math.max(e.hiredDay,i)+1;return{days:a,amount:E(e.salaryPence,a,r)}}function mi(e,t,n,r,i){let a=li(e,t,n,r??void 0,i);if(a!==null)throw RangeError(a);let o=e.incidents.items.find(e=>e.id===t).staffId,s=e.staff.members.find(e=>e.id===o),c={day:e.clock.day,minute:z(e.clock,i.clock)},l=[],u=e;switch(n){case`coach`:{let e=i.incidents.coachCostPence,n=F(u.ledger,{...c,memo:`Coaching for ${s.name} after ${t}`,lines:[{account:`coaching`,amount:e},{account:`cash`,amount:-e}]}),r={staffId:o,incidentId:t,startDay:c.day,skillDay:c.day+i.incidents.coachDays,cost:e,postingId:n.posting.id,done:!1};u={...u,ledger:n.ledger,incidents:{...u.incidents,coaching:[...u.incidents.coaching,r]}},l.push({type:`coachingStarted`,staffId:o,cost:e,skillDay:r.skillDay,postingId:n.posting.id});break}case`move`:{let e=ai(r,i),t=u.staff.members.map(t=>t.id===o?{...t,role:e}:t);u=fi(di(ui({...u,staff:{...u.staff,members:t}},o),o),o),l.push({type:`staffMoved`,staffId:o,role:e});break}case`takeBack`:u=ui({...u,incidents:{...u.incidents,benched:[...u.incidents.benched,o]}},o),l.push({type:`queueTakenBack`,staffId:o});break;case`letGo`:{let e=pi(s,c.day,i),n=null;if(e.amount>0){let t=F(u.ledger,{...c,memo:`Final pay for ${s.name}: ${e.days} business day${e.days===1?``:`s`} of this pay period`,lines:[{account:`salaries`,amount:e.amount},{account:`cash`,amount:-e.amount}]});u={...u,ledger:t.ledger},n=t.posting.id}let r={staffId:o,incidentId:t,...c,days:e.days,finalPay:e.amount,postingId:n};u=ui(di(u,o),o),u=fi(u,o),u={...u,staff:{...u.staff,members:u.staff.members.filter(e=>e.id!==o),former:[...u.staff.former,s]},incidents:{...u.incidents,leavers:[...u.incidents.leavers,r],coaching:u.incidents.coaching.filter(e=>e.staffId!==o||e.done)}},l.push({type:`staffLetGo`,staffId:o,finalPay:e.amount,postingId:n});break}}let d={kind:n,...c,station:n===`move`?r:null},f=u.incidents.items.map(e=>e.status!==`open`||e.staffId!==o?e:(l.push({type:`incidentClosed`,incidentId:e.id,response:n}),{...e,status:`closed`,response:d}));return{state:{...u,incidents:{...u.incidents,items:f}},events:l}}function hi(e,t){return typeof t==`string`?ni(e,t)?null:`no queue of ${t.slice(0,32)} was taken back`:`staff id must be text`}function gi(e,t){return{state:fi(e,t),events:[{type:`queueGivenBack`,staffId:t}]}}function _i(e,t,n){let r=e.incidents.coaching.filter(e=>!e.done&&e.skillDay<=t);if(r.length===0)return{state:e,events:[]};let i=[],a=new Set(r.map(e=>e.staffId)),o=e.staff.members.map(e=>{if(!a.has(e.id))return e;let t=Math.min(n.staff.maxSkill,e.skill+1);return i.push({type:`staffCoached`,staffId:e.id,skill:t}),{...e,skill:t}}),s=e.incidents.coaching.map(e=>r.includes(e)?{...e,done:!0}:e);return{state:{...e,staff:{...e.staff,members:o},incidents:{...e.incidents,coaching:s}},events:i}}var vi=Object.freeze({paydays:Object.freeze([])});function yi(e,t){return e%t.staff.payPeriodDays===0}function bi(e,t,n){let r=n.staff.payPeriodDays,i=t-r+1,a=[];for(let n of e.staff.members){if(n.hiredDay>t)continue;let e=t-Math.max(n.hiredDay,i)+1,o=E(n.salaryPence,e,r);o>0&&a.push({staffId:n.id,days:e,amount:o})}return a}function xi(e,t,n){if(!yi(t,n))return{state:e,events:[]};let r=bi(e,t,n);if(r.length===0)return{state:e,events:[]};let i=r.reduce((e,t)=>e+t.amount,0),a=n.clock.cutoffMinute,o=e=>({day:t,minute:a,fromDay:t-n.staff.payPeriodDays+1,toDay:t,lines:r,total:i,postingId:e}),s=`Payroll for business days ${t-n.staff.payPeriodDays+1}–${t}: ${r.length} on staff`,c=I(e.ledger,`cash`);if(c<i)return Xt({...e,payroll:{paydays:[...e.payroll.paydays,o(null)]}},`cashShortfall`,{day:t,minute:a},{what:`payroll`,memo:s,amount:i,cashBefore:c,postingId:null},null);let l=F(e.ledger,{day:t,minute:a,memo:s,lines:[{account:`salaries`,amount:i},{account:`cash`,amount:-i}]});return{state:{...e,ledger:l.ledger,payroll:{paydays:[...e.payroll.paydays,o(l.posting.id)]}},events:[{type:`payrollPaid`,day:t,total:i,postingId:l.posting.id}]}}function Si(e,t){let n=e.disputes.items.find(e=>e.id===t);if(n===void 0)throw RangeError(`no chargeback ${t}`);return n}function Ci(e,t){return e.available.filter(n=>t.disputes.answerBps[e.reason][n]>0)}function wi(e,t){return Dn(e.reason,Ci(e,t),t.disputes)}function Ti(e,t,n){return{reason:t.reason,amount:t.amount,winChance:wi(t,n),threeDsEvidence:t.available.includes(`threeDsResult`)?`yes`:`no`,daysToDeadline:Math.max(0,t.deadlineDay-e.clock.day)}}var Ei=(e,t)=>e.disputes.items.filter(e=>e.status===`open`&&e.heldBy===t),Di=(e,t)=>e.deadlineDay-t.deadlineDay||Number(e.id.slice(3))-Number(t.id.slice(3));function Oi(e,t,n){if(t.length===0)return e;let r=new Map(t.map(t=>[t.id,Ei(e,t.id).length])),i=!1,a=e.disputes.items.map(e=>{if(e.status!==`open`||e.heldBy!==`player`||n.has(e.id))return e;let a=t[0];for(let e of t)r.get(e.id)<r.get(a.id)&&(a=e);return r.set(a.id,r.get(a.id)+1),i=!0,{...e,heldBy:a.id}});return i?{...e,disputes:{...e.disputes,items:a}}:e}var ki={station:`disputes`,queue:(e,t)=>Ei(e,t.id).sort(Di).map(e=>e.id),queueSize:(e,t)=>Ei(e,t.id).length,signals:(e,t,n)=>Ti(e,Si(e,t),n),rightCall:(e,t,n)=>wi(Si(e,t),n)>=n.work.fightFromBps?`fight`:`accept`,costly:(e,t,n,r)=>n===`accept`&&wi(Si(e,t),r)>=r.work.fightFromBps,deadline:(e,t,n)=>({day:Si(e,t).deadlineDay,minute:n.clock.cutoffMinute}),apply(e,t,n,r,i){let a=r.id;if(n===`accept`)return Bn(e,t,i,a);if(n===`fight`)return Vn(e,t,Ci(Si(e,t),i),i,a);if(n!==`escalate`)throw RangeError(`a disputes analyst cannot ${n} a chargeback`);let o=Si(e,t);return{state:{...e,disputes:{...e.disputes,items:e.disputes.items.map(e=>e.id===t?{...o,heldBy:`player`}:e)}},events:[]}}},Ai=Object.freeze({firstMistake:null,firstReview:null});function ji(e,t){if(e.story.firstMistake!==null)return e;let n={staffId:t.id,hiredDay:t.hiredDay,status:`waiting`,decisionId:null,incidentId:null,incidentDay:null};return{...e,story:{...e.story,firstMistake:n}}}function Mi(e,t){let n=e.story.firstMistake;return n!==null&&n.status===`waiting`&&n.staffId===t}function Ni(e,t){if(wi(e,t)>=t.work.fightFromBps)return[...e.available];let n=v.filter(n=>n!==`threeDsResult`&&!e.available.includes(n)&&t.disputes.answerBps[e.reason][n]>0).sort((n,r)=>t.disputes.answerBps[e.reason][r]-t.disputes.answerBps[e.reason][n]||v.indexOf(n)-v.indexOf(r)),r=new Set(e.available);for(let i of n){r.add(i);let n=v.filter(e=>r.has(e));if(wi({...e,available:n},t)>=t.work.fightFromBps)return n}return null}function Pi(e,t,n,r,i,a){if(!Mi(e,t.id)||i===`escalate`)return null;switch(n){case`authorisation`:{let t=e.payments.items.find(e=>e.id===r);if(t===void 0||i===`decline`&&!t.truth.fraudulent)return null;let n={...t,truth:{fraudulent:!0,disputed:!1}},a=e.payments.items.map(e=>e.id===r?n:e);return{state:{...e,payments:{...e.payments,items:a}},done:`approve`}}case`disputes`:{let t=e.disputes.items.find(e=>e.id===r);if(t===void 0)return null;let n=Ni(t,a);if(n===null)return null;let i=e.disputes.items.map(e=>e.id===r?{...e,available:n}:e);return{state:{...e,disputes:{...e.disputes,items:i}},done:`accept`}}case`settlement`:return sn(e).length>0?{state:e,done:`skip`}:null;case`applications`:{if(et(e,r)===void 0)return null;let t=Qe(e),n=t.applications.map(e=>e.id===r?{...e,truth:{sound:!0}}:e);return{state:{...e,onboarding:{...t,applications:n}},done:`decline`}}}}function Fi(e,t){return Ni(e,t)!==null}function Ii(e){let t=e.disputes.nonFraudReasonWeights;return _.reduce((e,n)=>t[n]>t[e]?n:e)}function Li(e,t,n){let r=e.story.firstMistake;if(r===null||r.status!==`waiting`)return e;let i=e.staff.members.find(e=>e.id===r.staffId);if(i===void 0||n.staff.roles[i.role].station!==`disputes`||e.incidents.benched.includes(r.staffId))return e;let a=new Set(e.work.escalations.map(e=>e.itemId)),o=e=>e.status===`open`&&e.deadlineDay>=t&&(e.heldBy===i.id||e.heldBy===`player`&&!a.has(e.id));if(e.disputes.items.some(e=>o(e)&&Fi(e,n)))return e;let s=t=>e.payments.items.find(e=>e.id===t),c=e.disputes.scheduled.filter(e=>e.arrivalDay<=t);if(c.some(e=>e.reason!==`fraud`||s(e.paymentId)?.signals.threeDs===`authenticated`))return e;let l=new Set([...e.disputes.items.map(e=>e.paymentId),...c.map(e=>e.paymentId)]),u=new Set([...e.refunds.scheduled.map(e=>e.paymentId),...e.refunds.items.map(e=>e.paymentId)]),d=e.payments.items.findLast(e=>e.status===`captured`&&e.decision!==null&&e.decision.day<t&&t-e.decision.day<=n.disputes.windowDays&&!e.truth.fraudulent&&!l.has(e.id)&&!u.has(e.id));if(d===void 0||d.decision===null)return e;let f=e.disputes.scheduled.find(e=>e.paymentId===d.id),p=f===void 0?{paymentId:d.id,reason:Ii(n),approvedDay:d.decision.day,arrivalDay:t}:{...f,arrivalDay:t},m=f===void 0?[...e.disputes.scheduled,p]:e.disputes.scheduled.map(e=>e===f?p:e),h=e.payments.items.map(e=>e===d?{...e,truth:{...e.truth,disputed:!0}}:e);return{...e,payments:{...e.payments,items:h},disputes:{...e.disputes,scheduled:m}}}function Ri(e,t,n,r,i){let a=e.story.firstMistake,o={...e,story:{...e.story,firstMistake:{...a,status:`forced`,decisionId:t}}};if(n===`authorisation`){let e=o.disputes.scheduled.find(e=>e.paymentId===r);if(e===void 0)throw RangeError(`no chargeback scheduled on ${r}`);let t=e.approvedDay+i.incidents.firstMistakeChargebackDays;o={...o,disputes:{...o.disputes,scheduled:o.disputes.scheduled.map(n=>n===e?{...n,arrivalDay:t}:n)}}}return o}function zi(e,t){let n=e.story.firstMistake;if(n===null||n.status===`met`)return{state:e,events:[]};let r=t.find(e=>e.type===`incidentRaised`&&e.staffId===n.staffId);if(r===void 0)return{state:e,events:[]};let i=r.incidentId,a=e.incidents.items.find(e=>e.id===i),o={...n,status:`met`,incidentId:i,incidentDay:a?.day??e.clock.day};return{state:{...e,story:{...e.story,firstMistake:o}},events:[{type:`firstMistakeMet`,staffId:n.staffId,incidentId:i,forced:n.decisionId!==null}]}}var Bi=(e,t,n,r)=>e<n||e===n&&t<=r;function Vi(e,t,n){return{...e,postings:e.postings.filter(e=>Bi(e.day,e.minute,t,n))}}function Hi(e){let t=new Map;for(let n of e.disputes.items)t.set(n.debitPostingId,n),n.recovery?.postingId!=null&&t.set(n.recovery.postingId,n),n.outcome?.returnPostingId!=null&&t.set(n.outcome.returnPostingId,n);return t}function Ui(e,t){let n=Object.fromEntries(g.map(e=>[e,0])),r=Hi(e);for(let e of t){let t=e.lines.filter(e=>e.account===`chargebackLosses`||e.account===`chargebackFees`);if(t.length===0)continue;let i=r.get(e.id);if(i===void 0)throw RangeError(`posting ${e.id} moves chargeback losses for no chargeback`);for(let e of t)n[i.reason]+=e.amount}return n}function Wi(e,t,n){let r=null;for(let i of e){let e=0,a=0;for(let r of i.costs){if(!Bi(r.day,r.minute,t,n))continue;let i=Ur[r.cause];i===`lost`?e+=r.amount:i===`forgone`&&(a+=r.amount)}e+a>0&&(r===null||e+a>r.lost+r.forgone)&&(r={incidentId:i.id,lost:e,forgone:a})}return r}function Gi(e,t,n){let r=Vi(e.ledger,t.day,t.minute),i=(e,n)=>Bi(e,n,t.day,t.minute),a=0,o=0;for(let t of e.settlement.batches)if(i(t.day,t.minute))for(let e of t.merchants)a+=e.captures,o+=e.gross;let s=Ui(e,r.postings),c=I(r,`fines`),l=g.reduce((e,t)=>e+s[t],c),u=0;for(let t of e.merchants)u-=I(r,`merchant:${t.id}:reserve`);let d=e.bank.assessments.findLast(e=>i(e.day,e.minute));return{review:t,firstIncidentId:n,settledPayments:a,settledVolume:o,margin:0-I(r,`margin`),chargebackLosses:s,fines:c,totalLosses:l,reservesHeld:u,collateralHeld:I(r,`collateral`),collateralRequired:d===void 0?null:d.required,costliest:Wi(e.incidents.items,t.day,t.minute),open:!0}}function Ki(e){if((e.story.firstReview??null)!==null||e.bank.runEnd!==null)return{state:e,events:[]};let t=e.incidents.items[0];if(t===void 0)return{state:e,events:[]};let n=e.bank.reviews.find(e=>e.day>=t.day);if(n===void 0)return{state:e,events:[]};let r=Gi(e,n,t.id);return{state:{...e,story:{...e.story,firstReview:r}},events:[{type:`firstReviewReported`,period:n.period,incidentId:t.id}]}}function qi(e){return e.story.firstReview?.open===!0}function Ji(e){return qi(e)?null:`no first-review report is showing`}function Yi(e){let t=e.story.firstReview;return{state:{...e,story:{...e.story,firstReview:{...t,open:!1}}},events:[{type:`firstReviewClosed`,period:t.review.period}]}}var Xi=[`reviewPayment`,`respondChargeback`,`runSettlement`],Zi=Object.freeze([`welcome`,...Xi]),Qi=e=>({reviewPayment:e,respondChargeback:e,runSettlement:e}),$i=Object.freeze({active:!1,steps:Object.freeze(Qi(`skipped`)),prompt:null,chargebackPaymentId:null}),ea=Object.freeze({active:!0,steps:Object.freeze(Qi(`waiting`)),prompt:`welcome`,chargebackPaymentId:null}),ta=Object.freeze({welcome:{heading:`Your first day`,body:`You run a small payments company from your garage. Three short prompts show you each job once: review a payment, answer a chargeback, run settlement. The clock stops while a prompt shows.`,station:null},reviewPayment:{heading:`Review a payment`,body:`A payment is waiting in the Authorisation queue. Read its signals: card age, card country against IP country, 3-D Secure, the risk score. Approve it to earn your margin, decline it as fraud, or hold it until later today.`,station:`authorisation`},respondChargeback:{heading:`Respond to a chargeback`,body:`A cardholder’s bank has charged back a payment you approved. The amount and the fee have already left your cash. Open Disputes: accept the loss, or fight it with evidence the merchant can supply, before the evidence deadline.`,station:`disputes`},runSettlement:{heading:`Run settlement`,body:`Before the 17:00 cutoff, run today’s settlement batch. It pays the merchants for today’s captures, less fees and their reserve, on the next business day. Miss the cutoff and their payouts are late.`,station:`settlement`}});function na(e){return e.tutorial.active&&e.tutorial.prompt!==null}function ra(e,t){let n=t.clock,r=n.cutoffMinute-n.openMinute;return Math.ceil((e-n.openMinute)*n.realMsPerBusinessDay/r)}function ia(e,t,n){if(e.tutorial.steps[t]!==`waiting`)return!1;switch(t){case`reviewPayment`:return er(e).length>0;case`respondChargeback`:return Fn(e).length>0;case`runSettlement`:return e.settlement.lastRunDay!==e.clock.day&&z(e.clock,n.clock)>=n.tutorial.settlementPromptMinute}}function aa(e,t){let n=e.tutorial;if(!n.active||n.prompt!==null||e.bank.runEnd!==null)return{state:e,events:[]};let r=Xi.find(n=>ia(e,n,t));return r===void 0?{state:e,events:[]}:{state:{...e,tutorial:{...n,prompt:r,steps:{...n.steps,[r]:`prompted`}}},events:[{type:`tutorialPrompted`,step:r}]}}function oa(e,t){let n=e.tutorial;if(!n.active||n.prompt!==null)return null;let r=e.clock.msIntoDay,i=[];n.steps.reviewPayment===`waiting`&&er(e).length===0&&e.payments.scheduled.length>0&&i.push(e.payments.scheduled[0].arrivalMs+1),n.steps.runSettlement===`waiting`&&e.settlement.lastRunDay!==e.clock.day&&i.push(ra(t.tutorial.settlementPromptMinute,t));let a=i.filter(e=>e>r).map(e=>e-r);return a.length===0?null:Math.min(...a)}function sa(e,t){return!e.active||Xi.some(t=>e.steps[t]===`waiting`||e.steps[t]===`prompted`)?e:(t.push({type:`tutorialFinished`}),{...e,active:!1,prompt:null})}function ca(e,t){let n=e.tutorial;if(!n.active||n.steps[t]===`done`||n.steps[t]===`skipped`)return{state:e,events:[]};let r=[{type:`tutorialStepDone`,step:t}],i=sa({...n,prompt:n.prompt===t?null:n.prompt,steps:{...n.steps,[t]:`done`}},r);return{state:{...e,tutorial:i},events:r}}function la(e,t){return typeof t!=`string`||!Zi.includes(t)?`step must be a tutorial prompt`:!e.tutorial.active||e.tutorial.prompt!==t?`no ${t} prompt is showing`:null}function ua(e,t){let n=la(e,t);if(n!==null)throw RangeError(n);return{state:{...e,tutorial:{...e.tutorial,prompt:null}},events:[{type:`tutorialPromptDismissed`,step:t}]}}function da(e){let t=e.tutorial;if(!t.active)return{state:e,events:[]};let n={...t.steps};for(let e of Xi)(n[e]===`waiting`||n[e]===`prompted`)&&(n[e]=`skipped`);return{state:{...e,tutorial:{...t,active:!1,prompt:null,steps:n}},events:[{type:`tutorialSkipped`}]}}function fa(e){let t=e.tutorial;return t.active&&t.chargebackPaymentId===null&&(t.steps.respondChargeback===`waiting`||t.steps.respondChargeback===`prompted`)}function pa(e){return e.truth.fraudulent||e.truth.disputed?e:{...e,truth:{...e.truth,disputed:!0}}}function ma(e,t,n){let r=e.disputes.scheduled.find(e=>e.paymentId===t);if(r===void 0)throw RangeError(`no chargeback scheduled on ${t}`);let i=r.approvedDay+n.tutorial.chargebackDelayDays;return{...e,disputes:{...e.disputes,scheduled:e.disputes.scheduled.map(e=>e===r?{...e,arrivalDay:i}:e)},tutorial:{...e.tutorial,chargebackPaymentId:t}}}var ha=[`yourRule`,`slip`,`judgement`],ga=Object.freeze({yourRule:`your rule`,slip:`slip`,judgement:`judgement`});function _a(e,t){return t.slipBaseBps-t.slipPerSkillBps*(e-1)}function va(e,t){return Math.max(0,e-t)}function ya(e,t,n,r){let i=E(va(t,n),r.overloadSlipBps,n);return Math.min(r.maxSlipBps,_a(e,r)+i)}function ba(e,t){return t.judgementBaseBps-t.judgementPerSkillBps*(e-1)}function xa(e,t){switch(t){case`approve`:return`decline`;case`decline`:return`approve`;case`accept`:return`fight`;case`fight`:return`accept`;case`run`:return e===`settlement`?`skip`:null;case`escalate`:return null}}function Sa(e,t){let n=et(e,t);if(n===void 0)throw RangeError(`no application ${t}`);return n}function Ca(e,t){return{businessType:e.type,riskCategory:t.merchants.types[e.type].riskCategory,monthsTrading:e.signals.monthsTrading,websiteCheck:e.signals.websiteCheck,directorCheck:e.signals.directorCheck,expectedMonthlyVolume:e.signals.expectedMonthlyVolumePence,averageTicket:e.signals.averageTicketPence}}function wa(e){let t=new Set(e.work.escalations.filter(e=>e.station===`applications`).map(e=>e.itemId));return $e(e).filter(e=>!t.has(e.id))}var Ta={station:`applications`,queue:e=>wa(e).map(e=>e.id),queueSize:(e,t,n)=>Math.ceil(wa(e).length/n),signals:(e,t,n)=>Ca(Sa(e,t),n),rightCall:(e,t)=>Sa(e,t).truth.sound?`approve`:`decline`,costly:(e,t,n)=>{let r=Sa(e,t);return n===`approve`&&!r.truth.sound||n===`decline`&&r.truth.sound},deadline:(e,t,n)=>({day:Sa(e,t).expiresDay,minute:n.clock.cutoffMinute}),apply(e,t,n,r,i){let a=r.id;if(n===`escalate`)return{state:e,events:[]};if(n===`decline`)return dt(e,t,a,i);if(n!==`approve`)throw RangeError(`an underwriter cannot ${n} an application`);return ut(e,t,i.reserves.starting[Sa(e,t).type],a,i)}};function Ea(e,t){let n=e.payments.items.find(e=>e.id===t);if(n===void 0)throw RangeError(`no payment ${t}`);return n}function Da(e,t,n){let r=tr(e,t.merchantId),i=t.signals;return{amount:i.amount,riskScore:i.riskScore,crossBorder:i.cardCountry===i.ipCountry?`no`:`yes`,threeDs:i.threeDs,cardAgeDays:i.cardAgeDays,velocity24h:i.velocity24h,merchantMonths:r.monthsTrading,merchantRisk:We(n.merchants,r.type).riskCategory}}var Oa={station:`authorisation`,queue:e=>e.payments.items.filter(e=>e.status===`pending`).map(e=>e.id),queueSize:(e,t,n)=>Math.ceil(e.payments.items.filter(e=>e.status===`pending`).length/n),signals:(e,t,n)=>Da(e,Ea(e,t),n),rightCall:(e,t)=>Ea(e,t).truth.fraudulent?`decline`:`approve`,costly:(e,t,n)=>{let r=Ea(e,t);return n===`approve`&&r.truth.fraudulent||n===`decline`&&!r.truth.fraudulent},deadline:(e,t,n)=>({day:e.clock.day,minute:n.clock.cutoffMinute}),apply(e,t,n,r,i){let a=r.id;if(n===`escalate`)return or(e,t,`hold`,i);if(n===`decline`)return or(e,t,`decline`,i,a);if(n!==`approve`)throw RangeError(`a payments analyst cannot ${n} a payment`);let o=or(e,t,`approve`,i,a),s=Ea(o.state,t);return{state:tn(An(o.state,s,i),s,i),events:o.events}}},ka=e=>`settlement-day-${e}`;function Aa(e){let t=sn(e);return{capturesWaiting:t.length,amountWaiting:t.reduce((e,t)=>e+t.signals.amount,0)}}function ja(e,t){let n=e.clock.day;return e.settlement.lastRunDay===n||e.work.decisions.some(e=>e.station===`settlement`&&e.day===n)?!1:mn(e,t).length>0}var Ma={authorisation:Oa,disputes:ki,settlement:{station:`settlement`,queue:(e,t,n)=>ja(e,n)?[ka(e.clock.day)]:[],queueSize:(e,t,n,r)=>+!!ja(e,r),signals:e=>Aa(e),rightCall:()=>`run`,costly:()=>!1,deadline:(e,t,n)=>({day:e.clock.day,minute:n.clock.cutoffMinute}),apply(e,t,n,r,i){if(n===`escalate`||n===`skip`)return{state:e,events:[]};if(n!==`run`)throw RangeError(`a settlement analyst cannot ${n} settlement`);let a=_n(e,i,r.id),o=a.state.settlement.batches[a.state.settlement.batches.length-1],s=Vt(a.state,o.id,{day:e.clock.day,minute:z(e.clock,i.clock)},i);return{state:s.state,events:[...a.events,...s.events]}}},applications:Ta};function Na(e){return{rng:ue((e^528734635)>>>0),day:1,worked:[],rules:[],decisions:[],escalations:[],missed:[],nextDecision:1,nextEscalation:1}}function Pa(e,t){let n=t.staff.roles[e.role].station;return lr.includes(n)?n:null}function Fa(e,t){return e.work.rules.find(e=>e.staffId===t)?.ruleSet??pr}function Ia(e,t,n,r){if(typeof t!=`string`)return`staff id must be text`;let i=e.staff.members.find(e=>e.id===t);if(i===void 0)return`no staff member ${t.slice(0,32)}`;let a=Pa(i,r);if(a===null)return`${i.name} has no queue to work by rules yet`;if(!gt(e,a))return`${i.name} has no queue to work by rules: merchants arrive pre-approved`;let o=kr(n,a,r);return typeof o==`string`?o:{staffId:i.id,ruleSet:o}}function La(e,t,n,r){let i={staffId:t,ruleSet:n,...r},a=[...e.work.rules.filter(e=>e.staffId!==t),i];return{state:{...e,work:{...e.work,rules:a}},events:[{type:`rulesSet`,staffId:t,rules:n.rules.length,fallback:n.fallback.action}]}}function Ra(e,t){return e.work.day===e.clock.day?e.work.worked.find(e=>e.staffId===t)?.count??0:0}function za(e,t,n){return Math.floor(e*t/n.clock.realMsPerBusinessDay)}function Ba(e,t,n){return e.staff.members.filter(r=>Pa(r,n)===t&&!ni(e,r.id))}function Va(e){return new Set(e.work.escalations.map(e=>e.itemId))}function Ha(e,t){let n=e.work.day===e.clock.day?e.work.worked:[],r=n.find(e=>e.staffId===t)?.count??0,i=[...n.filter(e=>e.staffId!==t),{staffId:t,count:r+1}];return{...e,work:{...e.work,day:e.clock.day,worked:i}}}function Ua(e,t,n,r,i,a){let o=Ma[n],s=Fa(e,t.id),c=wr(s,o.signals(e,r,i)),l=o.queueSize(e,t,Ba(e,n,i).length,i),u=Pi(e,t,n,r,c.action,i),d=u?.state??e,f=d.work.rng,p,m=null,h=0;if(c.action===`judgement`){let e=o.rightCall(d,r,i);if(h=ba(t.skill,i.work),u!==null)p=u.done;else{let t=me(f,h);f=t.rng;let r=xa(n,e);p=t.value&&r!==null?r:e}p!==e&&(m=`judgement`)}else if(c.action===`escalate`)p=`escalate`;else{if(h=ya(t.skill,l,t.capacity,i.work),u!==null)p=u.done;else{let e=me(f,h);f=e.rng;let t=xa(n,c.action);p=e.value&&t!==null?t:c.action}p===c.action?o.costly(d,r,p,i)&&(m=`yourRule`):m=`slip`}let g=t.id,_=o.deadline(d,r,i),v={day:d.clock.day,minute:z(d.clock,i.clock)},y=o.apply({...d,work:{...d.work,rng:f}},r,p,t,i);a.push(...y.events);let b=`dec-${d.work.nextDecision}`,x={id:b,staffId:g,station:n,itemId:r,...v,source:c.source,rule:c.source.kind===`rule`?s.rules[c.source.index]:null,fallback:c.source.kind===`fallback`?s.fallback:null,intended:c.action,done:p,mistake:m,errorBps:h,queue:l,capacity:t.capacity},S=Ha(y.state,g),C=S.work;if(C={...C,decisions:[...C.decisions,x],nextDecision:C.nextDecision+1},a.push({type:`staffDecided`,decisionId:b,staffId:g,station:n,itemId:r,done:p,mistake:m}),p===`escalate`){let e={id:`esc-${C.nextEscalation}`,decisionId:b,staffId:g,station:n,itemId:r,...v,deadlineDay:_.day,deadlineMinute:_.minute};C={...C,escalations:[...C.escalations,e],nextEscalation:C.nextEscalation+1},a.push({type:`itemEscalated`,escalationId:e.id,staffId:g,station:n,itemId:r,deadlineDay:_.day,deadlineMinute:_.minute})}return S={...S,work:C},u===null?S:Ri(S,b,n,r,i)}function Wa(e,t,n){let r=[];if(e.staff.members.length===0)return{state:e,events:r};let i=Oi(e,Ba(e,`disputes`,n),Va(e)),a=ra(n.work.settlementRunMinute,n),o=Ba(i,`settlement`,n)[0];for(let e of i.staff.members){let s=Pa(e,n);if(s===null||ni(i,e.id))continue;let c=Ma[s],l=s===`settlement`?+(e===o&&t>=a):za(e.capacity,t,n)-Ra(i,e.id);for(;l>0;){let[t]=c.queue(i,e,n);if(t===void 0)break;i=Ua(i,e,s,t,n,r),--l}}return{state:i,events:r}}function Ga(e,t){if(e.staff.members.length===0)return null;let n=e.clock.msIntoDay,r=t.clock.realMsPerBusinessDay,i=[],a=Va(e);Ba(e,`settlement`,t)[0]!==void 0&&i.push(ra(t.work.settlementRunMinute,t));for(let n of e.staff.members){let o=Pa(n,t);if(o===null||o===`settlement`||ni(e,n.id)||!(o===`disputes`?e.disputes.items.some(e=>e.status===`open`&&(e.heldBy===n.id||e.heldBy===`player`&&!a.has(e.id))):Ma[o].queue(e,n,t).length>0))continue;let s=Ra(e,n.id);s>=n.capacity||i.push(Math.ceil((s+1)*r/n.capacity))}let o=i.filter(e=>e>n&&e<=r).map(e=>e-n);return o.length===0?null:Math.min(...o)}function Ka(e,t){let n=[],r=[];for(let e of t)e.type===`chargebackLostByDefault`&&e.heldBy!==`player`&&(r.push({staffId:e.heldBy,chargebackId:e.chargebackId,deadlineDay:e.deadlineDay,mistake:`slip`}),n.push({type:`deadlineMissed`,staffId:e.heldBy,chargebackId:e.chargebackId,deadlineDay:e.deadlineDay}));return r.length===0?{state:e,events:n}:{state:{...e,work:{...e.work,missed:[...e.work.missed,...r]}},events:n}}function qa(e,t){switch(t.station){case`authorisation`:return e.payments.items.find(e=>e.id===t.itemId)?.status===`held`;case`disputes`:{let n=e.disputes.items.find(e=>e.id===t.itemId);return n!==void 0&&n.status===`open`&&e.clock.day<=n.deadlineDay}case`settlement`:return t.itemId===ka(e.clock.day)&&e.settlement.lastRunDay!==e.clock.day;case`applications`:return et(e,t.itemId)?.status===`pending`}}function Ja(e){return e.work.escalations.filter(t=>qa(e,t)).sort((e,t)=>e.deadlineDay-t.deadlineDay||e.deadlineMinute-t.deadlineMinute||e.day-t.day||e.minute-t.minute)}function Ya(e,t,n={}){let r=qe(ue(e),t.merchants,t.reserves),i=t.money.startingCashPence,{ledger:a}=F(P,{day:Te.day,minute:z(Te,t.clock),memo:`Founder pays in starting capital`,lines:[{account:`cash`,amount:i},{account:`founderCapital`,amount:-i}]});return Qn({stateVersion:1,paramsVersion:t.version,seed:e,rng:r.rng,clock:Te,ledger:a,merchants:r.merchants,merchantRng:ue((e^0x3c6ef372)>>>0),payments:Wn,settlement:on,reserves:De,disputes:En(e),refunds:en(e),bank:At,tutorial:n.tutorial===!0?ea:$i,staff:yt(e),payroll:vi,work:Na(e),incidents:Gr,onboarding:Ze(e,n.onboarding!==!1,t),story:Ai,appliedCommandIds:[],companyName:``},Te.day,t)}var Xa=class extends Error{};function Za(e){if(typeof e!=`object`||!e)return!1;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function Qa(e,t){return Object.keys(e).length===t.length&&t.every(t=>Object.hasOwn(e,t))}function $a(e){for(let t=0;t<e.length;t++){let n=e.charCodeAt(t);if(n<32||n>=127&&n<=159)return!0}return!1}var eo={setCompanyName(e,t){if(!Za(t)||typeof t.name!=`string`)throw new Xa(`name must be text`);let n=t.name.trim();if(n.length>40)throw new Xa(`name must be at most 40 characters`);if($a(n))throw new Xa(`name must not contain control characters`);return{state:{...e,companyName:n},events:[{type:`companyNamed`,name:n}]}},approvePayment(e,t,n){let r=ro(e,t,`approve`,n),i=r.state.payments.items.find(e=>e.id===t.paymentId);if(i===void 0)throw RangeError(`no payment ${t.paymentId}`);let a=fa(r.state),o=r.state;if(a){let e=pa(i);o={...o,payments:{...o.payments,items:o.payments.items.map(t=>t.id===e.id?e:t)}},i=e}return o=An(o,i,n),a&&(o=ma(o,i.id,n)),{state:tn(o,i,n),events:r.events}},declinePayment:(e,t,n)=>ro(e,t,`decline`,n),holdPayment:(e,t,n)=>ro(e,t,`hold`,n),runSettlement(e,t,n){if(!Za(t)||Object.keys(t).length!==0)throw new Xa(`settlement takes no options`);let r=hn(e);if(r!==null)throw new Xa(r);let i=_n(e,n),a=i.state.settlement.batches[i.state.settlement.batches.length-1],o={day:e.clock.day,minute:z(e.clock,n.clock)},s=Vt(i.state,a.id,o,n);return{state:s.state,events:[...i.events,...s.events]}},setReserve(e,t,n){if(!Za(t))throw new Xa(`merchant id must be text`);let r=ze(t.reserve,n.reserves);if(typeof r==`string`)throw new Xa(r);let i=Ve(e,t.merchantId,r);if(i!==null)throw new Xa(i);return He(e,t.merchantId,r,n)},acceptChargeback(e,t,n){if(!Za(t))throw new Xa(`chargeback id must be text`);let r=Ln(e,t.chargebackId);if(r!==null)throw new Xa(r);return Bn(e,t.chargebackId,n,`player`)},fightChargeback(e,t,n){if(!Za(t))throw new Xa(`chargeback id must be text`);let r=Ln(e,t.chargebackId);if(r!==null)throw new Xa(r);let i=e.disputes.items.find(e=>e.id===t.chargebackId),a=In(t.evidence,i);if(typeof a==`string`)throw new Xa(a);return Vn(e,i.id,a,n,`player`)},dismissTutorialPrompt(e,t){if(!Za(t))throw new Xa(`step must be a tutorial prompt`);let n=la(e,t.step);if(n!==null)throw new Xa(n);return ua(e,t.step)},skipTutorial(e,t){if(!Za(t)||Object.keys(t).length!==0)throw new Xa(`skipping the tutorial takes no options`);if(!e.tutorial.active)throw new Xa(`the tutorial is not running`);return da(e)},hire(e,t,n){if(!Za(t))throw new Xa(`candidate id must be text`);let r=Dt(e,t.candidateId,n);if(r!==null)throw new Xa(r);let i=Ot(e,t.candidateId,{day:e.clock.day,minute:z(e.clock,n.clock)},n),a=i.state.staff.members[i.state.staff.members.length-1];return{state:ji(i.state,a),events:i.events}},dismissHirePrompt(e,t){if(!Za(t)||Object.keys(t).length!==0)throw new Xa(`closing the hiring prompt takes no options`);if(!e.staff.prompt)throw new Xa(`no hiring prompt is showing`);return kt(e)},setRules(e,t,n){if(!Za(t)||!Qa(t,[`staffId`,`rules`]))throw new Xa(`rules take a staff id and a rule set`);let r=Ia(e,t.staffId,t.rules,n);if(typeof r==`string`)throw new Xa(r);return La(e,r.staffId,r.ruleSet,{day:e.clock.day,minute:z(e.clock,n.clock)})},respondToIncident(e,t,n){if(!Za(t)||!(Qa(t,[`incidentId`,`response`])||Qa(t,[`incidentId`,`response`,`station`])))throw new Xa(`a response takes an incident id, a response and, for a move, a station`);let r=li(e,t.incidentId,t.response,t.station,n);if(r!==null)throw new Xa(r);return mi(e,t.incidentId,t.response,t.station??null,n)},giveQueueBack(e,t){if(!Za(t)||!Qa(t,[`staffId`]))throw new Xa(`giving a queue back takes a staff id`);let n=hi(e,t.staffId);if(n!==null)throw new Xa(n);return gi(e,t.staffId)},approveApplication(e,t,n){if(!Za(t)||!Qa(t,[`applicationId`,`reserve`]))throw new Xa(`approving takes an application id and a reserve setting`);let r=lt(e,t.applicationId);if(r!==null)throw new Xa(r);let i=ze(t.reserve,n.reserves);if(typeof i==`string`)throw new Xa(i);return ut(e,t.applicationId,i,`player`,n)},declineApplication(e,t,n){if(!Za(t)||!Qa(t,[`applicationId`]))throw new Xa(`declining takes an application id`);let r=lt(e,t.applicationId);if(r!==null)throw new Xa(r);return dt(e,t.applicationId,`player`,n)},keepPlaying(e,t){if(!Za(t)||Object.keys(t).length!==0)throw new Xa(`keeping playing takes no options`);let n=Ji(e);if(n!==null)throw new Xa(n);return Yi(e)}},to={approvePayment:`reviewPayment`,declinePayment:`reviewPayment`,holdPayment:`reviewPayment`,acceptChargeback:`respondChargeback`,fightChargeback:`respondChargeback`,runSettlement:`runSettlement`};function no(e,t,n){let r=to[t],i=r===void 0?{state:e,events:[]}:ca(e,r),a=r===void 0?{state:i.state,events:[]}:Tt(i.state,r,{day:e.clock.day,minute:z(e.clock,n.clock)},n),o=aa(a.state,n);return{state:o.state,events:[...i.events,...a.events,...o.events]}}function ro(e,t,n,r){if(!Za(t))throw new Xa(`payment id must be text`);let i=rr(e,t.paymentId,n);if(i!==null)throw new Xa(i);return or(e,t.paymentId,n,r)}function io(e,t,n){let r=t;if(!Za(r)||typeof r.id!=`string`||r.id===``||r.id.length>64)return{state:e,events:[{type:`commandRejected`,id:Za(r)&&typeof r.id==`string`?r.id:``,reason:`command id must be 1 to 64 characters`}]};let{id:i}=r;if(e.appliedCommandIds.includes(i))return{state:e,events:[{type:`commandIgnored`,id:i,reason:`already applied`}]};if(typeof r.type!=`string`||!Object.hasOwn(eo,r.type))return{state:e,events:[{type:`commandRejected`,id:i,reason:`unknown command type ${JSON.stringify(r.type)}`}]};if(e.bank.runEnd!==null)return{state:e,events:[{type:`commandRejected`,id:i,reason:`the run has ended`}]};let a=eo[t.type],o;try{o=a(e,t.payload,n)}catch(t){if(t instanceof Xa)return{state:e,events:[{type:`commandRejected`,id:i,reason:t.message}]};throw t}let s=Kt(e,o.state),c=$r(s.state,o.events,n),l=no(c.state,t.type,n);return{state:{...l.state,appliedCommandIds:[...e.appliedCommandIds,i]},events:[{type:`commandApplied`,id:i,commandType:t.type},...o.events,...s.events,...c.events,...l.events]}}function ao(e,t,n){let r=sr(e,t,n),i=xn(r.state,t,n),a=Un(i.state,t,n),o=mt(a.state,t),s=Ka(o.state,a.events),c=xi(s.state,t,n),l=c.state.bank.runEnd===null?Ut(c.state,t,n):{state:c.state,events:[]},u=Et(l.state,t,n);return{state:u.state,events:[...r.events,...i.events,...a.events,...o.events,...s.events,...c.events,...l.events,...u.events]}}function oo(e,t,n){let r=_i(e,t,n),i=Ye(r.state,t,n),a=new Set(i.events.map(e=>e.merchantId)),o=a.size===0?{state:i.state,events:[]}:cr(i.state,a,{day:t,minute:n.clock.openMinute},n),s=pt(o.state,t,n),c=bn(s.state,t,n),l=Le(c.state,t,n),u=rn(l.state,t,n),d=Hn(u.state,t,n),f=Pn(Li(d.state,t,n),t,n);return{state:Qn(f.state,t,n),events:[...r.events,...i.events,...o.events,...s.events,...c.events,...l.events,...u.events,...d.events,...f.events]}}function so(e,t,n){let r=co(e,t,n);if(r.state===e)return r;let i=$r(r.state,r.events,n),a=zi(i.state,i.events),o=Ki(a.state);return o.state===r.state?r:{state:o.state,events:[...r.events,...i.events,...a.events,...o.events]}}function co(e,t,n){let r=Ee(e.clock,t,n.clock);if(r.clock===e.clock)return{state:e,events:r.events};if(e.bank.runEnd!==null||na(e))return{state:e,events:[]};let i=[],a=aa(e,n);if(a.events.length>0)return a;let o=e,s=t;for(;;){let e=oa(o,n),t=Ga(o,n),r=Math.min(s,B(o.clock,n.clock),e??2**53-1,t??2**53-1),a=[];if(o=$n(o,o.clock.msIntoDay+r,a),i.push(...a),o.staff.members.length>0){let e=o.clock.msIntoDay+r,t={day:o.clock.day,msIntoDay:Math.min(e,n.clock.realMsPerBusinessDay-1)},a=Wa({...o,clock:t},e,n),s={...a.state,clock:o.clock};if(a.events.length===0)a.state.disputes!==o.disputes&&(o=s);else{let e=Kt(o,s);if(o=e.state,i.push(...a.events,...e.events),o.bank.runEnd!==null)return{state:o,events:i}}}let c=Ee(o.clock,r,n.clock);s-=r,o={...o,clock:c.clock};for(let e of c.events){i.push(e);let t=e.type===`dayEnded`?ao(o,e.day,n):oo(o,e.day,n),r=Kt(o,t.state);if(o=r.state,i.push(...t.events,...r.events),o.bank.runEnd!==null)return{state:o,events:i}}let l=aa(o,n);if(o=l.state,i.push(...l.events),l.events.length>0||s===0)return{state:o,events:i}}}function lo(e,t){let n=e,r=new Set,i=e=>{let t=e.state!==n;if(n=e.state,t||e.events.length>0)for(let t of r)t(n,e.events);return e.events};return{get state(){return n},dispatch:e=>i(io(n,e,t)),advance:e=>i(so(n,e,t)),replace:e=>void i({state:e,events:[]}),subscribe(e){return r.add(e),()=>r.delete(e)}}}function uo(e){if(!/^[a-z0-9]{1,16}$/.test(e))throw RangeError(`session must be 1 to 16 lowercase letters or digits`);let t=1;return(n,r)=>({id:`${e}-${t++}`,type:n,payload:r})}var fo=1e3,po=class{accumulator=0;last=null;handle=null;options;constructor(e){if(!Number.isSafeInteger(e.stepMs)||e.stepMs<=0)throw RangeError(`stepMs must be a positive whole number`);if(!(e.maxFrameMs>=e.stepMs))throw RangeError(`maxFrameMs must be at least stepMs`);this.options=e}get running(){return this.handle!==null}start(){this.running||(this.last=null,this.handle=this.options.scheduler.request(this.onFrame))}stop(){this.handle!==null&&this.options.scheduler.cancel(this.handle),this.handle=null,this.last=null}advance(e){let t=Number.isNaN(e)?0:Math.min(Math.max(e,0),this.options.maxFrameMs);this.accumulator+=t;let n=0;for(;this.accumulator>=this.options.stepMs;)this.accumulator-=this.options.stepMs,this.options.onStep(this.options.stepMs),n+=1;return n}onFrame=e=>{this.last!==null&&this.advance(e-this.last),this.last=e,this.options.onFrame?.(),this.handle!==null&&(this.handle=this.options.scheduler.request(this.onFrame))}},mo={"no-webgl2":`This browser cannot show the 3D garage (it has no WebGL2), so you are playing at the 2D desk. Same game, same save: every station is here.`,"context-lost":`The 3D view stopped and did not come back within 3 seconds, so you are now playing at the 2D desk. Same game, same save: nothing was lost.`};function ho({desk2d:e,fallback:t}){return e?{scene:`2d`,reason:null}:t===null?{scene:`3d`,reason:null}:{scene:`2d`,reason:mo[t]}}var go=[`title`,`menu`,`hidden`,`tutorial`,`hiring`,`rules`,`report`],_o=[`tutorial`];function vo(e){if(!go.includes(e))throw RangeError(`unknown pause reason ${JSON.stringify(e)}`)}var yo=class{held=new Set;onChange;worldWatchers=[];constructor(e,t=[]){for(let e of t)vo(e),this.held.add(e);this.onChange=e}get running(){return this.held.size===0}get worldLive(){for(let e of this.held)if(!_o.includes(e))return!1;return!0}watchWorld(e){this.worldWatchers.push(e)}get reasons(){return go.filter(e=>this.held.has(e))}isHeld(e){return this.held.has(e)}hold(e){vo(e);let t=this.running,n=this.worldLive;this.held.add(e),t&&this.onChange(!1),this.tellWorld(n)}release(e){vo(e);let t=this.worldLive;this.held.delete(e)&&(this.running&&this.onChange(!0),this.tellWorld(t))}tellWorld(e){let t=this.worldLive;if(t!==e)for(let e of this.worldWatchers)e(t)}};function bo(e){return Math.max(1,e-1)}function xo(e){let t=new Map,n=e=>{if(e.clock.msIntoDay!==0||e.bank.runEnd!==null||t.has(e.clock.day))return;t.set(e.clock.day,e);let n=[...t.keys()].sort((e,t)=>e-t);for(let e of n.slice(0,Math.max(0,n.length-3)))t.delete(e)};return n(e),{record:n,target(e){let n=e.bank.runEnd;if(n===null)return null;let r=t.get(bo(n.day));return r===void 0?null:r.companyName===e.companyName?r:{...r,companyName:e.companyName}},rewound(e){for(let n of[...t.keys()])n>e.clock.day&&t.delete(n);n(e)},reset(e){t.clear(),n(e)},get days(){return[...t.keys()].sort((e,t)=>e-t)}}}function So(e,t,n){let r=xo(e.state);return e.subscribe(e=>r.record(e)),{onRewind(){let t=r.target(e.state);t!==null&&(r.rewound(t),e.replace(t))},onNewGame(){let i=e.state.companyName,a=Ya(n.newSeed(),t,{tutorial:!0,onboarding:n.onboarding!==!1});i!==``&&(a=io(a,n.command(`setCompanyName`,{name:i}),t).state),r.reset(a),e.replace(a)},restart(i){let a=ht(i,n.onboarding!==!1,t).state;r.reset(a),e.replace(a)},rewindDay(){let t=e.state.bank.runEnd;return t!==null&&r.target(e.state)!==null?bo(t.day):null}}}var Co=`float.founder.settings`,wo=[`auto`,`low`,`medium`,`high`],To=Object.freeze({version:1,desk2d:!1,reducedMotion:!1,fov:75,quality:`auto`,sound:!1}),Eo={desk2d:e=>typeof e==`boolean`,reducedMotion:e=>typeof e==`boolean`,fov:e=>Number.isSafeInteger(e)&&e>=50&&e<=100,quality:e=>typeof e==`string`&&wo.includes(e),sound:e=>typeof e==`boolean`},Do=Object.keys(Eo);function Oo(e){if(typeof e!=`object`||!e)return!1;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function ko(e){if(e===null||e.length>1024)return To;let t;try{t=JSON.parse(e)}catch{return To}if(!Oo(t)||t.version!==1)return To;let n={...To};for(let e of Do)Object.hasOwn(t,e)&&Eo[e](t[e])&&(n[e]=t[e]);return n}function Ao(e){return JSON.stringify(e)}function jo(e,t,n){if(!Object.hasOwn(Eo,t)||!Eo[t](n))throw RangeError(`${String(t)} cannot be ${JSON.stringify(n)}`);return{...e,[t]:n}}function Mo(e,t){return e.reducedMotion||t}function No(e){if(e===null)return{settings:To,available:!1};try{return{settings:ko(e.getItem(Co)),available:!0}}catch{return{settings:To,available:!1}}}function Po(e,t,n,r,i){let a=n;if(e!==null&&t)try{let t=e.getItem(Co);t!==null&&(a=ko(t))}catch{}return jo(a,r,i)}function Fo(e,t){if(e===null)return!1;try{return e.setItem(Co,Ao(t)),!0}catch{return!1}}Object.freeze({launch:!1,onboarding:!0,reconciliationBreaks:!0,preArbitration:!0,officeMove:!0,sound:!0});var Io={launch:!1,onboarding:!0,reconciliationBreaks:!0,preArbitration:!0,officeMove:!0,sound:!0},Lo=new Set([`__proto__`,`constructor`,`prototype`]),Ro=e=>({check:e});function zo(e){if(typeof e!=`object`||!e||Array.isArray(e))return!1;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function Bo(e=-(2**53-1),t=2**53-1){return Ro((n,r)=>{if(!Number.isSafeInteger(n))return`${r}: expected a whole number`;let i=n;return i<e||i>t?`${r}: expected a whole number from ${e} to ${t}`:null})}var Vo=Ro((e,t)=>typeof e==`boolean`?null:`${t}: expected true or false`);function Ho(e){return Ro((t,n)=>typeof t==`string`?t.length>e?`${n}: text longer than ${e} characters`:null:`${n}: expected text`)}function Uo(e,t=200){return Ro((n,r)=>typeof n!=`string`||n.length>t||!e.test(n)?`${r}: expected text matching ${String(e)}`:null)}function V(...e){return Ro((t,n)=>e.includes(t)?null:`${n}: expected one of ${e.map(e=>JSON.stringify(e)).join(`, `)}`)}function H(e){return Ro((t,n)=>t===null?null:e.check(t,n))}function Wo(e,t){return Ro((n,r)=>{let i=e.check(n,r);return i===null||t.check(n,r)===null?null:i})}function Go(e,t){return!Array.isArray(e)||Object.getPrototypeOf(e)!==Array.prototype?`${t}: expected a list`:Reflect.ownKeys(e).length===e.length+1?null:`${t}: a list with extra keys`}function U(e,t=2**53-1){return Ro((n,r)=>{let i=Go(n,r);if(i!==null)return i;let a=n;if(a.length>t)return`${r}: more than ${t} items`;for(let t=0;t<a.length;t++){let n=e.check(a[t],`${r}[${t}]`);if(n!==null)return n}return null})}function Ko(...e){return Ro((t,n)=>{let r=Go(t,n);if(r!==null)return r;let i=t;if(i.length!==e.length)return`${n}: expected ${e.length} items`;for(let t=0;t<e.length;t++){let r=e[t].check(i[t],`${n}[${t}]`);if(r!==null)return r}return null})}var qo=e=>({optional:e});function Jo(e,t){for(let n of Reflect.ownKeys(e)){if(typeof n!=`string`)return`(a symbol)`;if(Lo.has(n)||!Object.hasOwn(t,n))return n}return null}function W(e){let t=Object.entries(e);return Ro((n,r)=>{if(!zo(n))return`${r}: expected an object`;let i=Jo(n,e);if(i!==null)return Lo.has(i)?`${r}: prototype key ${i}`:`${r}: unknown key ${JSON.stringify(i)}`;for(let[e,i]of t){let t=`${r}.${e}`;if(`optional`in i){if(Object.hasOwn(n,e)){let r=i.optional.check(n[e],t);if(r!==null)return r}continue}if(!Object.hasOwn(n,e))return`${t}: missing`;let a=i.check(n[e],t);if(a!==null)return a}return null})}function Yo(e,t){let n={};for(let r of e)n[r]=t;return W(n)}function Xo(e,t){return Ro((n,r)=>{if(!zo(n))return`${r}: expected an object`;let i=n[e];return typeof i!=`string`||!Object.hasOwn(t,i)?`${r}.${e}: expected one of ${Object.keys(t).join(`, `)}`:t[i].check(n,r)})}function Zo(e,t){return Ro((n,r)=>e.check(n,r)??t(n,r))}var G=Ho(64),Qo=Ho(2e3),$o=Bo(0),K=Bo(1),es=Bo(0,1440),ts=1e10,q=Bo(-1e10,ts),ns=Bo(0,ts),rs=Bo(0,1e4),is=Bo(0),as=Bo(1,S.staff.maxSkill),os=Bo(0,0xffffffff),ss=Uo(/^staff-\d{1,9}$/),cs=Wo(V(`player`),ss),ls=Uo(RegExp(`^merchant:[a-z0-9-]{1,32}:(${k.join(`|`)})$`)),us=Wo(V(...O),ls),ds=V(...g),fs=V(...v),ps=V(...y),ms=V(...lr),hs=V(...new Set(lr.flatMap(e=>ur[e]))),gs=Wo(hs,V(`judgement`)),_s=W({s:Ko(os,os,os,os)}),vs=W({day:K,msIntoDay:Bo(0,S.clock.realMsPerBusinessDay-1)}),ys=W({account:us,amount:q}),bs=Zo(W({id:G,seq:Bo(1),currency:V(`GBP`),day:K,minute:es,memo:Qo,lines:U(ys)}),(e,t)=>e.lines.reduce((e,t)=>e+t.amount,0)===0?null:`${t}: posting does not balance`),xs=W({currency:V(`GBP`),postings:U(bs),nextSeq:Bo(1)}),Ss=Xo(`kind`,{rolling:W({kind:V(`rolling`),bps:rs}),fixed:W({kind:V(`fixed`),targetPence:ns})}),Cs=W({id:Uo(/^[a-z0-9-]{1,32}$/),name:G,type:V(...h),monthsTrading:$o,firstPaymentDay:K,satisfaction:Bo(),status:V(`active`,`left`,`failed`),leftDay:H(K),failedDay:H(K),reserve:Ss,profile:W({fraudBps:rs,disputeBps:rs,refundBps:rs,failureBps:rs})}),ws=W({id:G,merchantId:G,day:K,arrivalMs:$o,signals:W({amount:Bo(1,ts),cardLast4:Uo(/^\d{4}$/),cardAgeDays:$o,cardCountry:Ho(8),ipCountry:Ho(8),threeDs:V(`authenticated`,`attempted`,`notAuthenticated`),velocity24h:$o,riskScore:Bo()}),truth:W({fraudulent:Vo,disputed:Vo}),status:V(`pending`,`held`,`captured`,`declined`),decision:H(W({action:V(`approve`,`decline`),by:cs,reason:V(`decided`,`abandoned`,`merchantStopped`),day:K,minute:es})),capturePostingId:H(G)}),Ts=W({scheduled:U(ws),items:U(ws),nextSeq:Bo(1)}),Es={merchantId:G,captures:$o,gross:q,msc:q,interchange:q,margin:q,refunds:q,recoveries:q,carried:q,reserveHold:q,payout:q},Ds=W({batches:U(W({id:G,day:K,minute:es,by:cs,paymentIds:U(G),merchants:U(W({...Es,recovered:q,postingId:H(G),holdId:H(G),payoutPostingId:H(G)})),payoutDay:K,paidDay:H(K)})),missed:U(W({day:K,merchants:U(W({merchantId:G,payout:q})),total:q})),lastRunDay:H(K),nextBatchSeq:Bo(1)}),Os=W({holds:U(W({id:G,merchantId:G,kind:V(`rolling`,`fixed`),amount:q,batchId:G,takenDay:K,postingId:G,releaseDay:H(K),releasedDay:H(K),releasePostingId:H(G)})),uses:U(W({holdId:G,merchantId:G,chargebackId:G,amount:ns,day:K})),changes:U(W({merchantId:G,day:K,minute:es,from:Ss,to:Ss})),nextHoldSeq:Bo(1)}),ks=W({rng:_s,scheduled:U(W({paymentId:G,reason:ds,approvedDay:K,arrivalDay:K})),items:U(W({id:G,paymentId:G,merchantId:G,reason:ds,amount:ns,fee:ns,approvedBy:W({by:cs,day:K,minute:es}),heldBy:cs,arrivedDay:K,deadlineDay:K,debitPostingId:G,available:U(fs),status:V(`open`,`fighting`,`accepted`,`won`,`lost`,`lostByDefault`),response:H(W({action:V(`accept`,`fight`),by:cs,day:K,minute:es,evidence:U(fs),winBps:rs,resolveDay:H(K)})),outcome:H(W({result:V(`accepted`,`won`,`lost`,`lostByDefault`),day:K,minute:es,text:Qo,heldBy:cs,returnPostingId:H(G)})),recovery:H(W({total:q,fromUnsettled:q,fromReserve:q,fromCash:q,fromPayouts:q,fromNextBatch:q,batchId:H(G),day:K,minute:es,postingId:H(G)}))})),nextSeq:Bo(1)}),As=W({rng:_s,scheduled:U(W({paymentId:G,approvedDay:K,refundDay:K})),items:U(W({id:G,paymentId:G,merchantId:G,amount:ns,day:K,minute:es,postingId:G,batchId:H(G)})),nextSeq:Bo(1)}),js=W({period:Bo(1),fromDay:K,toDay:K,chargebacks:$o,settled:$o,ratioBps:H(is),applies:Vo,band:ps,day:K,minute:es,outcome:V(`pass`,`warning`,`fine`,`termination`,`terminationDeferred`),excessiveInARow:$o,thresholds:W({earlyWarningBps:rs,excessiveBps:rs,minChargebacks:$o,terminateAfterExcessive:$o}),fine:q,finePostingId:H(G),deferredFrom:H(Bo(1))}),Ms=Xo(`kind`,{first:W({kind:V(`first`)}),volume:W({kind:V(`volume`),from:q,to:q}),band:W({kind:V(`band`),from:ps,to:ps,source:V(`ratio`,`review`)})}),Ns=W({what:V(`collateral`,`fine`,`payroll`,`posting`),memo:Qo,amount:q,cashBefore:q,postingId:H(G)}),Ps=Xo(`kind`,{posting:W({kind:V(`posting`),postingId:G,day:K,minute:es,memo:Qo,cashChange:q,cashAfter:q}),review:W({kind:V(`review`),period:Bo(1),day:K,minute:es}),uncovered:W({kind:V(`uncovered`),day:K,minute:es,debit:Ns})}),Fs=W({assessments:U(W({fromDay:K,toDay:K,volume:q,ratioBand:ps,reviewBand:ps,band:ps,bps:rs,byVolume:q,minimum:q,required:q,day:K,minute:es,batchId:G,heldBefore:q,topUp:q,postingId:H(G),reasons:U(Ms)})),reviews:U(js),founderLoans:U(W({day:K,minute:es,amount:ns,postingId:G,covers:Qo})),deferredTermination:H(Bo(1)),runEnd:H(W({day:K,minute:es,cause:V(`cashShortfall`,`terminated`),debit:H(Ns),period:H(Bo(1)),chain:U(Ps)}))}),Is=W({active:Vo,steps:Yo(Xi,V(`waiting`,`prompted`,`done`,`skipped`)),prompt:H(V(`welcome`,...Xi)),chargebackPaymentId:H(G)}),Ls={id:Uo(/^staff-\d{1,9}$/),role:V(...b),name:G,skill:as,salaryPence:ns,capacity:$o},Rs=W({...Ls,hiredDay:K,hiredMinute:es}),zs=W({rng:_s,jobs:Yo(vt,Vo),unlocked:H(W({day:K,minute:es,why:V(`coreJobs`,`dayEnd`)})),prompt:Vo,candidates:U(W(Ls)),members:U(Rs),former:U(Rs),nextId:Bo(1)}),Bs=W({paydays:U(W({day:K,minute:es,fromDay:K,toDay:K,lines:U(W({staffId:G,days:$o,amount:q})),total:q,postingId:H(G)}))}),Vs=W({conditions:U(W({signal:G,comparison:V(...dr),value:Wo(Bo(),Ho(64))})),action:hs}),Hs=W({action:gs}),Us=Xo(`kind`,{rule:W({kind:V(`rule`),index:$o}),fallback:W({kind:V(`fallback`)})}),Ws=W({rng:_s,day:K,worked:U(W({staffId:ss,count:$o})),rules:U(W({staffId:ss,ruleSet:W({rules:U(Vs),fallback:Hs}),day:K,minute:es})),decisions:U(W({id:G,staffId:ss,station:ms,itemId:G,day:K,minute:es,source:Us,rule:H(Vs),fallback:H(Hs),intended:gs,done:Wo(hs,V(`skip`)),mistake:H(V(...ha)),errorBps:rs,queue:$o,capacity:$o})),escalations:U(W({id:G,decisionId:G,staffId:ss,station:ms,itemId:G,day:K,minute:es,deadlineDay:K,deadlineMinute:es})),missed:U(W({staffId:ss,chargebackId:G,deadlineDay:K,mistake:V(`slip`)})),nextDecision:Bo(1),nextEscalation:Bo(1)}),Gs=W({items:U(W({id:G,staffId:ss,station:ms,mistake:V(...ha),source:H(Us),rule:H(Vs),fallback:H(Hs),day:K,minute:es,costs:U(W({cause:V(...Hr),decisionId:H(G),paymentId:H(G),chargebackId:H(G),settlementDay:H(K),day:K,minute:es,amount:q,fromCash:H(q),postingIds:U(G)})),status:V(`open`,`closed`),response:H(W({kind:V(...Wr),day:K,minute:es,station:H(ms)}))})),coaching:U(W({staffId:ss,incidentId:G,startDay:K,skillDay:K,cost:q,postingId:G,done:Vo})),leavers:U(W({staffId:ss,incidentId:G,day:K,minute:es,days:$o,finalPay:q,postingId:H(G)})),benched:U(ss),nextId:Bo(1)}),Ks=W({rng:_s,enabled:Vo,applications:U(W({id:G,name:G,type:V(...h),arrivedDay:K,expiresDay:K,signals:W({monthsTrading:$o,websiteCheck:V(`consistent`,`concerns`),directorCheck:V(`clear`,`flagged`),expectedMonthlyVolumePence:ns,averageTicketPence:ns}),truth:W({sound:Vo}),profile:W({fraudBps:rs,disputeBps:rs,refundBps:rs,failureBps:rs}),status:V(`pending`,`approved`,`declined`,`withdrawn`),decision:H(W({day:K,minute:es,by:Wo(cs,V(`preApproved`)),action:V(`approve`,`decline`),reserve:H(Ss),merchantId:H(Uo(/^[a-z0-9-]{1,32}$/))}))})),nextDay:K,nextId:Bo(1)}),qs=W({firstMistake:H(W({staffId:ss,hiredDay:K,status:V(`waiting`,`forced`,`met`),decisionId:H(G),incidentId:H(G),incidentDay:H(K)})),firstReview:{optional:H(W({review:js,firstIncidentId:G,settledPayments:$o,settledVolume:q,margin:q,chargebackLosses:Yo(g,q),fines:q,totalLosses:q,reservesHeld:q,collateralHeld:q,collateralRequired:H(q),costliest:H(W({incidentId:G,lost:q,forgone:q})),open:Vo}))}}),Js=Zo(Ho(40),(e,t)=>{let n=!1;for(let t=0;t<e.length;t++){let r=e.charCodeAt(t);(r<32||r>=127&&r<=159)&&(n=!0)}return n||e!==e.trim()?`${t}: not a company name the game would accept`:null}),Ys=W({stateVersion:Zo(Bo(1),(e,t)=>e===1?null:`${t}: expected 1`),paramsVersion:Bo(1),seed:os,rng:_s,clock:vs,ledger:xs,merchants:U(Cs),merchantRng:_s,payments:Ts,settlement:Ds,reserves:Os,disputes:ks,refunds:As,bank:Fs,tutorial:Is,staff:zs,payroll:Bs,work:Ws,incidents:Gs,onboarding:qo(Ks),story:qs,appliedCommandIds:U(Ho(128)),companyName:Js});function Xs(e,t){let n=Math.max(t.disputes.windowDays,t.bank.collateralVolumeDays,t.bank.monitoringPeriodDays);return Math.max(0,e.clock.day-1-n)}function Zs(e,t){let n=Xs(e,t);if(n<1)return e;let r=e=>e<=n,i=$s(e,e.refunds.items.filter(e=>e.batchId===null||!r(e.day)),r),a=new Set(i.map(e=>e.id)),o=e.refunds.items.filter(e=>e.batchId===null||!r(e.day)||a.has(e.paymentId)),s=Qs(e,r),c=new Set(s.map(e=>e.id)),l=e.reserves.uses.filter(e=>c.has(e.holdId)),u=e.payroll.paydays.filter(e=>!r(e.day)),d=e.bank.assessments.filter((e,t,n)=>!r(e.day)||e.topUp>0||t===n.length-1),f=tc(e,a,r),p=nc(e,f,r),m={...e,payments:i.length===e.payments.items.length?e.payments:{...e.payments,items:i},refunds:o.length===e.refunds.items.length?e.refunds:{...e.refunds,items:o},reserves:s.length===e.reserves.holds.length?e.reserves:{...e.reserves,holds:s,uses:l},payroll:u.length===e.payroll.paydays.length?e.payroll:{...e.payroll,paydays:u},bank:d.length===e.bank.assessments.length?e.bank:{...e.bank,assessments:d},work:f===e.work.decisions?e.work:{...e.work,decisions:f},...p===e.onboarding?{}:{onboarding:p}},h=new Set;sc({...m,settlement:null,ledger:null},h);let g=new Map(e.ledger.postings.map(e=>[e.id,e.seq])),_=rc(e.settlement.batches,r,i,o,g,h),v={...m,settlement:_===e.settlement.batches?e.settlement:{...e.settlement,batches:_}},y=ae(e.ledger,cc(v,r),ts);return y===e.ledger?v:{...v,ledger:y}}function Qs(e,t){let n=new Map;for(let r of e.reserves.uses){let e=n.get(r.holdId)??{amount:0,recent:!1};n.set(r.holdId,{amount:e.amount+r.amount,recent:e.recent||!t(r.day)})}let r=e=>{let r=n.get(e.id);return t(e.takenDay)&&r!==void 0&&!r.recent&&r.amount===e.amount},i=e.reserves.holds.filter(e=>e.releasedDay===null?!r(e):!t(e.releasedDay));return i.length===e.reserves.holds.length?e.reserves.holds:i}function $s(e,t,n){let r=new Set;for(let t of e.disputes.scheduled)r.add(t.paymentId);for(let t of e.disputes.items)ec(t,n)||r.add(t.paymentId);for(let t of e.refunds.scheduled)r.add(t.paymentId);for(let e of t)r.add(e.paymentId);for(let t of e.work.escalations)r.add(t.itemId);sc([e.incidents,e.story],r);let i=new Set(e.settlement.batches.flatMap(e=>e.paymentIds)),a=e=>e.decision!==null&&n(e.decision.day)&&!r.has(e.id)&&(e.status===`declined`||e.status===`captured`&&i.has(e.id)),o=e=>e.decision!==null&&e.decision.action===`approve`&&e.decision.by!==`player`&&e.capturePostingId!==null?`${e.decision.by}:${e.decision.day}`:null,s=new Set;for(let t of e.payments.items){let e=o(t);e!==null&&!a(t)&&s.add(e)}let c=e.payments.items.filter(e=>{let t=o(e);return!a(e)||t!==null&&s.has(t)});return c.length===e.payments.items.length?e.payments.items:c}function ec(e,t){if(e.outcome===null||!t(e.arrivedDay)||!t(e.outcome.day))return!1;let n=e.recovery;return n===null||t(n.day)&&(n.fromNextBatch===0||n.batchId!==null)}function tc(e,t,n){let r=new Set;for(let t of e.work.escalations)r.add(t.decisionId);let i=e.story.firstMistake?.decisionId;i!=null&&r.add(i);for(let t of e.incidents.items){let e=t.costs[0]?.decisionId;e!=null&&r.add(e)}let a=new Set(e.disputes.items.filter(e=>e.outcome===null).map(e=>e.id)),o=e=>e.station===`authorisation`?t.has(e.itemId):e.station===`disputes`&&a.has(e.itemId),s=e.work.decisions.filter(e=>!n(e.day)||r.has(e.id)||o(e));return s.length===e.work.decisions.length?e.work.decisions:s}function nc(e,t,n){let r=e.onboarding;if(r===void 0)return r;let i=new Set;for(let e of t)e.station===`applications`&&i.add(e.itemId);for(let t of e.work.escalations)t.station===`applications`&&i.add(t.itemId);let a=e=>e.status!==`pending`&&n(e.decision?.day??e.expiresDay),o=r.applications.filter(e=>!a(e)||i.has(e.id));return o.length===r.applications.length?r:{...r,applications:o}}function rc(e,t,n,r,i,a){let o=new Map(n.map(e=>[e.id,e.merchantId])),s=new Map;for(let e of r)e.batchId!==null&&s.set(e.batchId,[...s.get(e.batchId)??[],e.merchantId]);let c=e=>e.merchants.some(e=>e.payoutPostingId===null&&e.payout-e.recovered>0),l=new Set(e.slice(-5)),u=e=>t(e.day)&&e.paidDay!==null&&!c(e)&&!l.has(e),d=e=>e.paymentIds.filter(e=>o.has(e)),f=e=>new Set([...d(e).map(e=>o.get(e)),...s.get(e.id)??[]]),p=e=>e.by!==`player`&&f(e).size>0,m=e.filter(e=>u(e)&&f(e).size===0),h=new Map,g=new Map;for(let t of e){if(!u(t))continue;let e=d(t),n=f(t);if(p(t))g.set(t,{...t,paymentIds:e,merchants:t.merchants.map(e=>n.has(e.merchantId)?e:{...e,postingId:null,holdId:null})});else if(m.length!==0){for(let e of t.merchants){if(n.has(e.merchantId))continue;let t=h.get(e.merchantId);h.set(e.merchantId,t===void 0?ac(e):oc(t,e,i))}n.size>0&&(e.length<t.paymentIds.length||n.size<t.merchants.length)&&g.set(t,{...t,paymentIds:e,merchants:t.merchants.filter(e=>n.has(e.merchantId))})}}let _=m.at(-1),v=e=>({id:e.id,day:e.day,minute:e.minute,by:e.by,paymentIds:[],merchants:[...h.keys()].sort().map(e=>h.get(e)),payoutDay:e.payoutDay,paidDay:e.paidDay}),y=e=>e.by!==`player`&&a.has(e.id)?[{...e,paymentIds:[],merchants:[]}]:[],b=e.flatMap(e=>e===_?[v(e)]:m.includes(e)?y(e):[g.get(e)??e]);return b.length===e.length&&b.every((t,n)=>t===e[n]||ic(t,e[n]))?e:b}var ic=(e,t)=>JSON.stringify(e)===JSON.stringify(t),ac=e=>({...e,postingId:null,holdId:null});function oc(e,t,n){let r=e=>e===null?-1:n.get(e)??-1;return{merchantId:e.merchantId,captures:e.captures+t.captures,gross:e.gross+t.gross,msc:e.msc+t.msc,interchange:e.interchange+t.interchange,margin:e.margin+t.margin,refunds:e.refunds+t.refunds,recoveries:e.recoveries+t.recoveries,carried:e.carried+t.carried,reserveHold:e.reserveHold+t.reserveHold,payout:e.payout+t.payout,recovered:e.recovered+t.recovered,postingId:null,holdId:null,payoutPostingId:r(t.payoutPostingId)>=r(e.payoutPostingId)?t.payoutPostingId??e.payoutPostingId:e.payoutPostingId}}function sc(e,t){if(typeof e==`string`)t.add(e);else if(Array.isArray(e))for(let n of e)sc(n,t);else if(typeof e==`object`&&e)for(let n of Object.values(e))sc(n,t)}function cc(e,t){let n=new Set;sc({...e,ledger:null},n);let r=new Map(e.merchants.map(e=>[e.id,e.name])),i=e=>[...new Set([...e].flatMap(([e,t])=>t!==0n&&e.startsWith(`merchant:`)?[e.split(`:`)[1]]:[]))].sort(),a=new Map;for(let r of e.ledger.postings)t(r.day)&&!n.has(r.id)&&a.set(r.id,`${r.day}|${i(r.lines.map(e=>[e.account,BigInt(e.amount)])).join(`,`)}`);for(let t=!0;t;){let n=new Map;for(let t of e.ledger.postings){let e=a.get(t.id);if(e===void 0)continue;let r=n.get(e)??new Map;for(let e of t.lines)r.set(e.account,(r.get(e.account)??0n)+BigInt(e.amount));n.set(e,r)}let r=new Map;for(let[e,t]of n)r.set(e,`${e.split(`|`)[0]}|${i(t).join(`,`)}`);t=!1;for(let[e,n]of a){let i=r.get(n);i!==n&&(a.set(e,i),t=!0)}}return e=>{let t=a.get(e.id);if(t===void 0)return null;let[n,i]=t.split(`|`);return{key:t,memo:`Day ${n} totals${i===``?``:` for ${i.split(`,`).map(e=>r.get(e)??e).join(`, `)}`}, folded`}}}function lc(e){let t=Ys.check(e,`state`);return t===null?{ok:!0,state:e}:{ok:!1,problem:t}}function uc(e){try{return{ok:!0,value:JSON.parse(e,(e,t)=>{if(Lo.has(e))throw SyntaxError(`prototype key ${e}`);return t})}}catch(e){return{ok:!1,problem:e instanceof Error?e.message:`not JSON`}}}function dc(e,t,n=3){let r={...e,tutorial:{...e.tutorial,active:!1,prompt:null}},i=Math.floor(t.clock.realMsPerBusinessDay/2);try{for(let e=0;e<n*2;e++)r=so(r,i,t).state;return null}catch(e){return e instanceof Error?`${e.name}: ${e.message}`:`the game could not go on`}}var fc=`float.founder.save`,pc=`params-12.state-1`,mc=4194304,hc=[`format`,`version`,`build`,`generation`,`day`,`checksum`];function gc(e){let t=0x811c9dc5;for(let n=0;n<e.length;n++)t^=e.charCodeAt(n),t=Math.imul(t,16777619);return(t>>>0).toString(16).padStart(8,`0`)}function _c(e,t,n=S){let r=JSON.stringify(Zs(e,n)),i={format:fc,version:1,build:t.build,generation:t.generation,day:e.clock.day,checksum:gc(r)};return`${JSON.stringify(i)}\n${r}`}function vc(e){if(typeof e!=`object`||!e)return!1;let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}function yc(e,t){return Object.keys(e).length===t.length&&t.every(t=>Object.hasOwn(e,t))}var bc=(e,t)=>Number.isSafeInteger(e)&&e>=t;function xc(e){let t;try{t=JSON.parse(e)}catch{return null}if(!vc(t)||!yc(t,hc))return null;let{format:n,version:r,build:i,generation:a,day:o,checksum:s}=t;return n!==`float.founder.save`||!bc(r,1)||typeof i!=`string`||i.length>64||!bc(a,1)||!bc(o,1)||typeof s!=`string`||!/^[0-9a-f]{8}$/.test(s)?null:t}function Sc(e){if(e===null||e.length>4194304)return null;let t=e.indexOf(`
`);return t<0?null:xc(e.slice(0,t))}var Cc=Object.freeze([]),wc=Object.freeze({version:1,chain:Cc});function Tc(e){let{version:t,chain:n}=e;if(!Number.isSafeInteger(t)||t<1)return`version ${t} is not a format`;if(n.length!==t-1)return`${n.length} migrations for format ${t}: expected ${t-1}`;for(let e=0;e<n.length;e++)if(n[e].from!==e+1)return`migration ${e} is from ${n[e].from}: expected ${e+1}`;return null}function Ec(e,t,n=wc){let r=Tc(n);if(r!==null)return{ok:!1,problem:r};if(!Number.isSafeInteger(t)||t<1)return{ok:!1,problem:`format ${t} is not a format`};if(t>n.version)return{ok:!1,problem:`format ${t} is newer than ${n.version}`};let i=e;for(let e=t;e<n.version;e++)try{i=n.chain[e-1].migrate(i)}catch(t){return{ok:!1,problem:`migration from format ${e} failed: ${t instanceof Error?t.message:String(t)}`}}return{ok:!0,body:i}}function Dc(e){if(e===null)return null;let t=e.indexOf(`
`);if((t<0?e.length:t)>4096)return null;let n=t<0?e:e.slice(0,t);try{let e=JSON.parse(n);if(typeof e!=`object`||!e||Array.isArray(e))return null;let{format:t,version:r}=e;return t===`float.founder.save`&&Number.isSafeInteger(r)&&r>=1?r:null}catch{return null}}function Oc(e,t=wc){if(e===null)return{ok:!1,reason:`missing`,version:null};if(e.length>4194304)return{ok:!1,reason:`too long`,version:null};let n=Dc(e);if(n!==null&&n>t.version)return{ok:!1,reason:`newer version`,version:n};let r=Sc(e);if(r===null)return{ok:!1,reason:`not a save`,version:n};let i=e.slice(e.indexOf(`
`)+1);if(gc(i)!==r.checksum)return{ok:!1,reason:`checksum mismatch`,version:r.version};let a=uc(i);if(!a.ok)return{ok:!1,reason:`damaged body`,version:r.version};let o=Ec(a.value,r.version,t);if(!o.ok)return{ok:!1,reason:`migration failed`,version:r.version};let s=lc(o.body);return!s.ok||s.state.clock.day!==r.day?{ok:!1,reason:`wrong shape`,version:r.version}:{ok:!0,header:r,state:s.state,migratedFrom:r.version===t.version?null:r.version}}var kc=Object.freeze({a:`float.founder.save.a`,b:`float.founder.save.b`}),Ac=`float.founder.save.meta`,jc=e=>e===`a`?`b`:`a`;function Mc(e,t){try{return{ok:!0,value:e.getItem(t)}}catch{return{ok:!1}}}function Nc(e,t,n){try{return e.setItem(t,n),!0}catch{return!1}}var Pc=Object.freeze({a:kc.a,b:kc.b,meta:Ac});function Fc(e){let t=`float.founder.save.v${e}`;return Object.freeze({a:`${t}.a`,b:`${t}.b`,meta:`${t}.meta`})}var Ic=[`version`,`build`,`generation`,`current`,`day`];function Lc(e){if(e===null||e.length>512)return null;let t;try{t=JSON.parse(e)}catch{return null}if(typeof t!=`object`||!t||Array.isArray(t)||Object.getPrototypeOf(t)!==Object.prototype)return null;let n=t;return Object.keys(n).length!==Ic.length||!Ic.every(e=>Object.hasOwn(n,e))||n.version!==1||typeof n.build!=`string`||n.build.length>64||!Number.isSafeInteger(n.generation)||n.generation<1||n.current!==`a`&&n.current!==`b`||!Number.isSafeInteger(n.day)||n.day<1?null:n}function Rc(e){if(e===null||e.length>65536)return null;try{let t=JSON.parse(e);if(typeof t!=`object`||!t||Array.isArray(t))return null;let{version:n}=t;return Number.isSafeInteger(n)&&n>=1?n:null}catch{return null}}function zc(e,t,n,r){let i=[Dc(e),Dc(t)].filter(e=>e!==null&&e>r);if(i.length>0)return Math.max(...i);let a=Rc(n);return a!==null&&a>1?null:void 0}function Bc(e,t=Pc){let n=Mc(e,t.meta),r=n=>{let r=Mc(e,t[n]);return r.ok?Sc(r.value)?.generation??0:0},i=r(`a`),a=r(`b`),o=n.ok?Lc(n.value)?.generation??0:0;return{slot:i<=a?`b`:`a`,generation:Math.max(i,a,o)}}function Vc(e,t=Pc){let n=Bc(e,t),r=Mc(e,t.meta),i=r.ok?Lc(r.value):null;if(i===null)return n;let a=n=>{let r=Mc(e,t[n]);return r.ok&&Oc(r.value).ok},o=jc(i.current);return{slot:!a(i.current)&&a(o)?o:i.current,generation:n.generation}}function Hc(e,t,n,r=Pc,i=1){let a=n,o=null,s=t=>{let n=Mc(e,t);return n.ok?n.value:null},c=(n,o)=>{if(zc(s(r.a),s(r.b),s(r.meta),i)!==void 0)return`newer`;let c=jc(o.slot),l=o.generation+1;if(!Nc(e,r[c],_c(n,{build:t,generation:l})))return`failed`;let u={version:1,build:t,generation:l,current:c,day:n.clock.day};return Nc(e,r.meta,JSON.stringify(u))?(a={slot:c,generation:l},`saved`):`failed`},l=t=>c(t,a??(o??=Bc(e,r)));return{save:e=>l(e)===`saved`,write:l,claim(t){return o=Vc(e,r),c(t,o)},get last(){return a}}}var Uc=`founder-unreadable-1.`;function Wc(e){let t=new TextEncoder().encode(e),n=``;for(let e=0;e<t.length;e+=32768)n+=String.fromCharCode(...t.subarray(e,e+32768));return btoa(n).replaceAll(`+`,`-`).replaceAll(`/`,`_`).replace(/=+$/,``)}function Gc(e){return Uc+Wc(JSON.stringify({meta:e.meta,a:e.a,b:e.b}))}function Kc(e,t){let n=[Mc(e,t.meta),Mc(e,t.a),Mc(e,t.b)];if(!n.every(e=>e.ok))return null;let[r,i,a]=n.map(e=>e.ok?e.value:null);return{meta:r,a:i,b:a}}function qc(e,t){if(e.meta===null&&e.a===null&&e.b===null)return{kind:`none`};let n={a:e.a,b:e.b},r=Lc(e.meta);if(r!==null){let i=Oc(n[r.current],t);if(i.ok)return Jc(`current`,i,r.current);let a=jc(r.current),o=Oc(n[a],t);return o.ok?{...Jc(`backup`,o,a),why:i.reason}:{kind:`unreadable`,code:Gc(e)}}let i=[`a`,`b`].map(e=>({slot:e,read:Oc(n[e],t)})).flatMap(e=>e.read.ok?[{slot:e.slot,read:e.read}]:[]).sort((e,t)=>t.read.header.generation-e.read.header.generation);return i.length===0?{kind:`unreadable`,code:Gc(e)}:{...Jc(`backup`,i[0].read,i[0].slot),why:`no save record`}}function Jc(e,t,n){return{kind:e,state:t.state,header:t.header,position:{slot:n,generation:t.header.generation},migratedFrom:t.migratedFrom}}function Yc(e,t=wc){if(e===null)return{kind:`none`};let n=Kc(e,Pc);if(n===null)return{kind:`none`};let r=zc(n.a,n.b,n.meta,t.version);if(r===void 0)return qc(n,t);let i=Fc(t.version),a=Kc(e,i);return{kind:`newer`,version:r,keys:i,game:a===null?{kind:`none`}:qc(a,t)}}var Xc=e=>e.kind===`newer`?e.keys:Pc,Zc=e=>e.kind===`newer`?e.game:e;function Qc(e,t,n=Pc){let r=`idle`,i=[],a=e=>{if(e!==r){r=e;for(let t of i)t(e)}},o=e=>(a(e===`saved`?`saving`:e===`newer`?`newer`:`unavailable`),e===`saved`),s=()=>{if(e===null||t===null)return null;let r=Mc(e,n.meta);if(!r.ok)return null;let i=Lc(r.value);return i===null||i.generation===t.last?.generation},c=null,l=()=>{if(e===null)return null;let t=Mc(e,n.meta);return t.ok?t.value:null},u=e=>{if(t===null)return o(`failed`);let n=l(),r=t.claim(e);return c=r===`failed`?{meta:n}:null,o(r)};return{get status(){return r},claim:u,needsClaim(){return r===`other-tab`||c!==null||(r===`saving`||r===`unavailable`)&&s()===!1},save(e){return r===`idle`?u(e):r===`other-tab`||r===`newer`?!1:t===null?o(`failed`):c===null?s()===!1?(a(`other-tab`),!1):o(t.write(e)):l()===c.meta?u(e):(c=null,a(`other-tab`),!1)},storageChanged(e,i){if(e!==n.meta||r!==`saving`||t===null)return!1;let o=Lc(i);return o===null||o.generation<=(t.last?.generation??0)?!1:(a(`other-tab`),!0)},onChange(e){i.push(e)}}}var $c=`FOUNDER-SAVE-`,el=mc,tl=Object.freeze({empty:`Paste a save code into the box first.`,"too long":`That is too long to be a save code from this game.`,"not a code":`That is not a save code from this game.`,"unreadable data":`That is a copy of save data that could not be read, not a game that can be loaded.`,"unsupported version":`That save code comes from a different version of the game, which this one cannot load.`,"cannot unpack":`This browser cannot open that save code. Try it in an up-to-date browser.`,damaged:`That save code is damaged or incomplete. Check that you copied all of it.`,invalid:`That save code holds something this game cannot load. It may have been changed.`}),nl=/^([zp])\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/,rl=/^(\d{1,6})\./;function il(e){let t=``;for(let n=0;n<e.length;n+=32768)t+=String.fromCharCode(...e.subarray(n,n+32768));return btoa(t).replaceAll(`+`,`-`).replaceAll(`/`,`_`).replace(/=+$/,``)}function al(e){if(!/^[A-Za-z0-9_-]*$/.test(e)||e.length%4==1)return null;let t;try{t=atob(e.replaceAll(`-`,`+`).replaceAll(`_`,`/`))}catch{return null}let n=new Uint8Array(t.length);for(let e=0;e<t.length;e++)n[e]=t.charCodeAt(e);return n}var ol=()=>typeof CompressionStream==`function`,sl=()=>typeof DecompressionStream==`function`;async function cl(e,t){let n=e.getReader(),r=[],i=0;for(;;){let{done:e,value:a}=await n.read();if(e)break;if(i+=a.length,i>t)return await n.cancel().catch(()=>{}),null;r.push(a)}let a=new Uint8Array(i),o=0;for(let e of r)a.set(e,o),o+=e.length;return a}async function ll(e){return await cl(new Blob([e]).stream().pipeThrough(new CompressionStream(`deflate-raw`)),2**53-1)}async function ul(e,t){try{let n=await cl(new Blob([e]).stream().pipeThrough(new DecompressionStream(`deflate-raw`)),t);return n===null?{ok:!1,reason:`too long`}:{ok:!0,bytes:n}}catch{return{ok:!1,reason:`damaged`}}}async function dl(e,t=ol()?`z`:`p`){return fl(_c(e,{build:pc,generation:1}),t)}async function fl(e,t){let n=new TextEncoder().encode(e),r=il(t===`z`?await ll(n):n);return`${$c}1.${t}.${r}.${gc(r)}`}var pl=e=>({ok:!1,reason:e});async function ml(e){if(typeof e!=`string`)return pl(`not a code`);if(e.length>2097152)return pl(`too long`);let t=e.replace(/\s+/g,``);if(t===``)return pl(`empty`);if(t.startsWith(`founder-unreadable-1.`))return pl(`unreadable data`);if(!t.startsWith(`FOUNDER-SAVE-`))return pl(`not a code`);let n=t.slice(13),r=rl.exec(n);if(r===null)return pl(`not a code`);if(Number(r[1])!==1)return pl(`unsupported version`);let i=nl.exec(n.slice(r[0].length));if(i===null)return pl(`damaged`);let[,a,o,s]=i;if(gc(o)!==s)return pl(`damaged`);let c=al(o);if(c===null)return pl(`damaged`);let l;if(a===`z`){if(!sl())return pl(`cannot unpack`);let e=await ul(c,el);if(!e.ok)return pl(e.reason);l=e.bytes}else l=c;let u;try{u=new TextDecoder(`utf-8`,{fatal:!0}).decode(l)}catch{return pl(`damaged`)}let d=Oc(u);return d.ok?dc(d.state,S)===null?{ok:!0,state:d.state}:pl(`invalid`):d.reason===`newer version`?pl(`unsupported version`):pl(`invalid`)}function J(e){if(!Number.isSafeInteger(e))throw RangeError(`not whole pence: ${e}`);let t=e<0,n=String(Math.abs(e)).padStart(3,`0`),r=n.slice(0,-2).replace(/\B(?=(\d{3})+$)/g,`,`);return`${t?`−`:``}£${r}.${n.slice(-2)}`}function hl(e){let t=Math.floor(e/60),n=e%60;return`${String(t).padStart(2,`0`)}:${String(n).padStart(2,`0`)}`}function gl(e,t){return`Day ${e} · ${hl(t)}`}function _l(e){if(!Number.isSafeInteger(e)||e<0)throw RangeError(`not whole basis points: ${e}`);return`${Math.floor(e/100).toLocaleString(`en-GB`)}.${String(e%100).padStart(2,`0`)}%`}function vl(e,t){return gl(e.clock.day,z(e.clock,t.clock))}function yl(e,t){return`Saved in this browser: ${e.companyName===``?``:`${e.companyName}, `}${vl(e,t)}`}var bl=`Loaded your backup save`;function xl(e,t){return`Your latest save could not be read, so the game loaded the backup from ${vl(e,t)}. Play after that was not kept.`}function Sl(e,t,n){let r=e.createElement(`p`);return r.className=`continue-detail`,r.textContent=yl(t,n),r}function Cl(e,t){let n=e.createElement(`aside`);n.className=`save-notice`,n.hidden=!0,n.setAttribute(`role`,`status`),n.setAttribute(`aria-labelledby`,`save-notice-heading`);let r=e.createElement(`h2`);r.id=`save-notice-heading`,r.textContent=bl;let i=e.createElement(`p`),a=e.createElement(`button`);a.type=`button`,a.textContent=`Got it`,a.addEventListener(`click`,()=>{n.hidden=!0});let o=e.createElement(`div`);return o.className=`actions`,o.append(a),n.append(r,i,o),{element:n,showBackup(e){i.textContent=xl(e,t),n.hidden=!1}}}var wl=`Your saved game is from a newer version`,Tl=`It was saved by a newer version of the game than this one, which cannot open it. It is kept exactly as it is, for when the newer version is back. A new game here is saved separately and will not overwrite it.`;function El(e){let t=e.createElement(`section`);t.className=`newer-save`,t.setAttribute(`aria-labelledby`,`newer-save-heading`);let n=e.createElement(`h2`);n.id=`newer-save-heading`,n.textContent=wl;let r=e.createElement(`p`);return r.textContent=Tl,t.append(n,r),t}var Dl=`Your saved game could not be read`,Ol=`Neither your latest save nor its backup could be read, so a new game starts. The data that could not be read is below as a save code: copy it if you want to keep it.`,kl=`Unreadable save data`,Al=`Copy save code`,jl=`Copied.`,Ml=`Select the code in the box and copy it.`;function Nl(e,t,n){let r=e.createElement(`section`);r.className=`unreadable-save`,r.setAttribute(`aria-labelledby`,`unreadable-save-heading`);let i=e.createElement(`h2`);i.id=`unreadable-save-heading`,i.textContent=Dl;let a=e.createElement(`p`);a.textContent=Ol;let o=e.createElement(`label`);o.htmlFor=`unreadable-save-code`,o.textContent=kl;let s=e.createElement(`textarea`);s.id=`unreadable-save-code`,s.readOnly=!0,s.spellcheck=!1,s.value=t;let c=e.createElement(`p`);c.setAttribute(`role`,`status`);let l=e.createElement(`button`);l.type=`button`,l.textContent=Al,l.addEventListener(`click`,()=>{let e=()=>{s.focus(),s.select(),c.textContent=Ml};if(typeof n.clipboard?.writeText!=`function`)return e();n.clipboard.writeText(t).then(()=>{c.textContent=jl},e)});let u=e.createElement(`div`);return u.className=`actions`,u.append(l),r.append(i,a,o,s,u,c),r}var Pl=`Something went wrong`,Fl=`An error stopped the game. Nothing has been sent anywhere: the error report below stays on this device unless you copy it.`,Il=`Reload from last save`,Ll=`Start again`,Rl=`Copy error report`,zl=`Error report`,Bl=`Copied the error report.`,Vl=`Select the report in the box and copy it.`;function Hl(e,t){let n=e.createElement(`section`);n.className=`crash`,n.setAttribute(`role`,`alertdialog`),n.setAttribute(`aria-labelledby`,`crash-heading`);let r=e.createElement(`h2`);r.id=`crash-heading`,r.tabIndex=-1,r.textContent=Pl;let i=e.createElement(`p`);i.textContent=Fl;let a=e.createElement(`p`);a.textContent=t.lastSave??`There is no save in this browser, so the game starts again from the title screen.`;let o=e.createElement(`button`);o.type=`button`,o.textContent=t.lastSave===null?Ll:Il,o.addEventListener(`click`,()=>t.onReload());let s=e.createElement(`label`);s.htmlFor=`crash-report`,s.textContent=zl;let c=e.createElement(`textarea`);c.id=`crash-report`,c.readOnly=!0,c.spellcheck=!1,c.value=t.report;let l=e.createElement(`button`);l.type=`button`,l.textContent=Rl;let u=e.createElement(`p`);u.setAttribute(`role`,`status`);let d=async()=>{let e=t.device.clipboard?.writeText;if(typeof e==`function`)try{await e(t.report),u.textContent=Bl;return}catch{}c.focus(),c.select(),u.textContent=Vl};l.addEventListener(`click`,()=>void d());let f=e.createElement(`div`);return f.className=`actions`,f.append(o,l),n.append(r,i,a,f,u,s,c),{element:n,copy:d}}function Ul(e,t){let n=t.cutoffMinute-t.openMinute;return t.openMinute+Math.floor(e.arrivalMs*n/t.realMsPerBusinessDay)}var Wl=-1,Gl=2**53-1;function Kl(e,t){let n=new Map(e.ledger.postings.map(e=>[e.id,e])),r=e=>n.get(e),i=e=>e===null?void 0:n.get(e)?.seq,a=new Map,o=0,s=(e,t,n=i(t.postingId)??Gl)=>{let r=a.get(e);r!==void 0&&r.push({step:t,key:n,n:o++})};for(let n of e.payments.items){if(a.set(n.id,[]),s(n.id,{stage:`arrived`,day:n.day,minute:Ul(n,t),postingId:null},Wl),n.decision===null){let t=n.status===`held`?`held`:`pending`;s(n.id,{stage:`waiting`,status:t,day:e.clock.day,minute:Gl,postingId:null});continue}let r=n.decision,o=i(n.capturePostingId);s(n.id,{stage:`decided`,decision:r,day:r.day,minute:r.minute,postingId:null},o===void 0?Gl:o-.5),n.capturePostingId!==null&&s(n.id,{stage:`captured`,day:r.day,minute:r.minute,postingId:n.capturePostingId})}let c=new Map(e.reserves.holds.map(e=>[e.id,e])),l=(e,t)=>e.merchants.find(e=>e.merchantId===t),u=new Map(e.settlement.batches.map(e=>[e.id,e])),d=new Map(e.payments.items.map(e=>[e.id,e.merchantId]));for(let t of e.settlement.batches)for(let e of t.paymentIds){let n=d.get(e),a=n===void 0?void 0:l(t,n);if(a===void 0)continue;s(e,{stage:`settled`,batch:t,line:a,day:t.day,minute:t.minute,postingId:a.postingId},i(a.postingId)??Gl);let o=a.holdId===null?void 0:c.get(a.holdId);if(o!==void 0&&(s(e,{stage:`reserveHeld`,batch:t,hold:o,day:t.day,minute:t.minute,postingId:o.postingId}),o.releasePostingId!==null&&o.releasedDay!==null)){let t=r(o.releasePostingId);s(e,{stage:`reserveReleased`,hold:o,day:t.day,minute:t.minute,postingId:o.releasePostingId})}ql(t,a,r,t=>s(e,t))}for(let t of e.refunds.items){s(t.paymentId,{stage:`refunded`,refund:t,day:t.day,minute:t.minute,postingId:t.postingId});let e=t.batchId===null?void 0:u.get(t.batchId),n=e===void 0?void 0:l(e,t.merchantId);e!==void 0&&n!==void 0&&s(t.paymentId,{stage:`refundSettled`,refund:t,batch:e,line:n,day:e.day,minute:e.minute,postingId:n.postingId})}for(let t of e.disputes.items){let e=t.paymentId,n=r(t.debitPostingId);s(e,{stage:`chargeback`,chargeback:t,day:n.day,minute:n.minute,postingId:t.debitPostingId}),t.response?.action===`fight`&&s(e,{stage:`fought`,chargeback:t,response:t.response,day:t.response.day,minute:t.response.minute,postingId:null});let{outcome:a,recovery:o}=t,c=i(o?.postingId??null);if(a!==null){let n=a.returnPostingId===null?c===void 0?Gl:c-.5:i(a.returnPostingId);s(e,{stage:`chargebackResolved`,chargeback:t,outcome:a,day:a.day,minute:a.minute,postingId:a.returnPostingId},n??Gl)}o!==null&&s(e,{stage:`recovered`,chargeback:t,recovery:o,day:o.day,minute:o.minute,postingId:o.postingId})}let f=new Map;for(let[e,t]of a)t.sort((e,t)=>e.step.day-t.step.day||e.step.minute-t.step.minute||e.key-t.key||e.n-t.n),f.set(e,t.map(e=>e.step));return f}function ql(e,t,n,r){if(t.payoutPostingId!==null){let i=n(t.payoutPostingId);r({stage:`payoutPaid`,batch:e,line:t,day:i.day,minute:i.minute,postingId:t.payoutPostingId})}else e.paidDay===null?t.payout-t.recovered>0&&r({stage:`payoutDue`,batch:e,line:t,day:e.payoutDay,minute:Gl,postingId:null}):t.payout-t.recovered>0&&r({stage:`payoutWithheld`,batch:e,line:t,day:e.paidDay,minute:Gl,postingId:null})}function Jl(e){let t=new Map;for(let[n,r]of e)for(let e of r){if(e.postingId===null)continue;let r=t.get(e.postingId);r===void 0?t.set(e.postingId,[n]):r[r.length-1]!==n&&r.push(n)}return t}var Yl=BigInt(2**53-1);function Xl(e,t){let n=[],r=0n;for(let i of e.postings){let e=0n,a=!1;for(let n of i.lines)n.account===t&&(e+=BigInt(n.amount),a=!0);if(a){if(r+=e,r>Yl||r<-Yl||e>Yl||e<-Yl)throw RangeError(`balance of ${t} is beyond the safe range`);n.push({posting:i,amount:Number(e),balanceAfter:Number(r)})}}return n}function Zl(e){let t=te(e.ledger),n=new Map;for(let t of e.ledger.postings){let e=new Set;for(let n of t.lines)e.add(n.account);for(let t of e)n.set(t,(n.get(t)??0)+1)}let r=(e,r,i)=>({account:e,merchantId:r,kind:i,balance:t.get(e)??0,postings:n.get(e)??0});return[...O.map(e=>r(e,null,null)),...e.merchants.flatMap(e=>k.map(t=>r(j(e.id,t),e.id,t)))]}function Ql(e,t){let n=new Map(e.ledger.postings.map(e=>[e.id,e])),r=e=>e===null?null:n.get(e)??null,i=[],a=(e,t)=>{let n=t??(e.posting===null?[]:[e.posting]),r={...e,postings:n};i.push({cause:r,seq:n.length===0?Gl:Math.max(...n.map(e=>e.seq))})},o=e=>({day:e.day,minute:e.minute}),s=e=>e.map(r).filter(e=>e!==null);for(let t of e.disputes.items){let e=r(t.debitPostingId);a({kind:`chargebackArrived`,key:`${t.id}:arrived`,...o(e),posting:e,paymentId:t.paymentId,chargeback:t});let n=r(t.outcome?.returnPostingId??null);if(n!==null&&a({kind:`chargebackWon`,key:`${t.id}:won`,...o(n),posting:n,paymentId:t.paymentId,chargeback:t}),t.recovery!==null){let e=t.recovery;a({kind:`chargebackRecovered`,key:`${t.id}:recovered`,day:e.day,minute:e.minute,posting:r(e.postingId),paymentId:t.paymentId,chargeback:t,recovery:e})}}for(let t of e.reserves.holds){let e=r(t.postingId);a({kind:`reserveHeld`,key:`${t.id}:held`,...o(e),posting:e,paymentId:null,hold:t});let n=r(t.releasePostingId);n!==null&&a({kind:`reserveReleased`,key:`${t.id}:released`,...o(n),posting:n,paymentId:null,hold:t})}for(let t of e.refunds.items){let e=r(t.postingId);a({kind:`refundMade`,key:`${t.id}:made`,...o(e),posting:e,paymentId:t.paymentId,refund:t})}for(let t of e.bank.assessments){let e=r(t.postingId);e!==null&&a({kind:`collateralToppedUp`,key:`${t.batchId}:collateral`,...o(e),posting:e,paymentId:null,assessment:t})}for(let t of e.bank.reviews){let e=r(t.finePostingId);e!==null&&a({kind:`fined`,key:`period-${t.period}:fine`,...o(e),posting:e,paymentId:null,review:t})}for(let t of e.bank.founderLoans){let e=r(t.postingId);a({kind:`founderLoan`,key:`${t.postingId}:loan`,...o(e),posting:e,paymentId:null,loan:t})}for(let t of e.payroll.paydays){let e=r(t.postingId);e!==null&&a({kind:`payroll`,key:`day-${t.day}:payroll`,...o(e),posting:e,paymentId:null,payday:t})}for(let n of e.settlement.missed)a({kind:`payoutsDelayed`,key:`day-${n.day}:delayed`,day:n.day,minute:t.cutoffMinute,posting:null,paymentId:null,missed:n});for(let t of e.incidents.items)for(let[e,n]of t.costs.entries()){let r=s(n.postingIds);a({kind:`staffMistake`,key:`${t.id}:${e+1}`,day:n.day,minute:n.minute,posting:r[0]??null,paymentId:n.paymentId,incident:t,cost:n},r)}let c=new Map;for(let t of e.payments.items){let e=t.decision;if(e===null||e.action!==`approve`||e.by===`player`||t.capturePostingId===null)continue;let n=`${e.by}:day-${e.day}`,r=c.get(n)??{staffId:e.by,day:e.day,payments:[]};r.payments.push(t),c.set(n,r)}for(let[e,t]of c){let n=s(t.payments.map(e=>e.capturePostingId)),r=n[n.length-1],i=t.payments.reduce((e,t)=>e+t.signals.amount,0);a({kind:`staffApproved`,key:`${e}:approved`,day:t.day,minute:r.minute,posting:null,paymentId:null,staffId:t.staffId,paymentIds:t.payments.map(e=>e.id),total:i},n)}for(let t of e.settlement.batches)t.by!==`player`&&(t.paymentIds.length===0&&t.merchants.every(e=>e.postingId===null)||a({kind:`staffSettlement`,key:`${t.id}:run`,day:t.day,minute:t.minute,posting:null,paymentId:null,batch:t},s(t.merchants.map(e=>e.postingId))));return i.sort((e,t)=>t.cause.day-e.cause.day||t.cause.minute-e.cause.minute||t.seq-e.seq),i.map(e=>e.cause)}function $l(e,t){return e<800||t<500?`compact`:`full`}function eu(e,t){let n=[];Fn(e).some(t=>t.deadlineDay<=e.clock.day)&&n.push(`Next deadline`),Rt(e)<zt(e,t).required&&n.push(`Collateral`);let r=Lt(e,t);return r.applies&&r.band!==`standard`&&n.push(`Chargeback ratio`),n}function tu(e){return e.length===0?``:e.length===1?e[0]:`${e.length} figures`}function nu(e,t,n){return Math.max(0,Math.round(e-(t+n)))}function ru(e){let t=e.createElement(`div`);return t.className=`bottom-strip`,t}function iu(e,t){return e.findIndex(e=>e.bottom>t)}function au(e,t,n){return e-t-n}function ou(e,t){return e.top<t.top?e.top-t.top:e.bottom>t.bottom?Math.min(e.bottom-t.bottom,e.top-t.top):0}function su(e,t){let n=e.document,r=e=>e.getClientRects().length>0,i=t=>{for(let r=t;r!==null&&r!==n.body;r=r.parentElement)if(/(auto|scroll)/.test(e.getComputedStyle(r).overflowY)&&r.scrollHeight>r.clientHeight)return r;return n.scrollingElement??n.documentElement},a=r=>{let i=r===n.scrollingElement||r===n.documentElement?{top:0,bottom:e.innerHeight}:r.getBoundingClientRect();return{top:Math.max(i.top,t.topCover?.()??0,0),bottom:Math.min(i.bottom,e.innerHeight)}},o=(t,n,i)=>{let a=t;for(;;){if(a!==n&&a.getBoundingClientRect().top>=i)return a;let t=[...a.children].filter(t=>t instanceof HTMLElement&&r(t)&&!/^(sticky|fixed)$/.test(e.getComputedStyle(t).position)),o=iu(t.map(e=>e.getBoundingClientRect()),i);if(o<0)return a;a=t[o]}},s=()=>`${e.innerWidth}×${e.innerHeight}×${e.visualViewport?.height??``}`,c=null,l=()=>{let e=t.openPanel?.()??null;if(e===null||!r(e)){c=null;return}let n=i(e),l=a(n),u=o(e,n,l.top);c={panel:e,anchor:u,offset:u.getBoundingClientRect().top-l.top,size:s()}},u=(t,r)=>{Math.abs(r)<.5||(t===n.scrollingElement||t===n.documentElement?e.scrollBy(0,r):t.scrollTop+=r)},d=null,f=()=>{let e=t.openPanel?.()??null;if(c!==null&&e===c.panel&&r(e)&&e.contains(c.anchor)){let t=i(e);u(t,au(c.anchor.getBoundingClientRect().top,a(t).top,c.offset));let o=n.activeElement;o instanceof HTMLElement&&e.contains(o)&&r(o)&&u(t,ou(o.getBoundingClientRect(),a(t))),c={...c,size:s()},d={scroller:t,top:t.scrollTop}}else d=null,l()},p=()=>{if(c!==null&&c.size!==s())return f();let e=t.openPanel?.()??null;d!==null&&e!==null&&e===c?.panel&&i(e)===d.scroller&&Math.abs(d.scroller.scrollTop-d.top)<1||(d=null,l())};return n.addEventListener(`scroll`,p,{capture:!0,passive:!0}),n.addEventListener(`focusin`,p),{restore:f}}function cu(e,t={}){let n=e.document.documentElement,r=[],i=su(e,t),a=$l(e.innerWidth,e.innerHeight);n.dataset.layout=a;let o=-1,s=()=>{let t=e.visualViewport,r=t==null?0:nu(e.innerHeight,t.offsetTop,t.height);r!==o&&(o=r,n.style.setProperty(`--vv-bottom`,`${r}px`))};s();let c=()=>{s();let t=$l(e.innerWidth,e.innerHeight);if(t!==a){a=t,n.dataset.layout=t;for(let e of r)e(t)}i.restore()};return e.addEventListener(`resize`,c),e.visualViewport?.addEventListener(`resize`,c),e.visualViewport?.addEventListener(`scroll`,s),{get current(){return a},onChange(e){r.push(e)}}}var lu=Object.freeze({standard:`below both thresholds`,earlyWarning:`early warning`,excessive:`excessive`}),uu=Object.freeze({standard:`standard`,earlyWarning:`early-warning`,excessive:`excessive`}),du=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`,fu=(e,t)=>e===t?`day ${e}`:`days ${e}–${t}`;function pu(e){return`${e.ratioBps===null?`No payments settled yet`:_l(e.ratioBps)} · ${du(e.chargebacks,`chargeback`)} / ${e.settled.toLocaleString(`en-GB`)} settled · period ${e.period}, ${fu(e.fromDay,e.toDay)}`}function mu(e,t){let n=t.bank;return`Early warning ${_l(n.earlyWarningBps)} · excessive ${_l(n.excessiveBps)} · from ${du(n.minChargebacks,`chargeback`)}: ${e.applies?`now ${lu[e.band]}`:`not applied yet (${e.chargebacks} of ${n.minChargebacks})`}`}function hu(e,t){let n=z(e.clock,t.clock),r=t.clock.cutoffMinute-n,i=Fn(e),a=`No evidence deadlines`;if(i.length>0){let e=i.reduce((e,t)=>t.deadlineDay<e.deadlineDay?t:e);a=`Evidence for ${e.id}: ${gl(e.deadlineDay,t.clock.cutoffMinute)}`}let o=e.merchants.reduce((t,n)=>t+Oe(e.ledger,n.id),0),s=zt(e,t).required,c=Rt(e),l=s>c?` · ${J(s-c)} more taken from cash at the next settlement`:``,u=Lt(e,t);return{time:gl(e.clock.day,n),cutoff:`${hl(t.clock.cutoffMinute)} (in ${Math.floor(r/60)}h ${String(r%60).padStart(2,`0`)}m)`,deadline:a,cash:J(I(e.ledger,`cash`)),reserve:J(o),collateral:`${J(s)} required · ${J(c)} held${l}`,ratio:pu(u),thresholds:mu(u,t)}}function gu(e,t){if(e.kind===`first`)return`the sponsor bank holds collateral from your first settlement`;if(e.kind===`volume`)return`payments settled over ${fu(t.fromDay,t.toDay)} rose from ${J(e.from)} to ${J(e.to)}`;let n=e.source===`review`?`after the last sponsor bank review`:`as this period’s chargeback ratio rose`;return`the chargeback ratio band rose from ${lu[e.from]} to ${lu[e.to]} ${n}`}function _u(e){let t=`${_l(e.bps)} of ${J(e.volume)} settled over ${fu(e.fromDay,e.toDay)} at the ${uu[e.band]} rate, and at least ${J(e.minimum)}`,n=e.reasons.length===0?``:` Why: ${e.reasons.map(t=>gu(t,e)).join(`; `)}.`,r=e.postingId===null?`cash could not cover the ${J(e.topUp)} more it needs`:`${J(e.topUp)} was taken from cash`;return`Collateral required rose to ${J(e.required)} (${t}) against ${J(e.heldBefore)} held, so ${r}.${n}`}function vu(e){let t=e.thresholds,n=e.ratioBps===null?`${du(e.chargebacks,`chargeback`)} and no payments settled`:`${du(e.chargebacks,`chargeback`)} over ${du(e.settled,`payment`)} settled is ${_l(e.ratioBps)}`,r;r=e.applies?e.band===`excessive`?`That is at or above the excessive threshold of ${_l(t.excessiveBps)}.`:e.band===`earlyWarning`?`That is at or above the early-warning threshold of ${_l(t.earlyWarningBps)}, below the excessive ${_l(t.excessiveBps)}.`:`That is below the early-warning threshold of ${_l(t.earlyWarningBps)}.`:`Fewer than ${du(t.minChargebacks,`chargeback`)} arrived, so the thresholds do not apply.`;let i=`${du(e.excessiveInARow,`excessive period`)} in a row`,a={pass:`Outcome: pass.`,warning:`Outcome: warning. Collateral is sized at the early-warning rate until a period passes.`,fine:e.finePostingId===null?`Outcome: a fine of ${J(e.fine)}, which cash could not cover (${i}; termination at ${t.terminateAfterExcessive}).`:`Outcome: a fine of ${J(e.fine)}, taken from cash (${i}; termination at ${t.terminateAfterExcessive}). Collateral is sized at the excessive rate.`,termination:e.deferredFrom===null?`Outcome: termination, after ${i}.`:`Outcome: termination. The termination after period ${e.deferredFrom} was deferred until after your first hire, and this period did not pass.`,terminationDeferred:`Outcome: termination, after ${i}, deferred until after your first hire. If the first review after it does not pass, the bank terminates; a pass clears it.`}[e.outcome];return`Sponsor bank review of period ${e.period} (${fu(e.fromDay,e.toDay)}): ${n}. ${r} ${a}`}function yu(e,t){if(t===`review`){let t=e.bank.reviews[e.bank.reviews.length-1];return t===void 0?null:{day:t.day,text:vu(t)}}let n;for(let t of e.bank.assessments)t.topUp>0&&(n=t);return n===void 0?null:{day:n.day,text:_u(n)}}function bu(e){let t=yu(e,`review`),n=yu(e,`topUp`);return t===null&&n===null?null:n===null?{kind:`review`,text:t.text}:t===null?{kind:`topUp`,text:n.text}:t.day>=n.day?{kind:`review`,text:t.text}:{kind:`topUp`,text:n.text}}function xu(e){return bu(e)?.text??``}var Su=Object.freeze({review:`Bank review`,topUp:`Collateral top-up`});function Cu(e,t){let n=e.createElement(`aside`);n.className=`bank-notice`,n.hidden=!0;let r=`bank-notice-heading-${t}`;n.setAttribute(`aria-labelledby`,r);let i=e.createElement(`div`);i.setAttribute(`role`,`status`);let a=e.createElement(`h2`);a.id=r,a.textContent=Su[t];let o=e.createElement(`p`);i.append(a,o);let s=e.createElement(`button`);s.type=`button`,s.textContent=`Got it`;let c=e.createElement(`div`);c.className=`actions`,c.append(s),n.append(i,c);let l=null;return s.addEventListener(`click`,()=>{n.hidden=!0}),{element:n,update(e){if(l===null)return;if(e.bank.runEnd!==null){n.hidden=!0;return}let r=yu(e,t);r!==null&&r.text!==l&&(l=r.text,o.textContent=r.text,n.hidden=!1)},reset(e){l=yu(e,t)?.text??``,n.hidden=!0}}}var wu=[{key:`time`,label:`Time`},{key:`cash`,label:`Cash`},{key:`cutoff`,label:`Settlement cutoff`}],Tu=[{key:`deadline`,label:`Next deadline`},{key:`reserve`,label:`Reserves held`},{key:`collateral`,label:`Collateral`},{key:`ratio`,label:`Chargeback ratio`},{key:`thresholds`,label:`Sponsor bank thresholds`}],Eu=`Full status`;function Du(e,t,n){let r=e.createElement(`div`);r.className=n;let i=e.createElement(`dt`);i.textContent=t;let a=e.createElement(`dd`);return r.append(i,a),{group:r,value:a}}function Ou(e,t,n={}){let r=e.createElement(`section`);r.className=`hud`,r.setAttribute(`aria-label`,`Status`);let i=new Map,a=e.createElement(`div`);a.className=`slim-bar`;let o=e.createElement(`button`);o.type=`button`,o.className=`pause`,o.textContent=`Pause`,o.addEventListener(`click`,()=>{y(!1),n.onPause?.()});let s=e.createElement(`dl`);s.className=`slim`;for(let t of wu){let{group:n,value:r}=Du(e,t.label,`figure ${t.key}`);i.set(t.key,r),s.append(n)}let c=Du(e,`Warning`,`warning`);c.value.id=`status-warning`,c.group.hidden=!0,s.append(c.group);let l=e.createElement(`div`);l.className=`full-status`,l.id=`full-status`;let u=e.createElement(`dl`);u.className=`more`;for(let t of Tu){let{group:n,value:r}=Du(e,t.label,`figure ${t.key}`);i.set(t.key,r),u.append(n)}let d=e.createElement(`p`);d.className=`bank-note`,d.setAttribute(`aria-label`,`Sponsor bank`),d.hidden=!0,l.append(u,d);let f=e.createElement(`button`);f.type=`button`,f.className=`status-toggle`,f.setAttribute(`aria-controls`,l.id);let p=e.createElement(`span`);p.className=`visually-hidden`,p.textContent=Eu;let m=e.createElement(`span`);m.className=`chevron`,m.setAttribute(`aria-hidden`,`true`),f.append(p,m),a.append(o,s,f),r.append(a,l);let h=!1,g=``,_=()=>n.layout?.current===`compact`,v=()=>{let e=_()&&!h;l.hidden=e,f.hidden=!_(),f.setAttribute(`aria-expanded`,String(!e)),r.classList.toggle(`expanded`,_()&&h),c.group.hidden=!e||g===``,c.value.textContent!==g&&(c.value.textContent=g),c.group.hidden?f.removeAttribute(`aria-describedby`):f.setAttribute(`aria-describedby`,c.value.id)},y=e=>{h=e,v()};f.addEventListener(`click`,()=>y(!h)),n.layout?.onChange(()=>v());let b=!1,x,S=e=>{e.stopImmediatePropagation(),e.cancelable&&e.preventDefault()};e.addEventListener(`pointerdown`,e=>{b&&(b=!1,clearTimeout(x));let t=e.target instanceof Element?e.target:null;h&&_()&&!r.contains(t)&&t?.closest(`dialog[open]`)==null&&(y(!1),b=!0,clearTimeout(x),S(e))},{capture:!0});for(let t of[`pointerup`,`mousedown`,`mouseup`,`touchend`])e.addEventListener(t,e=>{b&&(S(e),t===`pointerup`&&(clearTimeout(x),x=setTimeout(()=>b=!1,500)))},{capture:!0,passive:!1});return e.addEventListener(`click`,e=>{b&&(b=!1,clearTimeout(x),S(e))},{capture:!0}),v(),{element:r,get expanded(){return _()&&h},update(e){let n=hu(e,t);for(let[e,t]of i)t.textContent!==n[e]&&(t.textContent=n[e]);let r=xu(e);d.textContent!==r&&(d.textContent=r),d.hidden=r===``;let a=tu(eu(e,t));a!==g&&(g=a,v())},collapse(){y(!1)}}}var ku=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function Au(e,t,n){if(e===`player`)return`you`;let r=t.staff.members.find(t=>t.id===e)??t.staff.former?.find(t=>t.id===e);return r===void 0?e:n===void 0?r.name:`${r.name} (${n.staff.roles[r.role].name.toLowerCase()})`}var ju=e=>e.charAt(0).toUpperCase()+e.slice(1);function Mu(e,t,n){return t.length===0?`Choose evidence to fight. With none, a fight would win ${_l(Dn(e.reason,[],n.disputes))} of the time.`:`Win chance ${_l(Dn(e.reason,t,n.disputes))} with the evidence chosen.`}function Nu(e,t,n){let r=gl(e.deadlineDay,n.clock.cutoffMinute),i=e.deadlineDay-t;return`${r} (${i===0?`today`:`in ${ku(i,`business day`)}`}). Unanswered by then, it is lost by default.`}function Pu(e,t,n){let r=tr(e,t.merchantId),i=e.payments.items.find(e=>e.id===t.paymentId),a=i===void 0?``:`, card •••• ${i.signals.cardLast4}`,o=t.approvedBy;return{chargebackId:t.id,title:`${J(t.amount)} at ${r.name}: ${Sn[t.reason]}`,fields:[{label:`Reason`,value:Sn[t.reason]},{label:`Original payment`,value:`${t.paymentId}: ${J(t.amount)} at ${r.name}${a}, approved ${gl(o.day,o.minute)}`},{label:`Approved by`,value:ju(Au(o.by,e))},{label:`Debited`,value:`${J(t.amount+t.fee)} from cash on ${gl(t.arrivedDay,n.clock.openMinute)}: the ${J(t.amount)} disputed and a ${J(t.fee)} fee. A win returns the amount, not the fee. If it is lost, both are recovered from ${r.name}’s unsettled funds first, then its reserve, and only the rest from your cash.`},{label:`Evidence deadline`,value:Nu(t,e.clock.day,n)},{label:`Held by`,value:ju(Au(t.heldBy,e))}],evidence:t.available.map(e=>({kind:e,label:Cn[e],answers:`+${_l(n.disputes.answerBps[t.reason][e])} win chance against ${wn(Sn[t.reason])}`})),noEvidence:t.available.length===0?`${r.name} can supply no evidence for this one, so it can only be accepted.`:``}}function Fu(e,t){let n=e.recovery;return n===null?`${J(e.amount+e.fee)} lost.`:`${J(n.total)} lost: ${J(n.fromUnsettled)} recovered from ${t}’s unsettled funds, ${J(n.fromReserve)} from its reserve, ${J(n.fromCash)} from your cash.`}function Iu(e,t){let n=tr(e,t.merchantId).name,r=`${t.id}, ${J(t.amount)} at ${n} (${Sn[t.reason]})`,i=t.outcome;if(i===null)return r;let a=gl(i.day,i.minute);switch(i.result){case`won`:return`${r}: won on ${a}. ${J(t.amount)} returned; the ${J(t.fee)} fee is not.`;case`lost`:return`${r}: fight lost on ${a}. ${Fu(t,n)}`;case`accepted`:return`${r}: accepted by ${Au(i.heldBy,e)} on ${a}. ${Fu(t,n)}`;case`lostByDefault`:return`${r}: ${i.text}, held by ${Au(i.heldBy,e)}, at ${a}. ${Fu(t,n)}`}}function Lu(e,t){let n=e.disputes.items,r=n.filter(e=>e.status===`fighting`).slice(-5).reverse().map(e=>{let n=e.response;if(n===null||n.resolveDay===null)return e.id;let r=n.evidence.map(e=>wn(Cn[e])).join(`, `);return`${e.id}, ${J(e.amount)} (${Sn[e.reason]}): fought with ${r}; win chance ${_l(n.winBps)}; result on ${gl(n.resolveDay,t.clock.openMinute)}.`}),i=n.filter(e=>e.outcome!==null).slice(-5).reverse().map(t=>Iu(e,t));return{open:Fn(e).map(n=>Pu(e,n,t)),fighting:r,resolved:i}}function Ru(e){return{explanation:$t,items:e.refunds.items.slice(-5).reverse().map(t=>{let n=tr(e,t.merchantId).name,r=t.batchId===null?`it goes back to the cardholder in the next settlement batch`:`it went back to the cardholder in ${t.batchId}`;return`${t.id}: ${J(t.amount)} of ${t.paymentId} refunded by ${n} on ${gl(t.day,t.minute)}; ${r}. No chargeback fee, and not counted in the chargeback ratio.`})}}function zu(e,t){return e===null||e.disputes!==t.disputes||e.refunds!==t.refunds||e.merchants!==t.merchants||e.clock.day!==t.clock.day}function Bu(e,t,n){if(t.length===0){let t=e.createElement(`p`);return t.textContent=n,t}let r=e.createElement(`ul`);for(let n of t){let t=e.createElement(`li`);t.textContent=n,r.append(t)}return r}function Vu(e,t){let n=e.createElement(`section`);n.setAttribute(`aria-label`,t);let r=e.createElement(`h3`);r.textContent=t;let i=e.createElement(`div`);return n.append(r,i),{element:n,body:i}}function Hu(e,t,n){let r=e.createElement(`section`);r.className=`panel disputes`,r.id=`panel-disputes`,r.setAttribute(`aria-label`,`Disputes`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Disputes`;let a=e.createElement(`p`);a.className=`hint`,a.textContent=`A chargeback’s amount and fee leave your cash the moment it arrives. Accept it, or fight it with evidence before its deadline. A lost one is recovered from the merchant’s unsettled funds, then its reserve, and only then your cash.`;let o=Vu(e,`Chargebacks to answer`),s=Vu(e,`Fights waiting for a result`),c=Vu(e,`Outcomes`),l=Vu(e,`Refunds`),u=e.createElement(`p`);u.className=`hint`;let d=e.createElement(`div`);l.body.append(u,d),r.append(i,a,o.element,s.element,c.element,l.element);let f=new Map,p=(e,t,r)=>{let i=f.get(e);i===void 0&&(i=n.command(t,r),f.set(e,i)),n.dispatch(i)},m=new Map,h=(n,r)=>{let i=e.createElement(`article`);i.className=`chargeback`,i.setAttribute(`aria-label`,`Chargeback of ${n.title}`);let a=e.createElement(`h4`);a.textContent=n.title;let o=e.createElement(`dl`);for(let t of n.fields){let n=e.createElement(`dt`);n.textContent=t.label;let r=e.createElement(`dd`);r.textContent=t.value,o.append(n,r)}let s=m.get(n.chargebackId)??new Set;m.set(n.chargebackId,s);let c=()=>n.evidence.map(e=>e.kind).filter(e=>s.has(e)),l=e.createElement(`p`);l.className=`outlook`,l.setAttribute(`aria-live`,`polite`);let u=e.createElement(`div`);u.className=`actions`;let d=e.createElement(`button`);d.type=`button`,d.className=`primary`,d.textContent=`Fight with chosen evidence`;let f=e.createElement(`button`);f.type=`button`,f.textContent=`Accept`;let h=()=>{l.textContent=n.evidence.length===0?n.noEvidence:Mu(r,c(),t),d.disabled=s.size===0},g=[a,o];if(n.evidence.length>0){let t=e.createElement(`fieldset`),r=e.createElement(`legend`);r.textContent=`Evidence the merchant can supply`,t.append(r);for(let r of n.evidence){let n=e.createElement(`label`),i=e.createElement(`input`);i.type=`checkbox`,i.checked=s.has(r.kind),i.addEventListener(`change`,()=>{i.checked?s.add(r.kind):s.delete(r.kind),h()});let a=e.createElement(`span`);a.className=`hint`,a.textContent=` (${r.answers})`,n.append(i,e.createTextNode(` ${r.label}`),a),t.append(n)}g.push(t)}return d.addEventListener(`click`,()=>{let e=c();e.length!==0&&p(`fight:${n.chargebackId}:${e.join(`,`)}`,`fightChargeback`,{chargebackId:n.chargebackId,evidence:e})}),f.addEventListener(`click`,()=>p(`accept:${n.chargebackId}`,`acceptChargeback`,{chargebackId:n.chargebackId})),u.append(...n.evidence.length>0?[d,f]:[f]),g.push(l,u),i.append(...g),h(),i},g=!1,_=null;return{element:r,get open(){return g},setOpen(e){g=e,r.hidden=!e},update(n){if(!zu(_,n))return;_=n;let r=Lu(n,t),i=new Map(n.disputes.items.map(e=>[e.id,e]));for(let e of m.keys())i.get(e)?.status!==`open`&&m.delete(e);r.open.length===0?o.body.replaceChildren(Bu(e,[],`No chargebacks to answer.`)):o.body.replaceChildren(...r.open.map(e=>h(e,i.get(e.chargebackId)))),s.body.replaceChildren(Bu(e,r.fighting,`No fights waiting.`)),c.body.replaceChildren(Bu(e,r.resolved,`No outcomes yet.`));let a=Ru(n);u.textContent=a.explanation,d.replaceChildren(Bu(e,a.items,`No refunds yet.`))}}}var Uu=Object.freeze({cash:`Your cash`,founderCapital:`Founder capital`,networkSettlement:`Owed by the card network`,collateral:`Collateral held by the sponsor bank`,margin:`Your margin`,interchangeAndSchemeFees:`Interchange and scheme fees`,chargebackFees:`Chargeback fees`,chargebackLosses:`Chargeback losses`,fines:`Sponsor bank fines`,salaries:`Salaries`,coaching:`Staff coaching`,founderLoan:`Founder loan`,returnedToCardholders:`Returned to cardholders`});function Wu(e,t){let n=/^merchant:(.+):(unsettled|reserve)$/.exec(t);return n===null?Uu[t]:`${e.merchants.find(e=>e.id===n[1])?.name??n[1]}: ${n[2]===`unsettled`?`unsettled funds`:`reserve`}`}function Gu(e){return e>0?`+${J(e)} debit`:`${J(e)} credit`}function Ku(e,t){return{id:t.id,when:gl(t.day,t.minute),memo:t.memo,lines:t.lines.map(t=>({account:Wu(e,t.account),amount:Gu(t.amount)}))}}var qu=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function Ju(e){return Zl(e).map(t=>({value:t.account,label:`${Wu(e,t.account)}: ${J(t.balance)}, ${qu(t.postings,`posting`)}`}))}function Yu(e,t,n,r=Jl(Kl(e,n.clock))){let i=Xl(e.ledger,t),a=i.at(-1)?.balanceAfter??0,o=i.slice(-30).reverse(),s=i.length===0?`Balance ${J(0)}. No postings yet.`:`Balance ${J(a)}, the sum of its ${qu(i.length,`posting`)}.`+(i.length>o.length?` Showing the latest ${o.length}.`:``);return{heading:Wu(e,t),summary:s,rows:o.map(t=>{let n=r.get(t.posting.id)??[],i=n.length>3;return{posting:Ku(e,t.posting),amount:Gu(t.amount),balanceAfter:J(t.balanceAfter),payments:n,follow:i?[]:n,covers:i?`Covers ${qu(n.length,`payment`)}; follow one from the payment list.`:null}})}}var Xu=Object.freeze({pending:`waiting`,held:`held`,captured:`approved`,declined:`declined`});function Zu(e){return[...e.payments.items].reverse().map(t=>({value:t.id,label:`${t.id} · ${tr(e,t.merchantId).name} · ${J(t.signals.amount)} · ${Xu[t.status]}`}))}function Qu(e,t,n,r){let i=t=>tr(e,t).name,a=gl(t.day,t.minute),o=i(n.merchantId),s=J(n.signals.amount);switch(t.stage){case`arrived`:return{title:`Authorisation request`,when:a,text:`${o} asked to take ${s} on a card ending ${n.signals.cardLast4}.`};case`waiting`:return t.status===`held`?{title:`Held for review`,when:`Now`,text:`Held in the authorisation queue. Decide it before the cutoff, or it is declined as abandoned.`}:{title:`Waiting`,when:`Now`,text:`In the authorisation queue, waiting for a decision.`};case`decided`:{let n=t.decision;return n.action===`approve`?{title:`Approved`,when:a,text:`Approved by ${Au(n.by,e)}, and captured at once into the next settlement batch.`}:n.reason===`abandoned`?{title:`Declined as abandoned`,when:a,text:`It was still held at the cutoff, so it was declined. It earns nothing and moved no money.`}:n.reason===`merchantStopped`?{title:`Declined`,when:a,text:`${o} stopped taking payments before it was decided. It moved no money.`}:{title:`Declined`,when:a,text:`Declined by ${Au(n.by,e)}. It earns nothing and moved no money.`}}case`captured`:return{title:`Captured`,when:a,text:`The card network owes ${s}, held as ${o}’s unsettled funds until settlement.`};case`settled`:{let e=t.line;return{title:`Settled in ${t.batch.id}`,when:a,text:`The batch settled ${o}’s ${qu(e.captures,`capture`)} (${J(e.gross)}): merchant service charge ${J(e.msc)}, interchange and scheme fees ${J(e.interchange)}, your margin ${J(e.margin)}, reserve hold ${J(e.reserveHold)}, net payout ${J(e.payout)}.`}}case`reserveHeld`:{let e=t.hold,n=e.releaseDay===null?`until the merchant leaves and its window closes`:`until ${gl(e.releaseDay,r.clock.openMinute)}`;return{title:`Reserve hold ${e.id}`,when:a,text:`${J(e.amount)} of ${o}’s payout from ${t.batch.id} held in its reserve ${n}.`}}case`reserveReleased`:return{title:`Reserve released`,when:a,text:`What was left of ${t.hold.id} was paid back to ${o} from its reserve.`};case`payoutPaid`:return{title:`Payout`,when:a,text:`${J(t.line.payout-t.line.recovered)} paid to ${o} for ${t.batch.id}${t.line.recovered>0?`, less ${J(t.line.recovered)} of chargeback recoveries`:``}.`};case`payoutDue`:return{title:`Payout due`,when:gl(t.day,r.clock.openMinute),text:`${J(t.line.payout-t.line.recovered)} to ${o} for ${t.batch.id}.`};case`payoutWithheld`:return{title:`Payout withheld`,when:gl(t.day,r.clock.openMinute),text:`${o} has failed, so ${J(t.line.payout-t.line.recovered)} for ${t.batch.id} is not paid.`};case`refunded`:return{title:`Refund ${t.refund.id}`,when:a,text:`${o} refunded ${J(t.refund.amount)}. It goes back to the cardholder through the next settlement, with no chargeback fee and no effect on the chargeback ratio.`};case`refundSettled`:return{title:`Refund netted in ${t.batch.id}`,when:a,text:`The batch took the refund out of what the card network paid for ${o}.`};case`chargeback`:{let e=t.chargeback;return{title:`Chargeback ${e.id}`,when:a,text:`${Sn[e.reason]}. ${J(e.amount)} and the ${J(e.fee)} chargeback fee left your cash at once. Evidence deadline ${gl(e.deadlineDay,r.clock.cutoffMinute)}.`}}case`fought`:{let n=t.response,r=n.evidence.map(e=>wn(Cn[e])).join(`, `);return{title:`Fought`,when:a,text:`Fought by ${Au(n.by,e)} with ${r}. It resolves on Day ${n.resolveDay??t.day}.`}}case`chargebackResolved`:{let n=t.chargeback,r=t.outcome;return r.result===`won`?{title:`Chargeback won`,when:a,text:`${J(n.amount)} came back to your cash; the ${J(n.fee)} fee did not.`}:r.result===`accepted`?{title:`Chargeback accepted`,when:a,text:`Accepted by ${Au(r.heldBy,e)}: the loss stands.`}:r.result===`lost`?{title:`Fight lost`,when:a,text:`The issuer kept the money: the loss stands.`}:{title:`Lost by default`,when:a,text:`${Tn[0].toUpperCase()}${Tn.slice(1)}, held by ${Au(r.heldBy,e)}.`}}case`recovered`:return{title:`Recovery`,when:a,text:Fu(t.chargeback,i(t.chargeback.merchantId))}}}function $u(e,t,n,r=Kl(e,n.clock)){let i=e.payments.items.find(e=>e.id===t),a=r.get(t);if(i===void 0||a===void 0)return null;let o=Jl(r),s=new Map(e.ledger.postings.map(e=>[e.id,e])),c=a.filter(e=>e.postingId!==null).length;return{heading:`${i.id}: ${J(i.signals.amount)} at ${tr(e,i.merchantId).name}`,summary:`Arrived ${gl(i.day,Ul(i,n.clock))}. ${qu(a.length,`step`)}, ${qu(c,`posting`)}.`+(c>0?` A settlement or payout posting covers every payment the merchant had in that batch.`:``),steps:a.map(t=>{let r=t.postingId===null?void 0:s.get(t.postingId),a=r===void 0?0:(o.get(r.id)?.length??1)-1;return{...Qu(e,t,i,n),posting:r===void 0?null:Ku(e,r),shared:a>0?`Shared with ${qu(a,`other payment`)}.`:null}})}}function ed(e){let t=ie(e.ledger),n=t===0n?`Every posting balances: its debits (+) and credits (−) sum to £0.00, and so does the whole ledger.`:`The ledger is out by ${t} pence.`;return`${qu(e.ledger.postings.length,`posting`)}. ${n} Every balance the game shows is summed from these postings.`}function td(e,t){return e===null||e.ledger!==t.ledger||e.payments!==t.payments||e.settlement!==t.settlement||e.reserves!==t.reserves||e.refunds!==t.refunds||e.disputes!==t.disputes||e.merchants!==t.merchants}function nd(e,t){let n=e.createElement(`section`);n.setAttribute(`aria-label`,t);let r=e.createElement(`h3`);r.textContent=t;let i=e.createElement(`div`);return n.append(r,i),{element:n,body:i}}function rd(e,t,n){let r=e.createElement(`p`);return r.textContent=t,n!==void 0&&(r.className=n),r}function id(e,t,n){let r=e.createElement(`p`),i=e.createElement(`label`);i.htmlFor=t,i.textContent=n;let a=e.createElement(`select`);a.id=t,r.append(i,e.createTextNode(` `),a);let o=``;return{wrap:r,select:a,set(t,n){let r=t.map(e=>`${e.value}\u0000${e.label}`).join(``);r!==o&&(o=r,a.replaceChildren(...t.map(t=>{let n=e.createElement(`option`);return n.value=t.value,n.textContent=t.label,n}))),a.value!==n&&(a.value=n)}}}function ad(e,t){let n=e.createElement(`ul`);n.setAttribute(`aria-label`,`Lines of ${t.id}`);for(let r of t.lines){let t=e.createElement(`li`);t.textContent=`${r.account}: ${r.amount}`,n.append(t)}return n}function od(e,t){let n=e.createElement(`section`);n.className=`panel ledger`,n.id=`panel-ledger`,n.setAttribute(`aria-label`,`Ledger`),n.hidden=!0;let r=e.createElement(`h2`);r.textContent=`Ledger`;let i=rd(e,``,`status`),a=nd(e,`Postings by account`),o=nd(e,`Postings by payment`),s=id(e,`ledger-account`,`Account`),c=id(e,`ledger-payment`,`Payment`),l=e.createElement(`div`),u=e.createElement(`div`);a.body.append(s.wrap,l),o.body.append(c.wrap,u),n.append(r,i,a.element,o.element);let d=`cash`,f=null,p=!1,m=null,h=null,g=null,_=null,v=n=>{let r=Kl(n,t.clock),a=Jl(r);i.textContent=ed(n),s.set(Ju(n),d);let o=Yu(n,d,t,a),p=e.createElement(`ol`);p.className=`postings`,p.setAttribute(`aria-label`,`Postings on ${o.heading}`);for(let t of o.rows){let n=e.createElement(`li`),r=e.createElement(`article`);r.setAttribute(`aria-label`,`Posting ${t.posting.id}`);let i=e.createElement(`h4`);i.textContent=`${t.posting.id} · ${t.posting.when}`,r.append(i,rd(e,t.posting.memo),rd(e,`${o.heading}: ${t.amount} · balance after ${t.balanceAfter}`),ad(e,t.posting));for(let n of t.follow){let t=e.createElement(`button`);t.type=`button`,t.textContent=`Follow ${n}`,t.dataset.payment=n,r.append(t)}t.covers!==null&&r.append(rd(e,t.covers)),n.append(r),p.append(n)}l.replaceChildren(rd(e,o.summary),...o.rows.length>0?[p]:[]);let m=Zu(n);if(f!==null&&r.has(f)||(f=[...n.payments.items].reverse().find(e=>e.status===`captured`)?.id??m[0]?.value??null),f===null)c.wrap.hidden=!0,u.replaceChildren(rd(e,`No payment has arrived yet.`));else{c.wrap.hidden=!1,c.set(m,f);let i=$u(n,f,t,r),a=e.createElement(`ol`);a.className=`trail`,a.setAttribute(`aria-label`,`Steps of ${f}`);for(let t of i.steps){let n=e.createElement(`li`),r=e.createElement(`h4`);r.textContent=`${t.title} · ${t.when}`,n.append(r,rd(e,t.text)),t.posting===null?n.append(rd(e,`No posting: no money moved at this step.`)):(n.append(rd(e,`Posting ${t.posting.id}: ${t.posting.memo}`),ad(e,t.posting)),t.shared!==null&&n.append(rd(e,t.shared))),a.append(n)}let o=e.createElement(`h4`);o.textContent=i.heading,u.replaceChildren(o,rd(e,i.summary),a)}h=n,g=d,_=f},y=()=>{m!==null&&p&&v(m)};return s.select.addEventListener(`change`,()=>{let e=s.select.value;M(e)&&(d=e),y()}),c.select.addEventListener(`change`,()=>{f=c.select.value,y()}),l.addEventListener(`click`,e=>{let t=e.target?.closest(`button`)?.dataset.payment;t!==void 0&&(f=t,y(),c.select.focus({preventScroll:!0}),o.element.scrollIntoView?.({block:`start`}))}),{element:n,get open(){return p},setOpen(e){p=e,n.hidden=!e,e&&y()},update(e){m=e,p&&(td(h,e)||g!==d||_!==f)&&v(e)},showPayment(e){return m===null||!m.payments.items.some(t=>t.id===e)?!1:(f=e,y(),!0)}}}var sd=Object.freeze([{id:`authorisation`,name:`Authorisation queue`,job:`Approve, decline or hold payments.`},{id:`disputes`,name:`Disputes`,job:`Accept or fight chargebacks.`},{id:`settlement`,name:`Settlement`,job:`Run the daily settlement batch before the cutoff.`},{id:`applications`,name:`Merchant applications`,job:`Approve or decline merchants who want to take payments.`},{id:`ledger`,name:`Ledger`,job:`Every posting, by account and by payment.`}]);function cd(e){let t=e.settlement.lastRunDay!==e.clock.day&&(sn(e).length>0||Ja(e).some(e=>e.station===`settlement`));return{authorisation:er(e).length,disputes:Fn(e).length,settlement:+!!t,applications:$e(e).length,incidents:ei(e).length}}function ld(e){return e.authorisation+e.disputes+e.settlement+e.applications+e.incidents}function ud(e,t){let n=e.clock.day+1,r=0;for(let i of e.merchants)i.status===`active`&&i.firstPaymentDay<=n&&(r+=t.merchants.types[i.type].paymentsPerDay);return r+1+Fn(e).length+$e(e).length}function dd(e,t){return ud(e,t)>t.onboarding.onePersonItemsPerDay}function fd(e,t){let n=ud(e,t),r=t.onboarding.onePersonItemsPerDay,i=`A day’s work: about ${n.toLocaleString(`en-GB`)} items from ${e.merchants.filter(e=>e.status===`active`).length} merchants`;return dd(e,t)?`${i}, more than the ${r} or so one person can clear: hire help.`:`${i}; one person clears about ${r}.`}function pd(e){return`${e.toLocaleString(`en-GB`)} waiting`}var md=`Stations`;function hd(e,t,n){let r=e.createElement(`button`);r.type=`button`,r.className=`stations-control`,r.setAttribute(`aria-controls`,t);let i=e.createElement(`span`);i.className=`name`,i.textContent=md;let a=e.createElement(`span`);a.className=`count`,r.append(i,e.createTextNode(` `),a),r.addEventListener(`click`,n);let o=-1,s={element:r,setTotal(e){e!==o&&(o=e,a.textContent=pd(e),r.classList.toggle(`busy`,e>0))},setOpen(e){r.setAttribute(`aria-expanded`,String(e))}};return s.setTotal(0),s.setOpen(!1),s}var gd={money:J,percent:_l};function _d(e,t){if(e.kind===`choice`)return String(t);let n=t;return e.unit===`money`?`${Math.floor(n/100)}.${String(n%100).padStart(2,`0`)}`:e.unit===`percent`?n%100==0?String(n/100):`${Math.floor(n/100)}.${String(n%100).padStart(2,`0`)}`:String(n)}function vd(e,t){if(e.kind===`choice`)return e.options.some(e=>e.value===t)?t:null;let n=t.trim().replace(/,/g,``),r;if(e.unit===`money`){let e=/^£?(\d{1,9})(?:\.(\d{1,2}))?$/.exec(n);if(e===null)return null;r=Number(e[1])*100+Number((e[2]??`0`).padEnd(2,`0`))}else if(e.unit===`percent`){let e=/^(\d{1,3})(?:\.(\d{1,2}))?%?$/.exec(n);if(e===null)return null;r=Number(e[1])*100+Number((e[2]??`0`).padEnd(2,`0`))}else{if(!/^\d{1,7}$/.test(n))return null;r=Number(n)}return r>=e.min&&r<=e.max?r:null}var yd={money:`an amount in pounds, like 25.00`,percent:`a percentage, like 50`,count:`a whole number`,score:`a whole number`,days:`a whole number of days`,months:`a whole number of months`};function bd(e,t){let n=br(e,t);if(n===void 0)throw RangeError(`no signal ${t} at ${e}`);return n}function xd(e,t=yr[e][0].id){let n=bd(e,t),r=n.kind===`choice`?n.options[0].value:``;return{signal:n.id,comparison:n.kind===`choice`?`eq`:`ge`,input:r}}function Sd(e,t){return{station:t,rules:e.rules.map(e=>({action:e.action,conditions:e.conditions.map(e=>({signal:e.signal,comparison:e.comparison,input:_d(bd(t,e.signal),e.value)}))})),fallback:e.fallback.action}}var Cd=(e,t,n)=>e.map((e,r)=>r===t?n:e);function wd(e,t){return e.rules.length<t.work.maxRules}function Td(e,t){return e.conditions.length<t.work.maxConditions}function Ed(e,t){return wd(e,t)?{...e,rules:[...e.rules,{conditions:[xd(e.station)],action:ur[e.station][0]}]}:e}function Dd(e,t){return{...e,rules:e.rules.filter((e,n)=>n!==t)}}function Od(e,t,n){let r=t+n;if(t<0||t>=e.rules.length||r<0||r>=e.rules.length)return e;let i=[...e.rules];return[i[t],i[r]]=[i[r],i[t]],{...e,rules:i}}function kd(e,t,n){let r=e.rules[t];return r===void 0||!Td(r,n)?e:{...e,rules:Cd(e.rules,t,{...r,conditions:[...r.conditions,xd(e.station)]})}}function Ad(e,t,n){let r=e.rules[t];return r===void 0||r.conditions.length<=1?e:{...e,rules:Cd(e.rules,t,{...r,conditions:r.conditions.filter((e,t)=>t!==n)})}}function jd(e,t,n,r){let i=e.rules[t],a=i?.conditions[n];if(i===void 0||a===void 0)return e;let o=r.signal!==void 0&&r.signal!==a.signal?xd(e.station,r.signal):{...a,...r};return{...e,rules:Cd(e.rules,t,{...i,conditions:Cd(i.conditions,n,o)})}}function Md(e,t,n){let r=e.rules[t];return r===void 0?e:{...e,rules:Cd(e.rules,t,{...r,action:n})}}function Nd(e,t){return{...e,fallback:t}}function Pd(e,t){let n=[];for(let[t,r]of e.rules.entries()){let i=[];for(let[n,a]of r.conditions.entries()){let r=bd(e.station,a.signal),o=vd(r,a.input);if(o===null){let e=r.kind===`choice`?`one of its options`:yd[r.unit];return`Rule ${t+1}, condition ${n+1}: enter ${e} for ${r.label}.`}i.push({signal:a.signal,comparison:a.comparison,value:o})}n.push({conditions:i,action:r.action})}let r=kr({rules:n,fallback:{action:e.fallback}},e.station,t);return typeof r==`string`?`${r.charAt(0).toUpperCase()}${r.slice(1)}.`:r}function Fd(e,t){let n=e.rules[t],r=[];for(let i of n.conditions){let n=bd(e.station,i.signal),a=vd(n,i.input);if(a===null)return`Rule ${t+1} needs a value for ${n.label}.`;r.push({signal:i.signal,comparison:i.comparison,value:a})}return Rr({conditions:r,action:n.action},e.station,gd)}function Id(e){return zr(e.fallback,e.station,e.rules.length>0)}var Ld=e=>sd.find(t=>t.id===e)?.name??e;function Rd(e,t){let n=[];for(let r of e.staff.members){let i=Pa(r,t);i!==null&&gt(e,i)&&n.push({id:r.id,label:`${r.name}, ${t.staff.roles[r.role].name.toLowerCase()} at the ${Ld(i)}`,station:i})}return n}function zd(e,t,n){let r=Pa(t,n);return r===null||!gt(e,r)?[]:Vr(Fa(e,t.id),r,gd)}var Bd=e=>xr(e).map(e=>({value:e,label:Nr(e)}));function Vd(e,t,n){let r=e.createElement(`label`);return r.append(e.createTextNode(t),n),r}function Hd(e,t,n){let r=e.createElement(`select`);for(let n of t){let t=e.createElement(`option`);t.value=n.value,t.textContent=n.label,r.append(t)}return r.value=n,r}function Ud(e,t,n,r,i=!1){let a=e.createElement(`button`);return a.type=`button`,a.textContent=t,a.setAttribute(`aria-label`,n),a.disabled=i,a.addEventListener(`click`,r),a}function Wd(e,t,n){let r=e.createElement(`section`);r.className=`panel rules-builder`,r.id=`panel-rules`,r.setAttribute(`aria-label`,`Staff rules`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Staff rules`;let a=e.createElement(`p`);a.className=`status`;let o=e.createElement(`div`),s=e.createElement(`h3`);s.textContent=`Rules in force`;let c=e.createElement(`ol`);c.className=`sentences`;let l=e.createElement(`h3`);l.textContent=`Edit the rules`;let u=e.createElement(`div`),d=e.createElement(`p`);d.className=`problem`,d.setAttribute(`role`,`alert`);let f=e.createElement(`p`);f.setAttribute(`role`,`status`);let p=e.createElement(`button`);p.type=`button`,p.className=`primary`,p.textContent=`Save rules`;let m=e.createElement(`div`);m.className=`actions`,m.append(p);let h=e.createElement(`div`);h.append(s,c,l,u,d,m,f),r.append(i,a,o,h);let g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=()=>y,w=(e,t=!0)=>{y=e,b=null,f.textContent=``,d.textContent=``,t&&T()},T=()=>{if(y===null){u.replaceChildren();return}let n=y,r=[];for(let[i,a]of n.rules.entries()){let o=i+1,s=e.createElement(`fieldset`);s.className=`rule`;let c=e.createElement(`legend`);c.textContent=`Rule ${o}`;let l=e.createElement(`p`);l.className=`sentence`,l.textContent=Fd(n,i),s.append(c,l);for(let[t,r]of a.conditions.entries()){let c=bd(n.station,r.signal),u=e.createElement(`div`);u.className=`condition`,u.setAttribute(`role`,`group`),u.setAttribute(`aria-label`,`Rule ${o}, condition ${t+1}`);let d=Hd(e,yr[n.station].map(e=>({value:e.id,label:e.label})),r.signal);d.addEventListener(`change`,()=>w(jd(C(),i,t,{signal:d.value})));let f=Hd(e,Bd(c),r.comparison);f.addEventListener(`change`,()=>w(jd(C(),i,t,{comparison:f.value})));let p;if(c.kind===`choice`){let n=Hd(e,c.options,r.input);n.addEventListener(`change`,()=>w(jd(C(),i,t,{input:n.value}))),p=n}else{let n=e.createElement(`input`);n.type=`text`,n.inputMode=`decimal`,n.autocomplete=`off`,n.value=r.input,n.placeholder=c.unit===`money`?`0.00`:`0`,n.addEventListener(`input`,()=>{w(jd(C(),i,t,{input:n.value}),!1),l.textContent=Fd(C(),i)}),p=n}u.append(Vd(e,t===0?`If`:`And`,d),Vd(e,`Comparison`,f),Vd(e,c.kind===`number`&&c.unit===`money`?`Value (£)`:c.kind===`number`&&c.unit===`percent`?`Value (%)`:`Value`,p)),a.conditions.length>1&&u.append(Ud(e,`Remove condition`,`Remove condition ${t+1} of rule ${o}`,()=>w(Ad(C(),i,t)))),s.append(u)}let u=Hd(e,ur[n.station].map(e=>({value:e,label:Ir(n.station,e)})),a.action);u.addEventListener(`change`,()=>w(Md(C(),i,u.value)));let d=e.createElement(`div`);d.className=`actions`,d.append(Ud(e,`Add condition (and)`,`Add a condition to rule ${o}`,()=>w(kd(C(),i,t)),!Td(a,t)),Ud(e,`Move up`,`Move rule ${o} up`,()=>w(Od(C(),i,-1)),i===0),Ud(e,`Move down`,`Move rule ${o} down`,()=>w(Od(C(),i,1)),i===n.rules.length-1),Ud(e,`Delete rule`,`Delete rule ${o}`,()=>w(Dd(C(),i)))),s.append(Vd(e,`Then`,u),d),r.push(s)}let i=e.createElement(`div`);if(i.className=`actions`,i.append(Ud(e,`Add rule`,`Add a rule`,()=>w(Ed(C(),t)),!wd(n,t))),r.push(i),!wd(n,t)){let n=e.createElement(`p`);n.textContent=`${t.work.maxRules} rules is the most; the fallback covers the rest.`,r.push(n)}let a=Hd(e,[...ur[n.station],`judgement`].map(e=>({value:e,label:e===`judgement`?`use your judgement`:Ir(n.station,e)})),n.fallback);a.addEventListener(`change`,()=>w(Nd(C(),a.value)));let o=e.createElement(`p`);o.className=`sentence`,o.textContent=Id(n),r.push(Vd(e,`Anything no rule matches`,a),o),u.replaceChildren(...r)},E=n=>{let r=n.staff.members.find(e=>e.id===v);x=r===void 0?null:Fa(n,r.id),c.replaceChildren(...(r===void 0?[]:zd(n,r,t)).map(t=>{let n=e.createElement(`li`);return n.textContent=t,n}))},D=(e,n)=>{v=n;let r=e.staff.members.find(e=>e.id===n),i=r===void 0?null:Pa(r,t);y=r===void 0||i===null?null:Sd(Fa(e,r.id),i),b=null,d.textContent=``,f.textContent=``,E(e),T()},O=n=>{S=n.staff.members;let r=Rd(n,t);if(h.hidden=r.length===0,r.length===0){a.textContent=`Nobody on staff works a queue yet. Hire someone, then set their rules here.`,o.replaceChildren(),D(n,null);return}a.textContent=`Rules are tried in order and the first that matches decides; anything no rule matches gets the fallback. Up to ${t.work.maxRules} rules each. Time stops while you edit.`,v!==null&&r.some(e=>e.id===v)||(v=r[0].id);let i=Hd(e,r.map(e=>({value:e.id,label:e.label})),v);i.addEventListener(`change`,()=>D(_,i.value)),o.replaceChildren(Vd(e,`Staff member`,i)),D(n,v)};return p.addEventListener(`click`,()=>{if(y===null||v===null)return;let e=Pd(y,t);typeof e==`string`?d.textContent=e:(d.textContent=``,b===null&&(b=n.command(`setRules`,{staffId:v,rules:e})),n.dispatch(b))}),{element:r,get open(){return g},setOpen(e){let t=e!==g;g=e,r.hidden=!e,e&&t&&_!==null&&O(_),t&&n.onOpenChange?.(e)},selectStaff(e){v=e,g&&_!==null&&O(_)},update(e){_=e,g&&(S===e.staff.members?v!==null&&Fa(e,v)!==x&&(E(e),f.textContent=`Saved. These rules apply from the next item.`):O(e))}}}var Gd=e=>sd.find(t=>t.id===e)?.name??e,Kd=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`,qd=e=>e.endsWith(`.”`)?e:`${e}.`,Jd={approve:`approved it`,decline:`declined it`,accept:`accepted it`,fight:`fought it`,run:`ran it`,skip:`left it unrun`,escalate:`escalated it`};function Yd(e){return e.source?.kind===`rule`&&e.rule!==null?`rule ${e.source.index+1}: “${Rr(e.rule,e.station,gd)}”`:e.fallback===null?null:`the fallback: “${zr(e.fallback.action,e.station,!0)}”`}function Xd(e,t){let n=Yd(e);if(t===void 0)return`A slip: nobody worked it before its deadline, so it was lost by default.`;let r=Jd[t.done]??t.done;switch(e.mistake){case`yourRule`:return`Your rule: ${n??`the rule`} did what it said, and that cost money.`;case`slip`:return`A slip: ${n??`the rule`} said to ${Ir(e.station,t.intended)}; they ${r} instead, at a ${_l(t.errorBps)} slip rate${t.queue>t.capacity?` with ${Kd(t.queue,`item`)} in a queue they can work ${t.capacity} of a day`:``}.`;case`judgement`:return`Judgement: left to their judgement by ${n??`the fallback`}, they ${r}, a wrong call (${_l(t.errorBps)} of their calls are wrong at their skill).`}}function Zd(e,t,n){let r=t=>tr(e,t).name,i=t.paymentId===null?void 0:e.payments.items.find(e=>e.id===t.paymentId),a=i===void 0?``:` at ${r(i.merchantId)}`,o=t.fromCash===null?``:t.fromCash===t.amount?` All of it is out of your cash so far.`:` ${J(t.fromCash)} of it is out of your cash; the merchant’s funds covered the rest.`;switch(t.cause){case`chargedBack`:return`${t.paymentId}${a} was charged back (${t.chargebackId}): ${J(t.amount)}, the amount and the chargeback fee, left your cash on ${gl(t.day,t.minute)}.${o}`;case`falseDecline`:{let r=n.merchants.falseDeclinePenalty,o=i===void 0?t.amount:nr(i,tr(e,i.merchantId),n).approveEarns;return`${t.paymentId}${a} was genuine: declining it forwent ${J(o)} of margin, and the merchant lost ${Kd(r,`satisfaction point`)}. No money moved.`}case`chargebackAccepted`:return`${t.chargebackId} on ${t.paymentId}${a} was accepted though the merchant’s evidence would likely have won it: ${J(t.amount)} lost.${o}`;case`deadlineMissed`:return`${t.chargebackId} on ${t.paymentId}${a} was lost by default: deadline missed. ${J(t.amount)} lost.${o}`;case`soundDeclined`:{let n=e.work.decisions.find(e=>e.id===t.decisionId),r=n===void 0?void 0:et(e,n.itemId);return`${r===void 0?`The application`:`${r.id} from ${r.name}`} was sound: declining it forwent ${J(t.amount)} of margin, a month of its expected volume. No money moved.`}case`payoutsDelayed`:return`Day ${t.settlementDay}’s batch was left unrun, so ${J(t.amount)} of payouts are paid a business day late and each merchant lost ${Kd(n.merchants.latePayoutPenalty,`satisfaction point`)}. No money has moved yet.`}}function Qd(e){let t=ti(e),n=[];return t.lost>0&&n.push(`${J(t.lost)} lost (${J(t.fromCash)} from your cash)`),t.forgone>0&&n.push(`${J(t.forgone)} of margin forgone`),t.delayed>0&&n.push(`${J(t.delayed)} of payouts delayed`),`Cost so far: ${n.join(`; `)||`nothing yet`}.`}var $d={editRule:`You chose to edit their rules.`,coach:`You had them coached.`,move:`You moved them to another station.`,takeBack:`You took their queue back.`,hire:`You chose to hire more help.`,letGo:`You let them go.`};function ef(e,t,n){let r=Au(t.staffId,e,n),i=t.costs[0],a=i.decisionId===null?void 0:e.work.decisions.find(e=>e.id===i.decisionId),o=t.costs.length,s=`${t.id}: ${ga[t.mistake]} at ${Gd(t.station)}, ${r}${o>1?` (${Kd(o,`cost`)})`:``}`,c=a===void 0?`${r} held it.`:qd(`Decided by ${r} at ${gl(a.day,a.minute)}${Yd(t)===null?`, using their judgement`:` under ${Yd(t)}`}`),l=new Map(e.ledger.postings.map(e=>[e.id,e])),u=t.costs.map(t=>({text:Zd(e,t,n),paymentId:t.paymentId,postings:t.postingIds.flatMap(t=>{let n=l.get(t);return n===void 0?[]:[{id:n.id,text:`Posting ${n.id}, ${gl(n.day,n.minute)}: ${n.memo}`,lines:n.lines.map(t=>`${Wu(e,t.account)}: ${Gu(t.amount)}`)}]})})),d=e.staff.members.find(e=>e.id===t.staffId),f=t.status===`open`,p=[];if(f&&d!==void 0){p.push({response:`editRule`,label:`Edit ${d.name}’s rules`,disabled:null}),p.push({response:`coach`,label:`Coach ${d.name} (${J(n.incidents.coachCostPence)}, skill +1 in ${Kd(n.incidents.coachDays,`business day`)})`,disabled:oi(e,d,n)});for(let t of si(e,d,n))p.push({response:`move`,station:t,label:`Move ${d.name} to ${Gd(t)}`,disabled:null});p.push({response:`takeBack`,label:`Take ${Gd(n.staff.roles[d.role].station)} back from ${d.name}`,disabled:ni(e,d.id)?`You already took it back.`:null}),p.push({response:`hire`,label:`Hire more help`,disabled:null}),p.push({response:`letGo`,label:`Let ${d.name} go`,disabled:null})}let m=t.response===null?null:`Closed on ${gl(t.response.day,t.response.minute)}. ${$d[t.response.kind]}`;return{id:t.id,open:f,title:s,decision:c,mistake:Xd(t,a),costs:u,total:Qd(t),responses:p,closed:m,staffId:t.staffId}}function tf(e,t){let n=ei(e),r=e.incidents.items.filter(e=>e.status!==`open`).reverse(),i=[...n,...r].map(n=>ef(e,n,t));return{summary:n.length===0?e.incidents.items.length===0?`No incidents. When a staff decision costs money, it is traced here with the rule or slip behind it.`:`No open incidents.`:`${Kd(n.length,`open incident`)}. Each traces a cost to the decision, the staff member, the rule or slip behind it and the postings. Respond to close it.`,incidents:i,benched:e.incidents.benched.map(n=>{let r=e.staff.members.find(e=>e.id===n);return{staffId:n,text:r===void 0?n:`You took back ${Gd(t.staff.roles[r.role].station)} from ${r.name}.`}})}}function nf(e,t){let n=ei(e);if(n.length===0)return null;let r=n[0],i=n.length-1,a=Zd(e,r.costs[r.costs.length-1],t);return`${Au(r.staffId,e,t)}: ${ga[r.mistake]}. ${a}${i>0?` (${Kd(i,`more open incident`)}.)`:``}`}function rf(e,t,n){let r=e.createElement(`section`);r.className=`panel incidents`,r.id=`panel-incidents`,r.setAttribute(`aria-label`,`Incidents`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Incidents`;let a=e.createElement(`p`);a.className=`status`;let o=e.createElement(`div`);r.append(i,a,o);let s=!1,c=null,l=null,u=r=>{l=r;let i=tf(r,t);a.textContent=i.summary;let s=[];for(let t of i.benched){let r=e.createElement(`p`);r.textContent=`${t.text} `;let i=e.createElement(`button`);i.type=`button`,i.textContent=`Give it back`;let a=n.command(`giveQueueBack`,{staffId:t.staffId});i.addEventListener(`click`,()=>n.dispatch(a)),r.append(i),s.push(r)}let c=e.createElement(`ol`);c.className=`incident-list`;for(let t of i.incidents){let r=e.createElement(`li`),i=e.createElement(`article`);i.setAttribute(`aria-label`,t.title);let a=e.createElement(`h3`);a.textContent=`${t.open?`Open`:`Closed`} · ${t.title}`;let o=e.createElement(`p`);o.textContent=t.decision;let s=e.createElement(`p`);s.textContent=t.mistake,i.append(a,o,s);let l=e.createElement(`ul`);l.setAttribute(`aria-label`,`Costs`);for(let r of t.costs){let t=e.createElement(`li`),i=e.createElement(`p`);i.textContent=r.text,t.append(i);for(let n of r.postings){let r=e.createElement(`p`);r.className=`posting`,r.textContent=`${n.text}. ${n.lines.join(`; `)}.`,t.append(r)}if(r.paymentId!==null&&n.onFollow!==void 0){let i=e.createElement(`button`);i.type=`button`,i.textContent=`Follow ${r.paymentId} in the ledger`;let a=r.paymentId;i.addEventListener(`click`,()=>n.onFollow?.(a)),t.append(i)}l.append(t)}let u=e.createElement(`p`);if(u.textContent=t.total,i.append(l,u),t.closed!==null){let n=e.createElement(`p`);n.textContent=t.closed,i.append(n)}if(t.responses.length>0){let r=e.createElement(`div`);r.className=`actions`,r.setAttribute(`role`,`group`),r.setAttribute(`aria-label`,`Respond to ${t.id}`);for(let i of t.responses){let a=e.createElement(`button`);a.type=`button`,a.textContent=i.label,i.disabled!==null&&(a.disabled=!0,a.title=i.disabled);let o=i.station===void 0?{incidentId:t.id,response:i.response}:{incidentId:t.id,response:i.response,station:i.station},s=n.command(`respondToIncident`,o);a.addEventListener(`click`,()=>{n.dispatch(s),i.response===`editRule`&&n.openRules?.(t.staffId),i.response===`hire`&&n.openHiring?.()}),r.append(a)}i.append(r)}r.append(i),c.append(r)}i.incidents.length>0&&s.push(c),o.replaceChildren(...s)},d=e=>l===null||l.incidents!==e.incidents||l.staff!==e.staff||l.ledger!==e.ledger||l.work.decisions!==e.work.decisions;return{element:r,get open(){return s},setOpen(e){s=e,r.hidden=!e,e&&c!==null&&u(c)},update(e){c=e,s&&d(e)&&u(e)}}}var af=`A staff decision cost money`;function of(e,t,n){let r=e.createElement(`aside`);r.className=`incident-notice`,r.hidden=!0,r.setAttribute(`aria-labelledby`,`incident-notice-heading`);let i=e.createElement(`div`);i.setAttribute(`role`,`status`);let a=e.createElement(`h2`);a.id=`incident-notice-heading`,a.textContent=af;let o=e.createElement(`p`);i.append(a,o);let s=e.createElement(`button`);s.type=`button`,s.textContent=`Open incidents`;let c=e.createElement(`button`);c.type=`button`,c.textContent=`Later`;let l=e.createElement(`div`);l.className=`actions`,l.append(s,c),r.append(i,l);let u=0,d=0,f=()=>{u=d,r.hidden=!0};return s.addEventListener(`click`,()=>{f(),n.openIncidents()}),c.addEventListener(`click`,f),{element:r,update(e){d=e.incidents.nextId-1;let n=e.bank.runEnd===null?nf(e,t):null;n===null||d<=u?r.hidden=!0:(o.textContent!==n&&(o.textContent=n),r.hidden=!1)}}}var sf=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function cf(e,t){return Au(e.settlement.batches.find(e=>e.id===t)?.by??`player`,e)}function lf(e,t){let n=e.payments.items.find(e=>e.id===t)?.decision??e.disputes.items.find(e=>e.paymentId===t)?.approvedBy;return n==null?`${t} was approved`:`${t} was approved by ${Au(n.by,e)} on ${gl(n.day,n.minute)}`}function uf(e,t,n){let r=t=>tr(e,t).name;switch(t.kind){case`chargebackArrived`:{let i=t.chargeback;return{title:`Chargeback ${i.id}: ${J(i.amount+i.fee)} from your cash`,text:`The cardholder’s bank charged back ${i.paymentId} at ${r(i.merchantId)}: ${Sn[i.reason]}. ${lf(e,i.paymentId)}. ${J(i.amount)} and the ${J(i.fee)} chargeback fee left your cash at once. Respond by ${gl(i.deadlineDay,n.clock.cutoffMinute)}.`}}case`chargebackWon`:{let n=t.chargeback,r=n.response===null?`you`:Au(n.response.by,e);return{title:`Chargeback ${n.id} won: ${J(n.amount)} back`,text:`The fight ${r} started on ${n.paymentId} won: ${J(n.amount)} came back to your cash. The ${J(n.fee)} fee did not. ${lf(e,n.paymentId)}.`}}case`chargebackRecovered`:{let n=t.chargeback,i=n.outcome,a=i===null?`It was lost`:i.result===`accepted`?`It was accepted by ${Au(i.heldBy,e)}`:i.result===`lost`?`The fight ${Au(i.heldBy,e)} started was lost`:`It was ${i.text}, held by ${Au(i.heldBy,e)}`;return{title:`Chargeback ${n.id} recovered: ${J(t.recovery.fromCash)} from your cash`,text:`${a}. ${Fu(n,r(n.merchantId))} ${lf(e,n.paymentId)}.`}}case`reserveHeld`:{let i=t.hold,a=i.releaseDay===null?`until the merchant leaves and its window closes`:`until ${gl(i.releaseDay,n.clock.openMinute)}`;return{title:`Reserve hold: ${J(i.amount)} from ${r(i.merchantId)}`,text:`Settlement ${i.batchId}, which ${cf(e,i.batchId)} ran, held ${J(i.amount)} of ${r(i.merchantId)}’s payout in its ${i.kind} reserve, ${a}. The reserve is the merchant’s money, held by you to cover its chargebacks.`}}case`reserveReleased`:{let n=t.hold;return{title:`Reserve released: ${J(-(t.posting===null?0:t.posting.lines.find(e=>e.account===`cash`)?.amount??0))} to ${r(n.merchantId)}`,text:`Hold ${n.id}, taken from ${r(n.merchantId)}’s payout in ${n.batchId} on Day ${n.takenDay} (a settlement ${cf(e,n.batchId)} ran), reached the end of its hold, so what was left of it was paid back from its reserve out of your cash.`}}case`refundMade`:{let n=t.refund;return{title:`Refund: ${J(n.amount)} by ${r(n.merchantId)}`,text:`${r(n.merchantId)} refunded ${n.paymentId}. ${lf(e,n.paymentId)}. It goes back to the cardholder through the next settlement, out of the merchant’s funds, with no chargeback fee and no effect on the chargeback ratio.`}}case`collateralToppedUp`:return{title:`Collateral top-up: ${J(t.assessment.topUp)} from your cash`,text:`At settlement ${t.assessment.batchId}, which ${cf(e,t.assessment.batchId)} ran: ${_u(t.assessment)}`};case`fined`:return{title:`Sponsor bank fine: ${J(t.review.fine)}`,text:`Review of monitoring period ${t.review.period}: ${vu(t.review)}`};case`payoutsDelayed`:{let e=t.missed,i=e.merchants.map(e=>`${r(e.merchantId)} ${J(e.payout)}`).join(`, `);return{title:`Payouts delayed: ${J(e.total)}`,text:`Settlement was not run before the Day ${e.day} cutoff, so ${J(e.total)} of payouts are paid a business day late (${i}). Each merchant lost ${sf(n.merchants.latePayoutPenalty,`satisfaction point`)}. No money has moved yet.`}}case`founderLoan`:{let e=t.loan;return{title:`Founder loan: ${J(e.amount)} into your cash`,text:`Cash could not cover ${e.covers}, so you lent the company ${J(e.amount)} from your own pocket. It stays on the books as a founder loan. Until your first hire the company cannot go under; after it, a debit cash cannot cover ends the run.`}}case`payroll`:{let n=t.payday,r=n.lines.map(t=>`${e.staff.members.find(e=>e.id===t.staffId)?.name??t.staffId} ${J(t.amount)} for ${sf(t.days,`day`)}`).join(`, `);return{title:`Payday: ${J(n.total)} in salaries from your cash`,text:`Salaries for business days ${n.fromDay}–${n.toDay}, each paid for the days they were on staff in the period: ${r}.`}}case`staffMistake`:{let r=t.incident,i=Yd(r);return{title:`Staff mistake (${ga[r.mistake]}): ${Au(r.staffId,e)}, ${r.id}`,text:`${Zd(e,t.cost,n)} ${qd(`${Au(r.staffId,e,n)} ${t.cost.decisionId===null?`held it`:`made the decision`}${i===null?``:` under ${i}`}`)} Respond to ${r.id} under Incidents.`}}case`staffApproved`:{let r=t.paymentIds.length;return{title:`Approved by ${Au(t.staffId,e)}: ${sf(r,`payment`)}, ${J(t.total)}`,text:`${Au(t.staffId,e,n)} approved ${sf(r,`payment`)} on Day ${t.day} under their rules (${t.paymentIds.join(`, `)}), so each was captured: the card network owes the amount, held as the merchant’s unsettled funds until the next settlement.`}}case`staffSettlement`:{let r=t.batch,i=r.merchants.reduce((e,t)=>e+t.payout,0),a=r.merchants.reduce((e,t)=>e+t.captures,0);return{title:`Settlement ${r.id} run by ${Au(r.by,e)}`,text:`${Au(r.by,e,n)} ran the Day ${r.day} batch: ${sf(a,`capture`)} settled, ${J(i)} to pay the merchants on ${gl(r.payoutDay,n.clock.openMinute)}.`}}}}function df(e,t){let n=new Map;for(let e of t)for(let t of e.lines)n.set(t.account,(n.get(t.account)??0)+t.amount);return[...n].filter(([,e])=>e!==0).map(([t,n])=>({account:Wu(e,t),amount:Gu(n)}))}function ff(e,t){return Ql(e,t.clock).slice(0,40).map(n=>({key:n.key,kind:n.kind,when:gl(n.day,n.minute),...uf(e,n,t),accounts:df(e,n.postings),paymentId:n.paymentId}))}function pf(e,t){return e===null||e.ledger!==t.ledger||e.disputes!==t.disputes||e.reserves!==t.reserves||e.refunds!==t.refunds||e.bank!==t.bank||e.settlement!==t.settlement||e.merchants!==t.merchants||e.staff!==t.staff||e.payroll!==t.payroll||e.incidents!==t.incidents||e.payments!==t.payments}function mf(e,t,n={}){let r=e.createElement(`section`);r.className=`panel feed`,r.id=`panel-feed`,r.setAttribute(`aria-label`,`Event feed`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Event feed`;let a=e.createElement(`p`);a.className=`status`,a.textContent=`Money that moved for a reason you did not just choose, newest first, with why.`;let o=e.createElement(`div`);r.append(i,a,o),o.addEventListener(`click`,e=>{let t=e.target?.closest(`button`)?.dataset.payment;t!==void 0&&n.onFollow?.(t)});let s=!1,c=null,l=null,u=r=>{l=r;let i=ff(r,t);if(i.length===0){let t=e.createElement(`p`);t.textContent=`Nothing yet. Chargebacks, recoveries, reserve holds and releases, refunds, collateral top-ups, fines, late payouts, staff work and staff mistakes appear here.`,o.replaceChildren(t);return}let a=e.createElement(`ol`);a.className=`feed-entries`;for(let t of i){let r=e.createElement(`li`),i=e.createElement(`article`);i.setAttribute(`aria-label`,t.title);let o=e.createElement(`h3`);o.textContent=t.title;let s=e.createElement(`p`);s.textContent=t.when;let c=e.createElement(`p`);if(c.textContent=t.text,i.append(o,s,c),t.accounts.length>0){let n=e.createElement(`ul`);n.setAttribute(`aria-label`,`Accounts affected`);for(let r of t.accounts){let t=e.createElement(`li`);t.textContent=`${r.account}: ${r.amount}`,n.append(t)}i.append(n)}if(t.paymentId!==null&&n.onFollow!==void 0){let n=e.createElement(`button`);n.type=`button`,n.textContent=`Follow ${t.paymentId} in the ledger`,n.dataset.payment=t.paymentId,i.append(n)}r.append(i),a.append(r)}o.replaceChildren(a)};return{element:r,get open(){return s},setOpen(e){s=e,r.hidden=!e,e&&c!==null&&u(c)},update(e){c=e,s&&pf(l,e)&&u(e)}}}var hf=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`,gf={reviewPayment:`review a payment`,respondChargeback:`respond to a chargeback`,runSettlement:`run a settlement`},_f=(e,t)=>sd.find(n=>n.id===t.staff.roles[e].station)?.name??t.staff.roles[e].station,vf=(e,t)=>`Skill ${e} of ${t.staff.maxSkill}`,yf=(e,t)=>`${J(e)} a pay period (every ${hf(t.staff.payPeriodDays,`business day`)})`,bf=e=>`${hf(e,`item`)} a business day`;function xf(e,t){return{id:e.id,name:e.name,skill:vf(e.skill,t),salary:yf(e.salaryPence,t),capacity:bf(e.capacity),hireLabel:`Hire ${e.name} as ${t.staff.roles[e.role].name.toLowerCase()}`}}function Sf(e,t){let n=t.staff.roles[e.role].name;return`${e.name}, ${n.toLowerCase()} at the ${_f(e.role,t)} desk since Day ${e.hiredDay}: ${vf(e.skill,t).toLowerCase()}, ${bf(e.capacity)}, ${yf(e.salaryPence,t)}.`}function Cf(e,t){if(e.staff.members.length===0)return`No staff yet, so no payroll.`;let n=e.clock.day;for(;!yi(n,t);)n+=1;let r=bi(e,n,t).reduce((e,t)=>e+t.amount,0);return`Next payday: ${gl(n,t.clock.cutoffMinute)}, ${J(r)} in salaries from your cash.`}function wf(e,t){let n=e.staff;if(n.unlocked===null){let r=vt.filter(e=>n.jobs[e]).map(e=>gf[e]);return{unlocked:!1,status:`Hiring opens once you ${vt.filter(e=>!n.jobs[e]).map(e=>gf[e]).join(`, `)}, or at the end of Day ${t.staff.unlockByDay} at the latest.`+(r.length===0?``:` Done so far: ${r.join(`, `)}.`),roles:[],staff:[],payday:Cf(e,t)}}return{unlocked:!0,status:n.members.length===0?`Pick a role, then one of its candidates. They sit at that station’s desk and are paid from your cash every payday. Until your first hire the company cannot go under: a founder loan covers any shortfall.`:`${n.members.length===1?`1 person`:`${n.members.length.toLocaleString(`en-GB`)} people`} on staff. Hire more to take on more queues.`,roles:b.map(r=>{let i=_t(e,r,t);return{role:r,name:t.staff.roles[r].name,station:_f(r,t),closed:i?null:`${_f(r,t)} has no queue: merchants arrive pre-approved.`,candidates:i?n.candidates.filter(e=>e.role===r).map(e=>xf(e,t)):[]}}),staff:n.members.map(e=>Sf(e,t)),payday:Cf(e,t)}}function Tf(e,t,n){let r=e.createElement(`section`);r.className=`panel hiring`,r.id=`panel-hiring`,r.setAttribute(`aria-label`,`Hiring`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Hiring`;let a=e.createElement(`p`);a.className=`status`;let o=e.createElement(`div`),s=e.createElement(`h3`);s.textContent=`On staff`;let c=e.createElement(`div`),l=e.createElement(`p`);r.append(i,a,o,s,c,l);let u=new Map,d=e=>{let t=u.get(e);t===void 0&&(t=n.command(`hire`,{candidateId:e}),u.set(e,t)),n.dispatch(t)},f=!1,p=null,m=0,h=n=>{p=n.staff,m=n.clock.day;let r=wf(n,t);if(a.textContent=r.status,o.replaceChildren(...r.roles.map(t=>{let n=e.createElement(`section`);n.className=`role`,n.setAttribute(`aria-label`,t.name);let r=e.createElement(`h3`);if(r.textContent=`${t.name} · works the ${t.station}`,n.append(r),t.closed!==null){let r=e.createElement(`p`);return r.textContent=t.closed,n.append(r),n}for(let r of t.candidates){let t=e.createElement(`article`);t.className=`candidate`,t.setAttribute(`aria-label`,`Candidate ${r.name}`);let i=e.createElement(`h4`);i.textContent=r.name;let a=e.createElement(`dl`);for(let[t,n]of[[`Skill`,r.skill],[`Salary`,r.salary],[`Capacity`,r.capacity]]){let r=e.createElement(`dt`);r.textContent=t;let i=e.createElement(`dd`);i.textContent=n,a.append(r,i)}let o=e.createElement(`button`);o.type=`button`,o.textContent=`Hire`,o.setAttribute(`aria-label`,r.hireLabel),o.addEventListener(`click`,()=>d(r.id)),t.append(i,a,o),n.append(t)}return n})),r.staff.length===0){let t=e.createElement(`p`);t.textContent=`Nobody yet.`,c.replaceChildren(t)}else{let t=e.createElement(`ul`);for(let n of r.staff){let r=e.createElement(`li`);r.textContent=n,t.append(r)}c.replaceChildren(t)}l.textContent=r.payday},g=null;return{element:r,get open(){return f},setOpen(e){let t=e!==f;f=e,r.hidden=!e,e&&g!==null&&h(g),t&&n.onOpenChange?.(e)},update(e){g=e,f&&(p!==e.staff||m!==e.clock.day)&&h(e)}}}var Ef=`Make your first hire`;function Df(e,t){return`${e.staff.unlocked?.why===`coreJobs`?`You have done each job once: reviewed a payment, answered a chargeback and run settlement.`:`Day ${t.staff.unlockByDay} is over and you have been doing every job alone.`} Hire someone to work one station’s queue: pick a role and one of its candidates.`}function Of(e,t,n){let r=e.createElement(`aside`);r.className=`hire-prompt`,r.hidden=!0,r.setAttribute(`aria-labelledby`,`hire-prompt-heading`);let i=e.createElement(`div`);i.setAttribute(`role`,`status`);let a=e.createElement(`h2`);a.id=`hire-prompt-heading`,a.textContent=Ef;let o=e.createElement(`p`);i.append(a,o);let s=e.createElement(`button`);s.type=`button`,s.textContent=`Choose a hire`;let c=e.createElement(`button`);c.type=`button`,c.textContent=`Later`;let l=e.createElement(`div`);l.className=`actions`,l.append(s,c),r.append(i,l);let u=null,d=!1;return s.addEventListener(`click`,()=>{u!==null&&n.dispatch(u),n.openHiring()}),c.addEventListener(`click`,()=>{u!==null&&n.dispatch(u)}),{element:r,update(e){let i=e.staff.prompt&&e.bank.runEnd===null;i!==d&&(d=i,r.hidden=!i,i?(o.textContent=Df(e,t),u=n.command(`dismissHirePrompt`,{})):u=null)}}}var kf=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function Af(e){return e.kind===`fixed`?`Fixed, up to ${J(e.targetPence)}`:e.bps===0?`No reserve`:`Rolling ${_l(e.bps)}`}function jf(e,t){let n=t.reserves;return e.kind===`fixed`?`Fixed: holds ${_l(n.fixedHoldBps)} of each payout until ${J(e.targetPence)} is held, released ${kf(n.fixedReleaseAfterDays,`business day`)} after the merchant leaves.`:e.bps===0?`No reserve: nothing is held from its payouts.`:`Rolling: holds ${_l(e.bps)} of each payout for ${kf(n.rollingHoldDays,`business day`)}, then releases it.`}function Mf(e,t,n,r){let i=`${J(r.amount)} held on Day ${r.takenDay} (${r.batchId})`;if(r.releasedDay!==null)return`${i}: released to the merchant on Day ${r.releasedDay}.`;let a=Ne(r,t,n.reserves),o=Fe(r,t)&&Nf(e,t.id)>0?` or, if later, once its open chargebacks are resolved`:``;return t.failedDay===null?a===null?`${i}: kept until the merchant leaves, then ${kf(n.reserves.fixedReleaseAfterDays,`business day`)}.`:`${i}: to be released on Day ${a}${o}.`:`${i}: kept against chargebacks, released on Day ${a}${o}.`}function Nf(e,t){return e.disputes.items.filter(e=>e.merchantId===t&&(e.status===`open`||e.status===`fighting`)).length}function Pf(e,t,n){if(t.failedDay!==null){let r=t.failedDay+n.reserves.failedReleaseAfterDays,i=Nf(e,t.id),a=i===0?``:`, and after that until its ${kf(i,`open chargeback`)} ${i===1?`is`:`are`} resolved`;return`Failed on Day ${t.failedDay}: no more payments or payouts. Its reserve is kept against chargebacks on its past payments until Day ${r}${a}.`}return t.leftDay===null?`Taking payments`:`Left on Day ${t.leftDay}: its satisfaction fell below ${n.merchants.leaveBelowSatisfaction}.`}function Ff(e,t){return e.merchants.map(n=>{let r=We(t.merchants,n.type),i=e.reserves.holds.filter(e=>e.merchantId===n.id),a=Ue(e,n.id);return{merchantId:n.id,title:n.name,fields:[{label:`Type`,value:`${r.name}, ${r.riskCategory} risk`},{label:`Status`,value:Pf(e,n,t)},{label:`Satisfaction`,value:`${n.satisfaction} of 100 (leaves below ${t.merchants.leaveBelowSatisfaction})`},{label:`Reserve`,value:jf(n.reserve,t)},{label:`Reserve held`,value:J(Oe(e.ledger,n.id))},...n.status===`failed`?[{label:`Payouts withheld`,value:J(Math.max(0,0-I(e.ledger,j(n.id,`unsettled`))))}]:[]],holds:i.slice(-6).reverse().map(r=>Mf(e,n,t,r)),choices:t.reserves.choices.map(e=>({label:Af(e),current:Be(e,n.reserve)})),changes:a,canChange:n.status===`active`}})}function If(e,t){return e===null||e.merchants!==t.merchants||e.reserves!==t.reserves||e.ledger!==t.ledger}function Lf(e,t,n){let r=e.createElement(`section`);r.className=`panel merchants`,r.id=`panel-merchants`,r.setAttribute(`aria-label`,`Merchants`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Merchants`;let a=e.createElement(`p`);a.className=`hint`,a.textContent=`A reserve is the merchant’s money that you hold against its future chargebacks. A change applies from the next settlement batch.`;let o=e.createElement(`p`);o.className=`workload`;let s=e.createElement(`ul`);s.className=`merchant-list`,r.append(i,a,o,s);let c=new Map,l=new Map,u=r=>{let i=e.createElement(`li`),a=e.createElement(`article`);a.setAttribute(`aria-label`,`Merchant ${r.title}`);let o=e.createElement(`h3`);o.textContent=r.title;let s=e.createElement(`dl`),l=e.createElement(`h4`);l.textContent=`Reserve holds`;let u=e.createElement(`div`),d=e.createElement(`label`);d.textContent=`Change reserve`;let f=e.createElement(`select`);f.id=`reserve-${r.merchantId}`,d.htmlFor=f.id,r.choices.forEach((t,n)=>{let r=e.createElement(`option`);r.value=String(n),r.textContent=t.label,f.append(r)});let p=e.createElement(`button`);p.type=`button`,p.textContent=`Set reserve`,p.setAttribute(`aria-label`,`Set reserve for ${r.title}`);let m=e.createElement(`p`);m.className=`status`,m.setAttribute(`aria-live`,`polite`);let h=e.createElement(`div`);h.className=`actions`,h.append(d,f,p),a.append(o,s,l,u,h,m),i.append(a);let g={item:i,fields:s,holds:u,select:f,apply:p,note:m,current:r};return p.addEventListener(`click`,()=>{let e=Number(f.value),r=t.reserves.choices[e];if(r===void 0)return;let i=g.current;if(i.choices[e]?.current){m.textContent=`That is the reserve already set.`;return}let a=`${i.merchantId}:${i.changes}:${e}`,o=c.get(a);o===void 0&&(o=n.command(`setReserve`,{merchantId:i.merchantId,reserve:r}),c.set(a,o)),n.dispatch(o)}),g},d=(t,n)=>{let r=t.current;t.current=n;let i=t.fields;i.replaceChildren();for(let t of n.fields){let n=e.createElement(`dt`);n.textContent=t.label;let r=e.createElement(`dd`);r.textContent=t.value,i.append(n,r)}if(n.holds.length===0){let n=e.createElement(`p`);n.textContent=`No holds yet.`,t.holds.replaceChildren(n)}else{let r=e.createElement(`ul`);for(let t of n.holds){let n=e.createElement(`li`);n.textContent=t,r.append(n)}t.holds.replaceChildren(r)}if(t.apply.disabled=!n.canChange,t.select.disabled=!n.canChange,n.changes!==r.changes&&(t.note.textContent=`Reserve changed: it applies from the next settlement batch.`),t.select.dataset.touched!==`yes`){let e=n.choices.findIndex(e=>e.current);e>=0&&(t.select.value=String(e))}},f=!1,p=null;return{element:r,get open(){return f},setOpen(e){f=e,r.hidden=!e},update(e){let n=fd(e,t);if(o.textContent!==n&&(o.textContent=n),If(p,e)){p=e;for(let n of Ff(e,t)){let e=l.get(n.merchantId);e===void 0&&(e=u(n),e.select.addEventListener(`change`,()=>e.select.dataset.touched=`yes`),l.set(n.merchantId,e),s.append(e.item)),n.changes!==e.current.changes&&delete e.select.dataset.touched,d(e,n)}}}}}var Rf=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`,zf={consistent:`Consistent: the website matches the stock and the business described`,concerns:`Raised concerns: the website does not match the stock or the business described`},Bf={clear:`Clear`,flagged:`Flagged: a director is linked to a failed or flagged business`};function Vf(e,t){let n=t.reserves.choices.findIndex(t=>Be(t,e));return n<0?0:n}function Hf(e,t,n){let r=n.merchants.types[t.type],i=e.work.escalations.find(e=>e.station===`applications`&&e.itemId===t.id),a=i===void 0?``:` Escalated to you by ${Au(i.staffId,e,n)}.`;return{applicationId:t.id,title:`${t.name}, ${r.name.toLowerCase()}`,fields:[{label:`Business type`,value:`${r.name}, ${r.riskCategory} risk`},{label:`Months trading`,value:`Trading for ${Rf(t.signals.monthsTrading,`month`)}`},{label:`Website and stock check`,value:zf[t.signals.websiteCheck]},{label:`Director check`,value:Bf[t.signals.directorCheck]},{label:`Expected monthly volume`,value:J(t.signals.expectedMonthlyVolumePence)},{label:`Average ticket`,value:J(t.signals.averageTicketPence)}],status:`Withdrawn at ${gl(t.expiresDay,n.clock.cutoffMinute)} unless you decide it first.${a}`,choices:n.reserves.choices.map(Af),startChoice:Vf(n.reserves.starting[t.type],n)}}function Uf(e,t){return $e(e).map(n=>Hf(e,n,t))}function Wf(e,t){let n=$e(e);if(n.length===0)return`Nothing waiting.`;let r=Math.min(...n.map(e=>e.expiresDay));return`${n.length} waiting; first withdrawn ${gl(r,t.clock.cutoffMinute)}.`}function Gf(e,t){return e===null||e.onboarding!==t.onboarding||e.work.escalations!==t.work.escalations}var Kf={a:`approveApplication`,d:`declineApplication`};function qf(e){return typeof HTMLElement>`u`||!(e instanceof HTMLElement)?!1:e.isContentEditable||[`INPUT`,`TEXTAREA`,`SELECT`].includes(e.tagName)}function Jf(e,t,n){let r=e.createElement(`section`);r.className=`panel applications`,r.id=`panel-applications`,r.setAttribute(`aria-label`,`Merchant applications`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Merchant applications`;let a=e.createElement(`p`);a.className=`hint`,a.textContent=`Approve with a reserve, or decline. An approved merchant starts sending payments the next business day; the reserve is held from its payouts against its chargebacks. Keys: A approve with the reserve picked, D decline, on the selected application.`;let o=e.createElement(`p`);o.textContent=`No applications waiting.`;let s=e.createElement(`ol`);s.className=`queue`,r.append(i,a,o,s);let c=new Map,l=new Map,u=[],d=null,f=!1,p=null,m=(e,r)=>{let i=l.get(r);if(i===void 0)return;let a=Number(i.select.value),o=t.reserves.choices[a];if(e===`approveApplication`&&o===void 0)return;let s=e===`approveApplication`?`${e}:${r}:${a}`:`${e}:${r}`,u=c.get(s);u===void 0&&(u=e===`approveApplication`?n.command(e,{applicationId:r,reserve:o}):n.command(`declineApplication`,{applicationId:r}),c.set(s,u)),n.dispatch(u)},h=e=>{d=e;for(let[e,t]of l){let n=e===d;n?t.item.setAttribute(`aria-current`,`true`):t.item.removeAttribute(`aria-current`),t.marker.textContent=n?`Selected`:``}},g=n=>{let r=e.createElement(`li`);r.className=`application`;let i=e.createElement(`article`);i.setAttribute(`aria-label`,`Application from ${n.title}`);let a=e.createElement(`h3`);a.textContent=n.title;let o=e.createElement(`span`);o.className=`selected`;let s=e.createElement(`p`);s.className=`status`;let c=e.createElement(`dl`);for(let t of n.fields){let n=e.createElement(`dt`);n.textContent=t.label;let r=e.createElement(`dd`);r.textContent=t.value,c.append(n,r)}let l=e.createElement(`label`);l.textContent=`Reserve if approved`;let u=e.createElement(`select`);u.id=`application-reserve-${n.applicationId}`,l.htmlFor=u.id,n.choices.forEach((t,n)=>{let r=e.createElement(`option`);r.value=String(n),r.textContent=t,u.append(r)}),u.value=String(n.startChoice);let d=e.createElement(`p`);d.className=`outlook`;let f=()=>{let e=t.reserves.choices[Number(u.value)];d.textContent=e===void 0?``:jf(e,t)};f(),u.addEventListener(`change`,f);let p=e.createElement(`div`);p.className=`actions`;let g=e.createElement(`button`);g.type=`button`,g.className=`primary`,g.textContent=`Approve`,g.setAttribute(`aria-label`,`Approve ${n.title} with the reserve picked`),g.addEventListener(`click`,()=>m(`approveApplication`,n.applicationId));let _=e.createElement(`button`);_.type=`button`,_.textContent=`Decline`,_.setAttribute(`aria-label`,`Decline ${n.title}`),_.addEventListener(`click`,()=>m(`declineApplication`,n.applicationId)),p.append(g,_);let v=e.createElement(`div`);return v.className=`actions`,v.append(l,u),i.append(a,o,s,c,v,d,p),r.append(i),r.addEventListener(`focusin`,()=>h(n.applicationId)),r.addEventListener(`click`,()=>h(n.applicationId)),{item:r,status:s,marker:o,select:u,approve:g}};return e.addEventListener(`keydown`,t=>{if(!f||t.defaultPrevented||t.ctrlKey||t.metaKey||t.altKey||qf(t.target)||e.querySelector(`dialog[open]`)!==null)return;let n=Kf[t.key.toLowerCase()];n!==void 0&&d!==null&&(t.preventDefault(),m(n,d))}),{element:r,get open(){return f},setOpen(e){f=e,r.hidden=!e},update(n){if(!Gf(p,n))return;p={onboarding:n.onboarding,work:n.work};let r=Uf(n,t),i=r.map(e=>e.applicationId),a=e.activeElement,f=!1;for(let[e,t]of l)if(!i.includes(e)){a!==null&&t.item.contains(a)&&(f=!0),t.item.remove(),l.delete(e);for(let t of[...c.keys()])t.split(`:`)[1]===e&&c.delete(t)}for(let e of r){let t=l.get(e.applicationId);t===void 0&&(t=g(e),l.set(e.applicationId,t)),t.status.textContent!==e.status&&(t.status.textContent=e.status)}i.join()!==u.join()&&(u=i,s.replaceChildren(...i.map(e=>l.get(e).item)),a instanceof HTMLElement&&a!==e.activeElement&&s.contains(a)&&a.focus({preventScroll:!0})),o.hidden=r.length>0,h(d!==null&&l.has(d)?d:i[0]??null),f&&d!==null&&l.get(d).approve.focus()}}}var Yf=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`,Xf={authenticated:`Authenticated`,attempted:`Attempted, not completed`,notAuthenticated:`Not authenticated`};function Zf(e){return e===0?`First seen today`:`First seen ${Yf(e,`day`)} ago`}function Qf(e,t){return e===t?`Card ${e}, IP ${t}: same country`:`Card ${e}, IP ${t}: different countries`}function $f(e,t,n){let r=tr(e,t.merchantId),i=We(n.merchants,r.type),a=t.signals,o=nr(t,r,n),s=J(a.amount);return{paymentId:t.id,held:t.status===`held`,title:`${s} at ${r.name}`,status:t.status===`held`?`Held for review: declined as abandoned at ${hl(n.clock.cutoffMinute)} unless you decide it first.`:``,fields:[{label:`Amount`,value:s},{label:`Merchant`,value:`${r.name} · ${i.name}, ${i.riskCategory} risk`},{label:`Merchant age`,value:`Trading for ${Yf(r.monthsTrading,`month`)}`},{label:`Card`,value:`•••• ${a.cardLast4}`},{label:`Card age`,value:Zf(a.cardAgeDays)},{label:`Card and IP country`,value:Qf(a.cardCountry,a.ipCountry)},{label:`3-D Secure`,value:Xf[a.threeDs]},{label:`Card velocity`,value:`${Yf(a.velocity24h,`payment`)} on this card in 24 hours`},{label:`Risk score`,value:`${a.riskScore} of 99`}],approve:`Approve earns ${J(o.approveEarns)} margin. If it is fraud, a chargeback costs ${J(o.approveRiskIfFraud)}: the ${s} plus a ${J(n.payments.chargebackFeePence)} fee.`,decline:`Decline earns ${o.declineEarns===0?`nothing`:J(o.declineEarns)}. If it is genuine, it is a false decline: ${r.name} loses ${Yf(o.declineSatisfactionCostIfGenuine,`satisfaction point`)} (now ${r.satisfaction} of 100).`}}function ep(e,t){return er(e).map(n=>$f(e,n,t))}function tp(e,t){return e===null||e.payments!==t.payments||e.merchants!==t.merchants}var np={a:`approvePayment`,d:`declinePayment`,h:`holdPayment`};function rp(e){return typeof HTMLElement>`u`||!(e instanceof HTMLElement)?!1:e.isContentEditable||[`INPUT`,`TEXTAREA`,`SELECT`].includes(e.tagName)}function ip(e,t,n){let r=e.createElement(`section`);r.className=`panel auth`,r.id=`panel-authorisation`,r.setAttribute(`aria-label`,`Authorisation queue`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Authorisation queue`;let a=e.createElement(`p`);a.className=`hint`,a.textContent=`Keys: A approve, D decline, H hold for review, on the selected payment.`;let o=e.createElement(`p`);o.textContent=`No payments waiting.`;let s=e.createElement(`ol`);s.className=`queue`,r.append(i,a,o,s);let c=new Map,l=new Map,u=[],d=null,f=!1,p=null,m=(e,t)=>{let r=`${e}:${t}`,i=c.get(r);i===void 0&&(i=n.command(e,{paymentId:t}),c.set(r,i)),n.dispatch(i)},h=e=>{d=e;for(let[e,t]of l){let n=e===d;n?t.item.setAttribute(`aria-current`,`true`):t.item.removeAttribute(`aria-current`),t.marker.textContent=n?`Selected`:``}},g=t=>{let n=e.createElement(`li`);n.className=`payment`;let r=e.createElement(`article`);r.setAttribute(`aria-label`,`Payment of ${t.title}`);let i=e.createElement(`h3`);i.textContent=t.title;let a=e.createElement(`span`);a.className=`selected`;let o=e.createElement(`p`);o.className=`status`;let s=e.createElement(`dl`);for(let n of t.fields){let t=e.createElement(`dt`);t.textContent=n.label;let r=e.createElement(`dd`);r.textContent=n.value,s.append(t,r)}let c=e.createElement(`p`);c.className=`outlook`,c.textContent=t.approve;let l=e.createElement(`p`);l.className=`outlook`,l.textContent=t.decline;let u=e.createElement(`div`);u.className=`actions`;let d=(n,r)=>{let i=e.createElement(`button`);return i.type=`button`,i.textContent=n,i.addEventListener(`click`,()=>m(r,t.paymentId)),i},f=d(`Approve`,`approvePayment`);f.classList.add(`primary`);let p=d(`Decline`,`declinePayment`),g=d(`Hold for review`,`holdPayment`);return u.append(f,p,g),r.append(i,a,o,s,c,l,u),n.append(r),n.addEventListener(`focusin`,()=>h(t.paymentId)),n.addEventListener(`click`,()=>h(t.paymentId)),{item:n,status:o,marker:a,hold:g,approve:f,key:``}};return e.addEventListener(`keydown`,t=>{if(!f||t.defaultPrevented||t.ctrlKey||t.metaKey||t.altKey||rp(t.target)||e.querySelector(`dialog[open]`)!==null)return;let n=np[t.key.toLowerCase()];n!==void 0&&d!==null&&(t.preventDefault(),m(n,d))}),{element:r,get open(){return f},setOpen(e){f=e,r.hidden=!e},update(n){if(!tp(p,n))return;p={payments:n.payments,merchants:n.merchants};let r=ep(n,t),i=r.map(e=>e.paymentId),a=e.activeElement,f=!1;for(let[e,t]of l)if(!i.includes(e)){a!==null&&t.item.contains(a)&&(f=!0),t.item.remove(),l.delete(e);for(let t of Object.values(np))c.delete(`${t}:${e}`)}for(let e of r){let t=l.get(e.paymentId);t===void 0&&(t=g(e),l.set(e.paymentId,t));let n=`${e.status}|${e.decline}`;if(t.key!==n){t.key=n,t.status.textContent=e.status,t.hold.hidden=e.held;let r=t.item.querySelectorAll(`p.outlook`);r[1].textContent=e.decline}}i.join()!==u.join()&&(u=i,s.replaceChildren(...i.map(e=>l.get(e).item)),a instanceof HTMLElement&&a!==e.activeElement&&s.contains(a)&&a.focus({preventScroll:!0})),o.hidden=r.length>0,h(d!==null&&l.has(d)?d:i[0]??null),f&&d!==null&&l.get(d).approve.focus()}}}var ap=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function op(e,t){let n=e=>({backlog:e,text:e===0?`nothing waiting`:`${e} waiting`});switch(t){case`authorisation`:return n(er(e).length);case`disputes`:return n(Fn(e).length);case`settlement`:{let t=ap(sn(e).length,`capture`);return e.settlement.lastRunDay===e.clock.day?{backlog:0,text:`today’s batch run; ${t} for the next one`}:{backlog:1,text:`today’s batch not run; ${t} waiting`}}case`applications`:return n($e(e).length)}}var sp=new WeakMap;function cp(e){let t=sp.get(e);return t===void 0&&(t=e.source.kind===`rule`&&e.rule!==null?{rank:e.source.index,text:`rule ${e.source.index+1}: “${Rr(e.rule,e.station,gd)}”`}:{rank:2**53-1,text:`the fallback: “${zr(e.fallback?.action??e.intended,e.station,!0)}”`},sp.set(e,t)),t}function lp(e,t){let n=[...e.staff.members,...e.staff.former].map(e=>e.id),r=e=>n.includes(e)?n.indexOf(e):n.length,i=new Map;for(let n of t){let t=cp(n),r=`${n.staffId}\u0000${t.text}`,a=i.get(r);a===void 0&&(a={staff:n.staffId,rank:t.rank,seen:i.size,short:t.rank===2**53-1?`Fallback`:`Rule ${t.rank+1}`,label:`${Au(n.staffId,e)}, ${t.text}`,decisions:0,mistakes:0},i.set(r,a)),a.decisions+=1,n.mistake!==null&&(a.mistakes+=1)}return[...i.values()].sort((e,t)=>r(e.staff)-r(t.staff)||e.rank-t.rank||e.seen-t.seen).map(e=>({short:e.short,label:e.label,decisions:e.decisions,mistakes:e.mistakes}))}function up(e,t){let n=e.incidents.items.filter(e=>e.station===t);return ha.map(e=>{let t=0,r=0,i=0;for(let a of n){if(a.mistake!==e)continue;let n=ti(a);t+=n.lost,r+=n.fromCash,i+=n.forgone}return{kind:e,name:ga[e],lost:t,fromCash:r,forgone:i}})}function dp(e,t){let n=e.staff.members;if(n.length===0)return null;let r=ei(e),i=[];for(let a of sd){if(a.id===`ledger`)continue;let o=a.id,s=n.filter(e=>t.staff.roles[e.role].station===o);if(s.length===0)continue;let c=e.work.decisions.filter(e=>e.station===o),{backlog:l,text:u}=op(e,o);i.push({station:o,name:a.name,staff:s.map(n=>`${Au(n.id,e,t)}${ni(e,n.id)?`, queue taken back`:``}`).join(`, `),backlog:l,backlogText:u,workedToday:c.filter(t=>t.day===e.clock.day).length,byRule:lp(e,c),losses:up(e,o),openIncidents:r.filter(e=>e.station===o).map(e=>e.id)})}return{rows:i}}function fp(e){let t=[];return e.fromCash>0&&t.push(`${J(e.fromCash)} from your cash`),e.forgone>0&&t.push(`${J(e.forgone)} of margin forgone`),`${e.name} ${J(e.lost)}${t.length>0?` (${t.join(`; `)})`:``}`}function pp(e){let t=e.byRule.length===0?`none yet`:e.byRule.map(e=>`${e.label}: ${ap(e.decisions,`decision`)}, ${ap(e.mistakes,`mistake`)}`).join(`; `),n=e.openIncidents.length===0?`none`:`${e.openIncidents.length} (${e.openIncidents.join(`, `)})`;return[`Staffed by ${e.staff}.`,`Backlog: ${e.backlogText}.`,`Worked today: ${ap(e.workedToday,`item`)}.`,`Decisions by rule: ${t}.`,`Money lost by mistake kind: ${e.losses.map(fp).join(`; `)}.`,`Open incidents: ${n}.`]}function mp(e,t){let n=e.createElement(`section`);n.className=`panel board`,n.id=`panel-board`,n.setAttribute(`aria-label`,`Staff board`),n.hidden=!0;let r=e.createElement(`h2`);r.textContent=`Staff board`;let i=e.createElement(`p`);i.className=`status`;let a=e.createElement(`div`);n.append(r,i,a);let o=!1,s=null,c=``,l=n=>{let r=dp(n,t),o=r?.rows??[],s=o.map(e=>[e.name,...pp(e)]),l=JSON.stringify(s);l!==c&&(c=l,i.textContent=r===null?`Nobody is on staff: the board fills in once you hire.`:`${ap(o.length,`staffed station`)}. Losses are what each kind of mistake has cost so far.`,a.replaceChildren(...s.map(([t,...n])=>{let r=e.createElement(`article`);r.setAttribute(`aria-label`,t);let i=e.createElement(`h3`);i.textContent=t,r.append(i);for(let t of n){let n=e.createElement(`p`);n.textContent=t,r.append(n)}return r})))};return{element:n,get open(){return o},setOpen(e){o=e,n.hidden=!e,e&&s!==null&&l(s)},update(e){s=e,o&&l(e)}}}var hp=e=>sd.find(t=>t.id===e)?.name??e,gp={authorisation:`left, it is declined as abandoned`,disputes:`left unanswered, it is lost by default`,settlement:`left unrun, the day’s payouts slip a business day`,applications:`left undecided, the applicant withdraws`};function _p(e,t){if(t.station===`authorisation`){let n=e.payments.items.find(e=>e.id===t.itemId);return n===void 0?`Payment ${t.itemId}`:`Payment ${n.id}: ${J(n.signals.amount)} at ${tr(e,n.merchantId).name}`}if(t.station===`disputes`){let n=e.disputes.items.find(e=>e.id===t.itemId);return n===void 0?`Chargeback ${t.itemId}`:`Chargeback ${n.id}: ${J(n.amount)} on ${n.paymentId} for ${tr(e,n.merchantId).name}`}if(t.station===`applications`){let n=et(e,t.itemId);return n===void 0?`Application ${t.itemId}`:`Application ${n.id}: ${n.name}`}return`Settlement for Day ${t.day}`}function vp(e,t){let n=e.work.decisions.find(e=>e.id===t.decisionId);return n===void 0?``:n.source.kind===`rule`&&n.rule!==null?` by rule ${n.source.index+1}: “${Rr(n.rule,t.station,gd)}”`:n.fallback===null?``:` by the fallback: “${zr(n.fallback.action,t.station,!1)}”`}function yp(e,t){let n=Ja(e).map(n=>{let r=hp(n.station);return{id:n.id,station:n.station,title:_p(e,n),why:`Escalated to you by ${Au(n.staffId,e,t)} at ${gl(n.day,n.minute)}${vp(e,n)}`,deadline:`Deadline: ${gl(n.deadlineDay,n.deadlineMinute)}; ${gp[n.station]}.`,openLabel:`Open ${r} for ${n.itemId}`}});return{summary:n.length===0?e.staff.members.length===0?`Nothing escalated. Once you hire, items an “escalate to me” rule hands back wait here.`:`Nothing escalated to you.`:`${n.length===1?`1 item`:`${n.length.toLocaleString(`en-GB`)} items`} your staff handed back to you. Decide each at its station before its deadline.`,rows:n}}function bp(e){let t=Ja(e);return t.length===0?`Nothing waiting.`:`${t.length} waiting; first deadline ${gl(t[0].deadlineDay,t[0].deadlineMinute)}.`}function xp(e,t,n){let r=e.createElement(`section`);r.className=`panel escalations`,r.id=`panel-escalations`,r.setAttribute(`aria-label`,`Escalated to you`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Escalated to you`;let a=e.createElement(`p`);a.className=`status`;let o=e.createElement(`div`);r.append(i,a,o);let s=!1,c=null,l=``,u=r=>{let i=yp(r,t),s=JSON.stringify(i);s!==l&&(l=s,a.textContent=i.summary,o.replaceChildren(...i.rows.map(t=>{let r=e.createElement(`article`);r.className=`escalation`,r.setAttribute(`aria-label`,t.title);let i=e.createElement(`h3`);i.textContent=t.title;let a=e.createElement(`p`);a.textContent=t.why;let o=e.createElement(`p`);o.textContent=t.deadline;let s=e.createElement(`button`);return s.type=`button`,s.textContent=`Open ${hp(t.station)}`,s.setAttribute(`aria-label`,t.openLabel),s.addEventListener(`click`,()=>n.openStation(t.station)),r.append(i,a,o,s),r})))};return{element:r,get open(){return s},setOpen(e){s=e,r.hidden=!e,e&&c!==null&&u(c)},update(e){c=e,s&&u(e)}}}var Sp=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function Cp(e,t){let n=e.clock.day,r=hl(t.clock.cutoffMinute),i=e.settlement.lastRunDay===n,a=e.settlement.batches.at(-1),o=i&&a!==void 0?`Ran today at ${hl(a.minute)} (${a.id}). Payouts are paid at ${hl(t.clock.openMinute)} on Day ${a.payoutDay}. Payments captured from now go in the next business day’s batch.`:`Not run today. Run it before the ${r} cutoff, or today’s payouts are paid a business day late and the merchants waiting lose satisfaction.`,s=mn(e,t),c=s.map(t=>({merchant:tr(e,t.merchantId).name,fields:[{label:`Captures`,value:`${Sp(t.captures,`payment`)}, ${J(t.gross)}`},{label:`Merchant service charge`,value:J(t.msc)},{label:`Interchange and scheme fees`,value:J(t.interchange)},{label:`Your margin`,value:J(t.margin)},...t.refunds>0?[{label:`Refunds back to cardholders (no fee)`,value:J(t.refunds)}]:[],...t.recoveries>0?[{label:`Chargeback recoveries`,value:J(t.recoveries)}]:[],...t.carried<0?[{label:`Owed from an earlier batch`,value:J(-t.carried)}]:[],{label:`Reserve hold`,value:J(t.reserveHold)},{label:`Net payout`,value:J(t.payout)}]})),l=e=>s.reduce((t,n)=>t+e(n),0),u=s.length===0?`Nothing captured is waiting to settle.`:`In all: ${J(l(e=>e.gross))} captured, ${J(l(e=>e.margin))} margin, ${J(l(e=>e.reserveHold))} to reserves, ${J(l(e=>e.payout))} to pay out.`,d=e.settlement.batches.filter(e=>e.paidDay===null).flatMap(n=>n.merchants.filter(e=>e.payout-e.recovered>0).map(r=>`${gl(n.payoutDay,t.clock.openMinute)}: ${J(r.payout-r.recovered)} to ${tr(e,r.merchantId).name} (${n.id})`)),f=e.settlement.batches.slice(-5).reverse().map(e=>{let t=e.merchants.reduce((e,t)=>e+t.captures,0),n=e.merchants.reduce((e,t)=>e+t.margin,0),r=e.merchants.reduce((e,t)=>e+t.reserveHold,0);if(e.paidDay===null){let i=e.merchants.reduce((e,t)=>e+t.payout,0);return`${e.id}, ${gl(e.day,e.minute)}: ${Sp(t,`capture`)}, margin ${J(n)}, reserve holds ${J(r)}, payouts ${J(i)} to pay on Day ${e.payoutDay}.`}let i=e.merchants.reduce((e,t)=>e+(t.payoutPostingId===null?Math.max(0,t.payout-t.recovered):0),0),a=e.merchants.reduce((e,t)=>e+(t.payoutPostingId===null?0:t.payout),0),o=i>0?`, ${J(i)} withheld`:``;return`${e.id}, ${gl(e.day,e.minute)}: ${Sp(t,`capture`)}, margin ${J(n)}, reserve holds ${J(r)}, payouts ${J(a)} paid on Day ${e.paidDay}${o}.`}),p=e.settlement.missed.slice(-5).reverse().map(n=>{let r=n.merchants.map(t=>`${tr(e,t.merchantId).name} ${J(t.payout)}`).join(`, `);return`Day ${n.day} cutoff missed: ${J(n.total)} of payouts a business day late (${r}). Each lost ${Sp(t.merchants.latePayoutPenalty,`satisfaction point`)}.`});return{status:o,canRun:hn(e)===null,waiting:c,totals:u,due:d,batches:f,missed:p}}function wp(e,t){return e===null||e.payments!==t.payments||e.merchants!==t.merchants||e.settlement!==t.settlement||e.ledger!==t.ledger||e.clock.day!==t.clock.day}function Tp(e,t,n){if(t.length===0){let t=e.createElement(`p`);return t.textContent=n,t}let r=e.createElement(`ul`);for(let n of t){let t=e.createElement(`li`);t.textContent=n,r.append(t)}return r}function Ep(e,t){let n=e.createElement(`section`);n.setAttribute(`aria-label`,t);let r=e.createElement(`h3`);r.textContent=t;let i=e.createElement(`div`);return n.append(r,i),{element:n,body:i}}function Dp(e,t,n){let r=e.createElement(`section`);r.className=`panel settlement`,r.id=`panel-settlement`,r.setAttribute(`aria-label`,`Settlement`),r.hidden=!0;let i=e.createElement(`h2`);i.textContent=`Settlement`;let a=e.createElement(`p`);a.className=`status`;let o=e.createElement(`button`);o.type=`button`,o.className=`primary`,o.textContent=`Run settlement`;let s=Ep(e,`Waiting to settle`),c=e.createElement(`p`),l=Ep(e,`Payouts due`),u=Ep(e,`Batches run`),d=Ep(e,`Missed cutoffs`);r.append(i,a,o,s.element,c,l.element,u.element,d.element);let f=new Map,p=0;o.addEventListener(`click`,()=>{let e=f.get(p);e===void 0&&(e=n.command(`runSettlement`,{}),f.set(p,e)),n.dispatch(e)});let m=!1,h=null;return{element:r,get open(){return m},setOpen(e){m=e,r.hidden=!e},update(n){if(!wp(h,n))return;h=n,p=n.clock.day;let r=Cp(n,t);a.textContent=r.status,o.disabled=!r.canRun;let i=e.createElement(`div`);r.waiting.length===0&&i.append(Tp(e,[],`Nothing waiting.`));for(let t of r.waiting){let n=e.createElement(`article`);n.className=`settle-line`,n.setAttribute(`aria-label`,`Settlement for ${t.merchant}`);let r=e.createElement(`h4`);r.textContent=t.merchant;let a=e.createElement(`dl`);for(let n of t.fields){let t=e.createElement(`dt`);t.textContent=n.label;let r=e.createElement(`dd`);r.textContent=n.value,a.append(t,r)}n.append(r,a),i.append(n)}s.body.replaceChildren(i),c.textContent=r.totals,l.body.replaceChildren(Tp(e,r.due,`No payouts due.`)),u.body.replaceChildren(Tp(e,r.batches,`No batch run yet.`)),d.body.replaceChildren(Tp(e,r.missed,`No cutoff missed.`))}}}function Op(e){return e===0?`Nothing waiting.`:`${e} waiting.`}function kp(e){let t=sn(e).length,n=`${t} capture${t===1?``:`s`}`;return e.settlement.lastRunDay===e.clock.day?t===0?`Ran today.`:`Ran today; ${n} for the next batch.`:t===0?`Not run today; nothing waiting.`:`Not run today; ${n} waiting.`}function Ap(e){let t=ei(e).length;return t===0?`None open.`:`${t} open.`}function jp(e){let t=e.staff.members.length;return e.staff.unlocked===null?`Not open yet.`:t===0?`Open: nobody on staff yet.`:`${t===1?`1 person`:`${t} people`} on staff.`}function Mp(e,t){let n=Fn(e);if(n.length===0)return`Nothing waiting.`;let r=Math.min(...n.map(e=>e.deadlineDay));return`${n.length} to answer; first deadline ${gl(r,t.clock.cutoffMinute)}.`}function Np(e,t){let n=e.createElement(`button`);return n.type=`button`,n.className=`sheet-close`,n.textContent=`Close`,n.setAttribute(`aria-label`,`Close ${t}`),n}function Pp(e,t,n,r={}){let i=e.createElement(`button`);i.type=`button`,i.setAttribute(`aria-controls`,n.element.id);let a=e=>{n.setOpen(e),i.textContent=e?`Close`:`Open`,i.setAttribute(`aria-label`,`${e?`Close`:`Open`} ${t}`),i.setAttribute(`aria-expanded`,String(e)),r.onSet?.(e)};a(!1),i.addEventListener(`click`,()=>{a(!n.open),n.open&&r.onOpen?.()});let o=Np(e,t);return o.addEventListener(`click`,()=>{a(!1),r.onSheetClose?.()}),n.element.prepend(o),{button:i,sheetClose:o,name:t,panel:n,set:a}}function Fp(e,t,n){let r=e.createElement(`section`);r.className=`desk`,r.setAttribute(`aria-label`,`Desk`);let i=Ou(e,t,{onPause:n.onPause,layout:n.layout}),a=e.createElement(`h2`);a.textContent=`Stations`;let o=e.createElement(`ul`);o.className=`stations`;let s=e.createElement(`div`);s.className=`station-sheet`,s.id=`station-list`;let c=Np(e,`Stations`);s.append(c,a,o);let l=!1,u=hd(e,s.id,()=>{d(!l),l&&(s.tabIndex=-1,s.focus({preventScroll:!0}))}),d=e=>{l=e,r.classList.toggle(`list-open`,e),u.setOpen(e)};c.addEventListener(`click`,()=>{d(!1),u.element.focus({preventScroll:!0})});let f=e=>t=>{if(!t||!l)return;d(!1);let n=e()?.panel.element;n!==void 0&&(n.tabIndex=-1,n.focus({preventScroll:!0}))},p=()=>u.element.focus({preventScroll:!0}),m=(e,t)=>({onOpen:t,onSet:f(()=>k.get(e)),onSheetClose:p}),h=ip(e,t,n),g=Dp(e,t,n),_=Hu(e,t,n),v=Lf(e,t,n),y=Jf(e,t,n),b=od(e,t),x=Tf(e,t,{...n,onOpenChange:e=>n.onHiringScreen?.(e)}),S={authorisation:h,disputes:_,settlement:g,applications:y,ledger:b},C={authorisation:e.createElement(`span`),disputes:e.createElement(`span`),settlement:e.createElement(`span`),applications:e.createElement(`span`)},w=C,T=Wd(e,t,{...n,onOpenChange:e=>n.onRulesBuilder?.(e)}),E=()=>{},D=xp(e,t,{openStation:e=>E(e)}),O=mp(e,t),k=new Map,A=e=>{for(let t of k.values())t!==e&&t.panel.open&&t.set(!1)},j=mf(e,t,{onFollow:e=>{let t=k.get(`ledger`);b.showPayment(e),A(t),t.panel.open||t.set(!0),b.element.tabIndex=-1,b.element.focus({preventScroll:!0})}}),M=e=>{let t=k.get(e);A(t),t.panel.open||t.set(!0),t.panel.element.tabIndex=-1,t.panel.element.focus({preventScroll:!0})},N=rf(e,t,{...n,openRules:e=>{T.selectStaff(e),M(`rules`)},openHiring:()=>M(`hiring`),onFollow:e=>{b.showPayment(e),M(`ledger`)}}),P=!0,ee=e.createElement(`span`);ee.textContent=`Off in this build: merchants arrive pre-approved.`,ee.hidden=!0;for(let t of sd){let r=e.createElement(`li`),i=e.createElement(`strong`);i.textContent=t.name,r.append(i,e.createTextNode(` · ${t.job} `));let a=S[t.id];if(a!==void 0){let i=Pp(e,t.name,a,m(t.id,()=>n.onStationOpen?.(t.id)));k.set(t.id,i);let o=w[t.id];o!==void 0&&r.append(o,e.createTextNode(` `)),r.append(i.button),t.id===`applications`&&r.append(ee)}else r.append(e.createTextNode(`No work yet.`));o.append(r)}let F=e.createElement(`li`),I=e.createElement(`strong`);I.textContent=`Merchants`;let te=Pp(e,`Merchants`,v,m(`merchants`));k.set(`merchants`,te),F.append(I,e.createTextNode(` · Satisfaction, reserves held and reserve settings. `),te.button),o.append(F);let ne=e.createElement(`li`),re=e.createElement(`strong`);re.textContent=`Event feed`;let ie=Pp(e,`Event feed`,j,m(`feed`));k.set(`feed`,ie),ne.append(re,e.createTextNode(` · Money that moved without your say, and why. `),ie.button),o.append(ne);let ae=e.createElement(`li`),oe=e.createElement(`strong`);oe.textContent=`Hiring`;let se=e.createElement(`span`),ce=Pp(e,`Hiring`,x,m(`hiring`));k.set(`hiring`,ce),ae.append(oe,e.createTextNode(` · Staff to work a station’s queue. `),se,e.createTextNode(` `),ce.button),o.append(ae);let le=e.createElement(`li`),ue=e.createElement(`strong`);ue.textContent=`Staff rules`;let de=Pp(e,`Staff rules`,T,m(`rules`));k.set(`rules`,de),le.append(ue,e.createTextNode(` · How each hire works their queue, as plain sentences. `),de.button),o.append(le);let fe=e.createElement(`li`),pe=e.createElement(`strong`);pe.textContent=`Escalated to you`;let me=e.createElement(`span`),he=Pp(e,`Escalated to you`,D,m(`escalations`));k.set(`escalations`,he),fe.append(pe,e.createTextNode(` · What your staff handed back, with its deadline. `),me,e.createTextNode(` `),he.button),o.append(fe);let ge=e.createElement(`li`),_e=e.createElement(`strong`);_e.textContent=`Incidents`;let ve=e.createElement(`span`),ye=Pp(e,`Incidents`,N,m(`incidents`));k.set(`incidents`,ye),ge.append(_e,e.createTextNode(` · Staff decisions that cost money, traced, with your responses. `),ve,e.createTextNode(` `),ye.button),o.append(ge);let be=e.createElement(`li`);be.hidden=!0;let xe=e.createElement(`strong`);xe.textContent=`Staff board`;let L=Pp(e,`Staff board`,O,m(`board`));k.set(`board`,L),be.append(xe,e.createTextNode(` · Each staffed station’s backlog, work today, decisions by rule, losses and incidents. `),L.button),o.append(be),r.append(i.element,s,h.element,_.element,g.element,y.element,v.element,b.element,j.element,x.element,T.element,D.element,N.element,O.element);let Se=(e,t)=>{e.textContent!==t&&(e.textContent=t)},Ce=e=>{let t=k.get(e);if(t===void 0||e===`applications`&&!P)return!1;for(let e of k.values())e!==t&&e.panel.open&&e.set(!1);return t.panel.open||(t.set(!0),t.panel.element.tabIndex=-1,t.panel.element.focus({preventScroll:!0})),!0};E=e=>{Ce(e)&&n.onStationOpen?.(e)};let we=e=>e.getClientRects().length>0;return n.layout?.onChange(()=>{let t=e.activeElement;if(!(t===null||we(t))){for(let e of k.values())t===e.button&&we(e.sheetClose)&&e.sheetClose.focus({preventScroll:!0}),t===e.sheetClose&&we(e.button)&&e.button.focus({preventScroll:!0});s.contains(t)&&!l&&(d(!0),we(t)||d(!1))}}),{element:r,stationsControl:u.element,update(e){if(i.update(e),u.setTotal(ld(cd(e))),Se(C.authorisation,Op(er(e).length)),Se(C.disputes,Mp(e,t)),Se(C.settlement,kp(e)),Se(C.applications,Wf(e,t)),P=Qe(e).enabled,ee.hidden!==P){ee.hidden=P,C.applications.hidden=!P;let e=k.get(`applications`);e!==void 0&&(e.button.hidden=!P,!P&&e.panel.open&&e.set(!1))}h.update(e),y.update(e),_.update(e),g.update(e),v.update(e),b.update(e),j.update(e),Se(se,jp(e)),x.update(e),T.update(e),Se(me,bp(e)),D.update(e),Se(ve,Ap(e)),N.update(e);let n=e.staff.members.length>0;be.hidden===n&&(be.hidden=!n),!n&&O.open&&L.set(!1),O.update(e)},openStation:Ce,openIncidents(){M(`incidents`)},openFeed(){M(`feed`)},openBoard(){return!be.hidden&&(M(`board`),!0)},openHiring(){A(ce),x.open||ce.set(!0),x.element.tabIndex=-1,x.element.focus({preventScroll:!0})},collapseStatus(){i.collapse()},hasPanel(e){return k.has(e)&&(e!==`applications`||P)},closePanels(){for(let e of k.values())e.panel.open&&e.set(!1)},openPanel(){for(let e of k.values())if(e.panel.open)return e.name;return null}}}function Ip(e){return e.what===`collateral`?`a collateral top-up to the sponsor bank`:e.what===`fine`?`the sponsor bank’s fine`:e.what===`payroll`?`the staff’s salaries on payday`:`“${e.memo}”`}function Lp(e,t){let n=e.bank.reviews.find(e=>e.period===t);if(n===void 0)throw RangeError(`no review of period ${t}`);return n}function Rp(e,t){if(t.cause===`terminated`){let n=Lp(e,t.period);return n.deferredFrom===null?`The sponsor bank terminated your account after ${n.excessiveInARow} excessive monitoring periods in a row.`:`The sponsor bank terminated your account: its termination after period ${n.deferredFrom} was deferred until after your first hire, and period ${n.period} did not pass.`}let n=t.debit;return`Cash could not cover ${Ip(n)}: ${J(n.amount)} needed, ${J(n.cashBefore)} in cash.`}function zp(e,t){let n=gl(t.day,t.minute);return t.kind===`review`?`${n} — ${vu(Lp(e,t.period))}`:t.kind===`uncovered`?`${n} — Not covered: ${Ip(t.debit)}, ${J(t.debit.amount)} against ${J(t.debit.cashBefore)} in cash.`:`${n} — ${t.memo}: ${J(t.cashChange)}, leaving ${J(t.cashAfter)} in cash.`}function Bp(e){let t=e.bank.runEnd;return t===null?null:{heading:`The run has ended: ${gl(t.day,t.minute)}`,cause:Rp(e,t),chain:t.chain.map(t=>zp(e,t))}}function Vp(e,t){let n=e.createElement(`section`);n.className=`gameover`,n.setAttribute(`role`,`alertdialog`),n.setAttribute(`aria-labelledby`,`gameover-heading`),n.hidden=!0;let r=e.createElement(`h2`);r.id=`gameover-heading`,r.tabIndex=-1;let i=e.createElement(`p`),a=e.createElement(`h3`);a.textContent=`How it came to this`;let o=e.createElement(`ol`);o.className=`chain`;let s=e.createElement(`button`);s.type=`button`,s.addEventListener(`click`,()=>t.onRewind());let c=e.createElement(`button`);c.type=`button`,c.textContent=`New game`,c.addEventListener(`click`,()=>t.onNewGame());let l=e.createElement(`p`);l.className=`actions`,l.append(s,c),n.append(r,i,a,o,l);let u=null,d=null;return{element:n,update(t,a){let c=t.bank.runEnd;if(c===u&&a===d)return;u=c,d=a;let l=Bp(t);l===null?n.hidden=!0:(r.textContent=l.heading,i.textContent=l.cause,o.replaceChildren(...l.chain.map(t=>{let n=e.createElement(`li`);return n.textContent=t,n})),s.hidden=a===null,s.textContent=a===null?``:`Rewind to the start of day ${a}`,n.hidden=!1,r.focus())}}}function Hp(e){return e.touch===!0?e.panel===null?e.inView===null?`Drag to look around and walk with the stick, or tap a station to go to it.`:e.hasWork?`${e.inView}: tap it to open it.`:`${e.inView}: no work here yet.`:`${e.panel} is open. Close it, or tap the view, to walk again.`:e.panel===null?e.inView===null?e.locked?`Walk with WASD or the arrow keys and look with the mouse. Esc pauses.`:`Click the view to look around. Walk with WASD or the arrow keys, or press 1 to 5 to go to a station.`:e.hasWork?`${e.inView}: press E or click to open it.`:`${e.inView}: no work here yet.`:`${e.panel} is open: keys are its shortcuts. Close it, or click the view, to walk again.`}function Up(e){return e.querySelector(`.walk-prompt`)}function Wp(e){let t=e.createElement(`div`);t.className=`overlay3d`;let n=e.createElement(`div`);n.className=`crosshair`,n.setAttribute(`aria-hidden`,`true`);let r=e.createElement(`p`);r.className=`prompt walk-prompt`,r.setAttribute(`role`,`status`),r.setAttribute(`aria-label`,`Garage`),t.append(n,r);let i=``;return{element:t,update(e){let n=Hp(e);n!==i&&(i=n,r.textContent=n,t.classList.toggle(`locked`,e.locked))}}}var Gp=`Save code`,Kp=`Copy your save code`,qp=`Paste this code into the game in another browser or on another device to carry on this game there. It holds the game only: nothing about you beyond the company name you typed.`,Jp=`Your save code`,Yp=`Making your save code…`,Xp=`The save code could not be made in this browser.`,Zp=`Copy save code`,Qp=`Copied.`,$p=`Select the code in the box and copy it.`,em=`Load a save code`,tm=`Paste a save code from this game to carry on that game here. It replaces the game you are playing.`,nm=`Paste a save code from this game to carry on that game here.`,rm=`Paste a save code`,im=`Load save code`,am=`Checking the save code…`,om=`Your current game has not been changed.`,sm=`Have a save code? Load it`;function cm(e,t){let n=tl[e.reason];return t?`${n} ${om}`:n}function lm(e,t,n){let r=e.createElement(t);return n!==void 0&&(r.textContent=n),r}function um(e,t,n){let r=lm(e,`label`,n);r.htmlFor=t;let i=lm(e,`textarea`);return i.id=t,i.spellcheck=!1,i.autocomplete=`off`,i.setAttribute(`autocapitalize`,`off`),i.setAttribute(`autocorrect`,`off`),i.rows=3,{label:r,box:i}}function dm(e,t){let n=lm(e,`button`,t);return n.type=`button`,n}function fm(e,t,n){let r=lm(e,`section`);r.className=`save-code-export`;let i=`${t.idPrefix}-export-heading`;r.setAttribute(`aria-labelledby`,i);let a=lm(e,`h3`,Kp);a.id=i;let{label:o,box:s}=um(e,`${t.idPrefix}-export-code`,Jp);s.readOnly=!0;let c=lm(e,`p`,Yp);c.setAttribute(`role`,`status`);let l=dm(e,Zp);l.disabled=!0;let u=null;n().then(e=>{u=e,s.value=e,l.disabled=!1,c.textContent=``},()=>{c.textContent=Xp}),l.addEventListener(`click`,()=>{if(u===null)return;let e=()=>{s.focus(),s.select(),c.textContent=$p};if(typeof t.device.clipboard?.writeText!=`function`)return e();t.device.clipboard.writeText(u).then(()=>{c.textContent=Qp},e)});let d=lm(e,`div`);return d.className=`actions`,d.append(l),r.append(a,lm(e,`p`,qp),o,s,d,c),r}function pm(e,t){let n=lm(e,`section`);n.className=`save-code-import`;let r=`${t.idPrefix}-import-heading`;n.setAttribute(`aria-labelledby`,r);let i=lm(e,`h3`,em);i.id=r;let{label:a,box:o}=um(e,`${t.idPrefix}-import-code`,rm),s=lm(e,`p`);s.id=`${t.idPrefix}-import-problem`,s.className=`problem`,s.setAttribute(`role`,`alert`);let c=dm(e,im),l=e=>{c.disabled=!1,s.textContent=e,o.setAttribute(`aria-invalid`,`true`),o.setAttribute(`aria-describedby`,s.id)};c.addEventListener(`click`,()=>{c.disabled=!0,s.textContent=am,o.removeAttribute(`aria-invalid`),t.importCode(o.value).then(e=>{if(!e.ok)return l(cm(e,t.inPlay));s.textContent=``,t.onLoad(e.state)},()=>l(cm({ok:!1,reason:`damaged`},t.inPlay)))});let u=lm(e,`div`);return u.className=`actions`,u.append(c),n.append(i,lm(e,`p`,t.inPlay?tm:nm),a,o,u,s),n}function mm(e,t){let n=lm(e,`div`);return n.className=`save-code`,t.exportCode!==void 0&&n.append(fm(e,t,t.exportCode)),n.append(pm(e,t)),n}function hm(e,t){let n=lm(e,`details`);return n.className=`save-code-title`,n.append(lm(e,`summary`,sm),mm(e,{...t,inPlay:!1})),n}var gm={auto:`Automatic`,low:`Low`,medium:`Medium`,high:`High`},_m=1;function vm(e,t){let n=t.settings,r=t.onChange,i=e.createElement(`form`);i.className=`settings`,i.setAttribute(`aria-label`,`Settings`),i.addEventListener(`submit`,e=>e.preventDefault());let a=e=>`setting-${e}-${_m++}`,o=t=>{let n=e.createElement(`p`);return n.className=`hint`,n.textContent=t,n.id=a(`hint`),n},s=(t,i,a,s)=>{let c=e.createElement(`div`);c.className=`field`;let l=e.createElement(`label`);l.className=`check`;let u=e.createElement(`input`);u.type=`checkbox`,u.name=t,u.checked=s||n[t],u.disabled=s;let d=o(a);return u.setAttribute(`aria-describedby`,d.id),u.addEventListener(`change`,()=>r(t,u.checked)),l.append(u,e.createTextNode(` ${i}`)),c.append(l,d),c},c=e.createElement(`div`);c.className=`field`;let l=e.createElement(`input`);l.type=`range`,l.id=a(`fov`),l.name=`fov`,l.min=`50`,l.max=`100`,l.step=`1`,l.value=String(n.fov);let u=e.createElement(`label`);u.htmlFor=l.id,u.textContent=`Field of view `;let d=e.createElement(`output`);d.htmlFor.add(l.id),d.textContent=`${n.fov}°`,u.append(d),l.addEventListener(`input`,()=>{let e=Number(l.value);d.textContent=`${e}°`,r(`fov`,e)}),c.append(u,l);let f=e.createElement(`div`);f.className=`field`;let p=e.createElement(`select`);p.id=a(`quality`),p.name=`quality`;for(let t of wo){let r=e.createElement(`option`);r.value=t,r.textContent=gm[t],r.selected=t===n.quality,p.append(r)}let m=e.createElement(`label`);m.htmlFor=p.id,m.textContent=`Render quality`;let h=t.renderQuality??null,g=o(`Automatic lowers detail to keep the 3D view smooth.${h===null?``:` Now drawing at ${h}.`}`);return p.setAttribute(`aria-describedby`,g.id),p.addEventListener(`change`,()=>r(`quality`,p.value)),f.append(m,p,g),i.append(s(`desk2d`,`2D desk mode`,`Work at a flat desk instead of walking the 3D garage.`,!1),s(`reducedMotion`,`Reduced motion`,t.devicePrefersReducedMotion?`On, because your device asks for less motion.`:`Cuts instead of camera glides, with no head bob or camera shake.`,t.devicePrefersReducedMotion),c,f,o(t.remembered?`Settings are kept on this device.`:`This browser is not keeping data, so settings last until you close the page.`)),{element:i}}var ym=`Fintech founder`,bm=`Start a payments company in a garage, then hire staff who run your rules.`,xm=`Simplified: not any real processor's, card network's or bank's rules`,Sm=`A personal project by its maker. No employer or vendor is behind it.`,Cm=`Preview build. Not launched yet.`,wm=`Model notes: what the game simplifies`;function Tm(e){return e?`notes/`:`../notes/`}function Em(e,t,n=wm){let r=e.createElement(`a`);return r.href=t,r.target=`_blank`,r.rel=`noopener`,r.textContent=n,r}function Dm(e,t,n,r){let i=e.createElement(t);return i.textContent=n,r!==void 0&&(i.className=r),i}function Om(e,t){let n=e.createElement(`p`);return n.className=`notes-link`,n.append(Em(e,t)),n}function km(e,t){let n=e.createElement(`section`);n.className=`title`,n.setAttribute(`aria-labelledby`,`title-heading`);let r=Dm(e,`h1`,ym);r.id=`title-heading`;let i=e.createElement(`form`);i.className=`title-form`,i.noValidate=!0;let a=Dm(e,`label`,`Company name (optional)`);a.htmlFor=`company-name`;let o=e.createElement(`input`);o.id=`company-name`,o.type=`text`,o.name=`company`,o.maxLength=40,o.autocomplete=`off`,o.spellcheck=!1,o.placeholder=`Your company`;let s=Dm(e,`p`,`Kept only on this device.`,`hint`),c=e.createElement(`div`);c.className=`actions`;let l=!1,u=e=>()=>{l||(l=!0,e())},d=Dm(e,`p`,``,`problem`);d.id=`company-name-problem`,d.setAttribute(`role`,`alert`);let f=()=>{if(l)return;l=!0;let e=t.onStart(o.value.trim());e!==null&&(l=!1,d.textContent=e,o.setAttribute(`aria-invalid`,`true`),o.setAttribute(`aria-describedby`,d.id),o.focus())};if(t.canContinue){let n=Dm(e,`button`,`Continue`,`primary`);n.type=`button`,n.addEventListener(`click`,u(t.onContinue));let r=Dm(e,`button`,`New game`);r.type=`submit`,c.append(n,r)}else{let t=Dm(e,`button`,`Start`,`primary`);t.type=`submit`,c.append(t)}return i.addEventListener(`submit`,e=>{e.preventDefault(),f()}),i.append(a,o,s,d,c),n.append(r,Dm(e,`p`,bm,`pitch`),Dm(e,`p`,xm,`label`),Dm(e,`p`,Sm,`credit`),...t.preview?[Dm(e,`p`,Cm)]:[],Om(e,t.notesHref),i),{element:n}}var Am=`https://anoopvijayan-dev.github.io/float/`,jm=`https://www.linkedin.com/in/anoop-vijayan-580362128`,Mm=`Build record: every decision and test behind the game`,Nm=`The maker on LinkedIn`,Pm=`Share my result`;function Fm(e){return e?`record/`:`../record/`}var Im=Object.freeze({pass:`passed`,warning:`a warning`,fine:`a fine`,termination:`terminated`,terminationDeferred:`termination deferred`});function Lm(e){let t=[`${e.companyName===``?`My payments company`:e.companyName} reached day ${e.clock.day} in ${ym} with ${J(I(e.ledger,`cash`))} in cash and ${e.staff.members.length} staff.`],n=e.story.firstReview?.review;if(n!==void 0){let e=n.ratioBps===null?`no payments settled`:`chargeback ratio ${_l(n.ratioBps)}`;t.push(`First sponsor bank review: ${Im[n.outcome]}, ${e}.`)}return t.push(`Run your own: ${Am}`),t.join(` `)}var Rm=Object.freeze({shared:`Shared.`,copied:`Copied your result. Paste it anywhere.`,cancelled:``,unavailable:`Copy your result from the box below.`}),zm=e=>typeof e==`object`&&!!e&&e.name===`AbortError`;async function Bm(e,t){if(typeof e.share==`function`)try{return await e.share({text:t}),`shared`}catch(e){if(zm(e))return`cancelled`}if(typeof e.clipboard?.writeText==`function`)try{return await e.clipboard.writeText(t),`copied`}catch{}return`unavailable`}function Vm(e){if(e===void 0)return{};let t=typeof e.share==`function`?t=>e.share(t):void 0,n=e.clipboard!==void 0&&typeof e.clipboard.writeText==`function`?{writeText:t=>e.clipboard.writeText(t)}:void 0;return{...t===void 0?{}:{share:t},...n===void 0?{}:{clipboard:n}}}function Hm(e,t,n,r){let i=e.createElement(`a`);return i.href=t,i.target=`_blank`,i.rel=r,i.textContent=n,i}function Um(e,t){let n=e.createElement(`ul`);n.className=`links`;for(let r of[Em(e,t.notesHref),Hm(e,t.recordHref,Mm,`noopener`),Hm(e,jm,Nm,`noopener noreferrer`)]){let t=e.createElement(`li`);t.append(r),n.append(t)}return n}var Wm=0;function Gm(e,t){let n=e.createElement(`div`);n.className=`share`;let r=e.createElement(`button`);r.type=`button`,r.textContent=Pm;let i=e.createElement(`p`);i.setAttribute(`role`,`status`);let a=e.createElement(`label`),o=e.createElement(`textarea`);o.id=`share-text-${++Wm}`,o.readOnly=!0,o.hidden=!0,a.htmlFor=o.id,a.textContent=`Your result`,a.hidden=!0,n.append(r,i,a,o);let s=async()=>{let e=t.text(),n=await Bm(t.device,e);i.textContent=Rm[n];let r=n===`unavailable`;o.value=r?e:``,o.hidden=!r,a.hidden=!r,r&&(o.focus(),o.select())};return r.addEventListener(`click`,()=>void s()),{element:n,share:s}}function Km(e,t,n,r){let i=e.createElement(`button`);return i.type=`button`,i.textContent=t,r!==void 0&&(i.className=r),i.addEventListener(`click`,n),i}function qm(e,t){let n=e.createElement(`dialog`);n.className=`menu`,n.setAttribute(`aria-labelledby`,`menu-heading`);let r=e.createElement(`h2`);r.id=`menu-heading`;let i=e.createElement(`div`);n.append(r,i);let a=()=>{r.textContent=`Paused`;let n=e.createElement(`div`);n.className=`actions`;let a=Km(e,`Resume`,f,`primary`);n.append(a,Km(e,`Settings`,o)),t.saveCode!==void 0&&n.append(Km(e,Gp,s));let c=Gm(e,{text:t.shareText,device:t.device}),l=t.companyName?.()??``,u=e.createElement(`p`);u.className=`company`,u.textContent=l,u.hidden=l===``,i.replaceChildren(u,n,Um(e,t),c.element),a.focus()},o=()=>{r.textContent=`Settings`;let n=Km(e,`Back`,a);i.replaceChildren(vm(e,t.settings()).element,n),r.tabIndex=-1,r.focus()},s=()=>{if(t.saveCode===void 0)return;r.textContent=Gp;let n=Km(e,`Back`,a);i.replaceChildren(t.saveCode(),n),r.tabIndex=-1,r.focus()},c=typeof n.showModal==`function`&&typeof n.close==`function`;c||(n.setAttribute(`role`,`dialog`),n.setAttribute(`aria-modal`,`true`));let l=()=>n.hasAttribute(`open`),u=!1,d=()=>{u&&(u=!1,t.onClose())};n.addEventListener(`close`,()=>{l()||d()});function f(){l()&&(c?n.close():(n.removeAttribute(`open`),d()))}return{element:n,get open(){return l()},show(){l()||(c?n.showModal():n.setAttribute(`open`,``),u=!0,t.onOpen(),a())},showSaveCode(){this.show(),s()},close:f}}var Jm=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`,Ym=(e,t)=>e===t?`day ${e}`:`days ${e}–${t}`;function Xm(e){return[...g.map(t=>({label:`Chargebacks: ${Sn[t].split(`:`)[0].toLowerCase()}`,amount:e.chargebackLosses[t]})),{label:`Sponsor bank fines`,amount:e.fines}].map((e,t)=>({...e,i:t})).filter(e=>e.amount!==0).sort((e,t)=>t.amount-e.amount||e.i-t.i).map(e=>`${e.label}: ${J(e.amount)}`)}function Zm(e,t,n){let r=t.costliest;if(r===null)return`No staff mistake had cost money by the review.`;let i=e.incidents.items.find(e=>e.id===r.incidentId);if(i===void 0)throw RangeError(`no incident ${r.incidentId}`);let a=Au(i.staffId,e,n),o=[r.lost>0?`${J(r.lost)} lost`:null,r.forgone>0?`${J(r.forgone)} of margin forgone`:null].filter(e=>e!==null).join(` and `),s=Yd(i),c=s===null?`No rule was behind it: nobody worked the item before its deadline.`:`The rule behind it: ${qd(s)}`;return`${a}, ${i.id}, a “${ga[i.mistake]}” mistake: ${o}. ${c}`}function Qm(e,t){let n=e.story.firstReview??null;if(n===null||!n.open||e.bank.runEnd!==null)return null;let r=n.review,i=Xm(n),a=n.collateralRequired===null?`none required yet, as nothing has settled`:`${J(n.collateralRequired)} required at the last settlement`;return{heading:`Your first review: period ${r.period}, ${Ym(r.fromDay,r.toDay)}`,intro:`The sponsor bank has reviewed its first period since a staff mistake cost money. This is your run at ${gl(r.day,r.minute)}. You can keep playing in the same run.`,rows:[{term:`Volume`,text:`${Jm(n.settledPayments,`payment`)} settled, worth ${J(n.settledVolume)}`},{term:`Margin`,text:`${J(n.margin)}: the merchant service charge less interchange and scheme fees`},{term:`Losses by cause`,text:n.totalLosses===0?`Nothing lost`:`${J(n.totalLosses)} in all, net of what merchants’ funds recovered and fights won back`},{term:`Chargeback ratio`,text:vu(r)},{term:`Reserves held`,text:`${J(n.reservesHeld)} of merchants’ money`},{term:`Collateral held`,text:`${J(n.collateralHeld)} of your money with the sponsor bank; ${a}`},{term:`Costliest staff mistake`,text:Zm(e,n,t)}],losses:i}}function $m(e,t,n){let r=e.createElement(`section`);r.className=`report`,r.setAttribute(`role`,`dialog`),r.setAttribute(`aria-labelledby`,`report-heading`),r.hidden=!0;let i=e.createElement(`h2`);i.id=`report-heading`,i.tabIndex=-1;let a=e.createElement(`p`),o=e.createElement(`dl`),s=e.createElement(`button`);s.type=`button`,s.className=`primary`,s.textContent=`Keep playing`,s.addEventListener(`click`,()=>n.dispatch(n.command(`keepPlaying`,{})));let c=e.createElement(`p`);c.className=`actions`,c.append(s);let l=null,u=Gm(e,{text:()=>l===null?``:Lm(l),device:n.device});r.append(i,a,o,c,Um(e,n),u.element);let d=null;return{element:r,update(n){l=n;let s=Qm(n,t);s===null?(d=null,r.hidden=!0):n.story.firstReview!==d&&(d=n.story.firstReview??null,i.textContent=s.heading,a.textContent=s.intro,o.replaceChildren(...s.rows.flatMap(t=>{let n=e.createElement(`dt`);n.textContent=t.term;let r=e.createElement(`dd`);if(r.textContent=t.text,t.term===`Losses by cause`&&s.losses.length>0){let t=e.createElement(`ul`);t.append(...s.losses.map(t=>{let n=e.createElement(`li`);return n.textContent=t,n})),r.append(t)}return[n,r]})),r.hidden=!1,i.focus())}}}var eh=`Your progress is not being saved`,th=`This browser is not letting the game save: its storage is turned off or full. You can keep playing, but progress will not survive closing this page. Copy a save code to keep it.`,nh=`This game is saving in another tab`,rh=`The same saved game is open in another tab, which was used more recently, so only that tab saves. This tab has stopped saving: progress here will not survive closing this page unless you copy a save code or save this tab instead.`,ih=`Get a save code`,ah=`Save this tab instead`,oh=`Got it`;function sh(e,t,n){let r=e.createElement(`button`);return r.type=`button`,r.textContent=t,r.addEventListener(`click`,n),r}function ch(e,t){let n=e.createElement(`aside`);n.className=`save-warning`,n.hidden=!0,n.setAttribute(`role`,`status`),n.setAttribute(`aria-labelledby`,`save-warning-heading`);let r=e.createElement(`h2`);r.id=`save-warning-heading`;let i=e.createElement(`p`),a=sh(e,ah,()=>t.saveHere()),o=e.createElement(`div`);o.className=`actions`,o.append(sh(e,ih,()=>t.openSaveCode()),a,sh(e,oh,()=>{n.hidden=!0})),n.append(r,i,o);let s=`idle`;return{element:n,update(e){if(e!==`unavailable`&&e!==`other-tab`){n.hidden=!0,s=e;return}if(e===s)return;s=e;let t=e===`other-tab`;r.textContent=t?nh:eh,i.textContent=t?rh:th,a.hidden=!t,n.hidden=!1}}}var lh=(e,t)=>`${e.toLocaleString(`en-GB`)} ${t}${e===1?``:`s`}`;function uh(e){return e%6e4==0?lh(e/6e4,`real minute`):e%1e3==0?lh(e/1e3,`real second`):lh(e,`real millisecond`)}function dh(e){let t=e.clock;return`Game time is compressed. A business day runs from ${hl(t.openMinute)} to the ${hl(t.cutoffMinute)} settlement cutoff in ${uh(t.realMsPerBusinessDay)}. Chargeback windows, evidence deadlines, reserve hold periods and the monitoring period are all compressed by one factor: one game day stands for ${lh(t.compressionDaysPerGameDay,`real day`)}.`}var fh=`About time in this game`;function ph(e,t,n){let r=e.createElement(`aside`);r.className=`notice`,r.hidden=!0,r.setAttribute(`role`,`status`),r.setAttribute(`aria-labelledby`,`time-notice-heading`);let i=e.createElement(`h2`);i.id=`time-notice-heading`,i.textContent=fh;let a=e.createElement(`p`);a.textContent=dh(t);let o=Em(e,n.notesHref,`Model notes`),s=e.createElement(`button`);s.type=`button`,s.textContent=`Got it`,s.addEventListener(`click`,()=>{r.hidden=!0});let c=e.createElement(`div`);c.className=`actions`,c.append(s,o),r.append(i,a,c);let l=!1;return{element:r,get shown(){return l},deadlineShown(){return!l&&(l=!0,r.hidden=!1,!0)}}}var mh=Object.freeze([`prompt`,`incident`,`bank`,`other`]);function hh(e){return[...e].sort((e,t)=>mh.indexOf(e.kind)-mh.indexOf(t.kind)||t.seq-e.seq)}function gh(e){return e<1?``:`${e.toLocaleString(`en-GB`)} more waiting`}var _h=`Notices`,vh=`Open notice: `,yh=`Close notice`,bh=e=>(e.querySelector(`h2`)?.textContent??``).trim();function xh(e){let t=e.createElement(`div`);t.className=`notice-slot`;let n=e.createElement(`div`);n.className=`notice-summary`,n.setAttribute(`role`,`status`),n.setAttribute(`aria-label`,_h);let r=e.createElement(`button`);r.type=`button`,r.className=`notice-open`;let i=e.createElement(`span`);i.className=`notice-title`,r.append(i);let a=e.createElement(`span`);a.className=`notice-more`,n.append(r,a);let o=e.createElement(`div`);o.className=`notice-items`;let s=e.createElement(`button`);s.type=`button`,s.className=`notice-close`,s.textContent=`Close`,s.setAttribute(`aria-label`,yh),t.append(n,o,s);let c=[],l=1,u=null,d=null,f=null,p=()=>{for(let e of c){let t=!e.element.hidden;t&&!e.shown&&(e.seq=l++),e.shown=t}let o=null;d!==null&&!d.shown&&(o=d.element,d=null);let s=hh(c.filter(e=>e.shown));u=s[0]??null,t.dataset.waiting=String(s.length),t.classList.toggle(`has-open`,d!==null);for(let e of c)e===d?e.element.dataset.open=``:delete e.element.dataset.open;let f=u===null?``:bh(u.element);i.textContent!==f&&(i.textContent=f),r.setAttribute(`aria-label`,`${vh}${f}`);let p=gh(s.length-1);if(a.textContent!==p&&(a.textContent=p),n.hidden=u===null,o!==null&&u!==null){let t=e.activeElement;(t===null||t===e.body||o.contains(t))&&r.focus({preventScroll:!0})}},m=new MutationObserver(p);return r.addEventListener(`click`,()=>{u!==null&&(d=u,p(),d.element.tabIndex=-1,d.element.focus({preventScroll:!0}))}),s.addEventListener(`click`,()=>{d=null,p(),r.focus({preventScroll:!0})}),p(),{element:t,add(e,t){c.push({element:e,kind:t,seq:0,shown:!1}),o.append(e),m.observe(e,{attributes:!0,attributeFilter:[`hidden`],subtree:!0,childList:!0,characterData:!0}),p()},setIdle(e){f!==null&&f!==e&&f.remove(),f=e,e!==null&&e.parentElement!==t&&t.append(e)}}}var Sh=`Open event feed`;function Ch(e){return e<1?``:e===1?`1 more new entry is in the event feed.`:`${e.toLocaleString(`en-GB`)} more new entries are in the event feed.`}var wh=new Set([`collateralToppedUp`,`fined`,`staffMistake`]);function Th(e){return e.kind===void 0||!wh.has(e.kind)?!1:e.kind!==`staffMistake`||e.key.endsWith(`:1`)}function Eh(e,t){let n=e.filter(e=>!t.has(e.key)&&!Th(e)),r=n[0];if(r===void 0)return null;let i=Ch(n.length-1);return{heading:r.title,text:i===``?r.text:`${r.text} ${i}`}}function Dh(e,t,n){let r=e.createElement(`aside`);r.className=`feed-notice`,r.hidden=!0,r.setAttribute(`aria-labelledby`,`feed-notice-heading`);let i=e.createElement(`div`);i.setAttribute(`role`,`status`);let a=e.createElement(`h2`);a.id=`feed-notice-heading`;let o=e.createElement(`p`);i.append(a,o);let s=e.createElement(`button`);s.type=`button`,s.textContent=Sh;let c=e.createElement(`button`);c.type=`button`,c.textContent=`Got it`;let l=e.createElement(`div`);l.className=`actions`,l.append(s,c),r.append(i,l);let u=null,d=[],f=null,p=e=>{pf(f,e)&&(f=e,d=ff(e,t))},m=()=>{u=new Set(d.map(e=>e.key)),r.hidden=!0};return s.addEventListener(`click`,()=>{m(),n.openFeed()}),c.addEventListener(`click`,m),{element:r,update(e){if(u===null)return;if(e.bank.runEnd!==null){r.hidden=!0;return}p(e);let t=Eh(d,u);t===null?r.hidden=!0:(a.textContent!==t.heading&&(a.textContent=t.heading),o.textContent!==t.text&&(o.textContent=t.text),r.hidden=!1)},reset(e){p(e),m()}}}var Oh=`Playing at the 2D desk`;function kh(e){let t=e.createElement(`aside`);t.className=`switch-notice`,t.hidden=!0,t.setAttribute(`role`,`status`),t.setAttribute(`aria-labelledby`,`switch-notice-heading`);let n=e.createElement(`h2`);n.id=`switch-notice-heading`,n.textContent=Oh;let r=e.createElement(`p`),i=e.createElement(`button`);i.type=`button`,i.textContent=`Got it`,i.addEventListener(`click`,()=>{t.hidden=!0});let a=e.createElement(`div`);a.className=`actions`,a.append(i),t.append(n,r,a);let o=null;return{element:t,update(e){e!==o&&(o=e,r.textContent=e??``,t.hidden=e===null)}}}var Ah=`Skip tutorial`;function jh(e){let{tutorial:t}=e;if(!t.active||t.prompt===null||e.bank.runEnd!==null)return null;let n=t.prompt,r=ta[n],i=n===`welcome`?0:Xi.indexOf(n)+1;return{prompt:n,heading:r.heading,kicker:i===0?`Tutorial`:`Tutorial · step ${i} of ${Xi.length}`,body:r.body,closeLabel:r.station===null?`Start the tutorial`:`Show me`,station:r.station}}function Mh(e,t){let n=e.createElement(`aside`);n.className=`tutorial`,n.hidden=!0,n.setAttribute(`aria-labelledby`,`tutorial-heading`);let r=e.createElement(`p`);r.className=`kicker`;let i=e.createElement(`h2`);i.id=`tutorial-heading`;let a=e.createElement(`p`),o=e.createElement(`div`);o.setAttribute(`role`,`status`),o.append(r,i,a);let s=e.createElement(`button`);s.type=`button`;let c=e.createElement(`button`);c.type=`button`,c.textContent=Ah;let l=e.createElement(`div`);l.className=`actions`,l.append(s,c),n.append(o,l);let u=null,d=()=>{},f=()=>{};return s.addEventListener(`click`,()=>d()),c.addEventListener(`click`,()=>f()),{element:n,update(e){let o=jh(e),c=o?.prompt??null;if(c===u)return;if(u=c,n.hidden=o===null,o===null){d=()=>{},f=()=>{};return}r.textContent=o.kicker,i.textContent=o.heading,a.textContent=o.body,s.textContent=o.closeLabel;let l=t.command(`dismissTutorialPrompt`,{step:o.prompt}),p=t.command(`skipTutorial`,{});d=()=>{t.dispatch(l),o.station!==null&&t.openStation(o.station)},f=()=>t.dispatch(p)}}}var Nh=.2,Ph=.006;function Fh(e,t,n=48){let r=Math.hypot(e,t),i=Math.min(r,n),a=r===0?0:e/r*i,o=r===0?0:t/r*i,s=Nh*n;return r<=s?{move:{forward:0,strafe:0},speed:0,knobX:a,knobY:o}:{move:{forward:-t/r,strafe:e/r},speed:(i-s)/(n-s),knobX:a,knobY:o}}function Ih(e,t,n){return Math.hypot(e,t)<=10&&n<=500}function Lh(e){return e.navigator.maxTouchPoints>0||e.matchMedia(`(any-pointer: coarse)`).matches}var Rh=e=>e.pointerType!==`mouse`,zh=class{element;knob;hooks;controller=new AbortController;stickId=null;vector=Fh(0,0);drag=null;constructor(e,t,n){this.hooks=n;let r=this.controller.signal;this.element=e.createElement(`div`),this.element.className=`stick`,this.element.setAttribute(`role`,`group`),this.element.setAttribute(`aria-label`,`Walk stick`),this.knob=e.createElement(`div`),this.knob.className=`knob`,this.element.append(this.knob),this.element.hidden=!0;let i=this.element;i.addEventListener(`pointerdown`,e=>{if(this.stickId===null&&n.active()){e.preventDefault(),this.stickId=e.pointerId;try{i.setPointerCapture(e.pointerId)}catch{}this.steer(e)}},{signal:r}),i.addEventListener(`pointermove`,e=>{e.pointerId===this.stickId&&this.steer(e)},{signal:r});for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])i.addEventListener(e,e=>{e.pointerId===this.stickId&&this.releaseStick()},{signal:r});t.addEventListener(`pointerdown`,e=>{Rh(e)&&this.drag===null&&n.active()&&(this.drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,startAt:e.timeStamp,lastX:e.clientX,lastY:e.clientY,far:0})},{signal:r}),t.addEventListener(`pointermove`,e=>{let t=this.drag;if(t===null||e.pointerId!==t.id)return;let r=e.clientX-t.lastX,i=e.clientY-t.lastY;t.lastX=e.clientX,t.lastY=e.clientY,t.far=Math.max(t.far,Math.hypot(e.clientX-t.startX,e.clientY-t.startY)),n.active()&&(r!==0||i!==0)&&n.look(r,i)},{signal:r}),t.addEventListener(`pointerup`,e=>{let t=this.drag;if(t===null||e.pointerId!==t.id)return;this.drag=null;let r=Math.max(t.far,Math.hypot(e.clientX-t.startX,e.clientY-t.startY));n.active()&&Ih(r,0,e.timeStamp-t.startAt)&&n.tap(e.clientX,e.clientY)},{signal:r}),t.addEventListener(`pointercancel`,e=>{this.drag!==null&&e.pointerId===this.drag.id&&(this.drag=null)},{signal:r}),t.addEventListener(`touchend`,e=>{e.cancelable&&e.preventDefault()},{signal:r,passive:!1})}get walking(){return this.element.hidden?{move:{forward:0,strafe:0},speed:0}:this.vector}sync(){let e=this.hooks.active()&&!this.hooks.panelOpen();e||this.clear(),this.element.hidden===e&&(this.element.hidden=!e)}clear(){this.releaseStick(),this.drag=null}dispose(){this.controller.abort()}steer(e){let t=this.element.getBoundingClientRect();this.vector=Fh(e.clientX-(t.left+t.width/2),e.clientY-(t.top+t.height/2)),this.knob.style.transform=`translate(${this.vector.knobX}px, ${this.vector.knobY}px)`}releaseStick(){this.stickId=null,this.vector=Fh(0,0),this.knob.style.transform=``}},Bh=Object.freeze({y:0,yaw:0,pitch:0,roll:0}),Vh=.006,Hh=.7,Uh=Object.freeze({yaw:.03,pitch:.03,roll:.04}),Wh=1.5,Gh=Object.freeze({chargebackArrived:.4,chargebackLostByDefault:.6,runEnded:1});function Kh(e){return Gh[e.type]??0}var qh=Math.PI*2,Jh=e=>e>1e-9?e:0,Yh=class{phase=0;shaking=0;time=0;current=Bh;running=!0;get trauma(){return this.shaking}get offset(){return this.current}get moving(){return this.phase>0||this.shaking>0}setRunning(e){this.running=e,e||(this.phase=0,this.shaking=0,this.current=Bh)}shake(e,t=!1){this.running&&!t&&e>0&&(this.shaking=Math.min(1,this.shaking+e))}update(e,t,n){if(n){this.phase=0,this.shaking=0,this.current=Bh;return}this.phase=t>0?this.phase+t/Hh*Math.PI:0,this.time+=e,this.shaking=Jh(this.shaking-Wh*e/1e3);let{y:r,yaw:i,pitch:a,roll:o}=Bh;if(this.phase>0){let e=Math.sin(this.phase);r=-.03*e*e,o=Vh*e}if(this.shaking>0){let e=this.shaking*this.shaking,t=this.time/1e3;i=e*Uh.yaw*Math.sin(t*qh*23),a=e*Uh.pitch*Math.sin(t*qh*29+1),o+=e*Uh.roll*Math.sin(t*qh*17+2)}this.current=this.moving?{y:r,yaw:i,pitch:a,roll:o}:Bh}},Xh=Object.freeze([Object.freeze({resolutionScale:.5,shadows:!1,effects:!1}),Object.freeze({resolutionScale:.75,shadows:!1,effects:!1}),Object.freeze({resolutionScale:1,shadows:!1,effects:!1}),Object.freeze({resolutionScale:1,shadows:!0,effects:!1}),Object.freeze({resolutionScale:1,shadows:!0,effects:!0})]),Zh=Xh.length-1,Qh=Object.freeze({low:0,medium:2,high:Zh}),$h=1e4;function eg(e){if(e.length===0)return NaN;let t=[...e].sort((e,t)=>e-t),n=t.length>>1;return t.length%2==1?t[n]:(t[n-1]+t[n])/2}function tg(e,t){return Math.min(Number.isFinite(e)&&e>0?e:1,2)*t.resolutionScale}function ng(e){let t=e.resolutionScale===1?`full resolution`:`${Math.round(e.resolutionScale*100)}% resolution`;return e.shadows&&e.effects?`${t}, shadows and effects`:`${t}, ${e.shadows?`shadows`:`no shadows`}, ${e.effects?`effects`:`no effects`}`}var rg=e=>e===`auto`?Zh:Qh[e],ig=class{current;rung;samples=[];settling=3;quickMs=0;climbAfterMs=$h;climbed=!1;constructor(e){this.current=e,this.rung=rg(e)}get setting(){return this.current}get level(){return this.rung}get quality(){return Xh[this.rung]}setSetting(e){if(e===this.current)return!1;let t=this.rung;return this.current=e,this.rung=rg(e),this.climbAfterMs=$h,this.climbed=!1,this.restart(),this.rung!==t}sample(e){if(this.current!==`auto`||!(e>0&&e<=1e3))return!1;if(this.settling>0)return--this.settling,!1;if(this.samples.push(e),this.samples.length>30&&this.samples.shift(),this.samples.length<30)return!1;let t=eg(this.samples);return t>28?(this.quickMs=0,this.rung!==0&&(this.rung=Math.max(0,this.rung-(t>56?2:1)),this.climbed&&(this.climbAfterMs*=2),this.climbed=!1,this.restart(),!0)):!(t<=20)||this.rung===Zh?(this.quickMs=0,!1):(this.quickMs+=e,this.quickMs<this.climbAfterMs?!1:(this.rung+=1,this.climbed=!0,this.restart(),!0))}restart(){this.samples=[],this.settling=3,this.quickMs=0}},ag=1e3,og=1001,sg=1002,cg=1003,lg=1004,ug=1005,dg=1006,fg=1007,pg=1008,mg=1009,hg=1010,gg=1011,_g=1012,vg=1013,yg=1014,bg=1015,xg=1016,Sg=1017,Cg=1018,wg=1020,Tg=35902,Eg=35899,Dg=1021,Og=1022,kg=1023,Ag=1026,jg=1027,Mg=1028,Ng=1029,Pg=1030,Fg=1031,Ig=1033,Lg=33776,Rg=33777,zg=33778,Bg=33779,Vg=35840,Hg=35841,Ug=35842,Wg=35843,Gg=36196,Kg=37492,qg=37496,Jg=37488,Yg=37489,Xg=37490,Zg=37491,Qg=37808,$g=37809,e_=37810,t_=37811,n_=37812,r_=37813,i_=37814,a_=37815,o_=37816,s_=37817,c_=37818,l_=37819,u_=37820,d_=37821,f_=36492,p_=36494,m_=36495,h_=36283,g_=36284,__=36285,v_=36286,y_=2300,b_=2301,x_=2302,S_=2303,C_=2400,w_=2401,T_=2402,E_=3200,D_=`srgb`,O_=`srgb-linear`,k_=`linear`,A_=`srgb`,j_=7680,M_=35044,N_=2e3;function P_(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function F_(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function I_(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function L_(){let e=I_(`canvas`);return e.style.display=`block`,e}var R_={};function z_(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function B_(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function Y(...e){e=B_(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function X(...e){e=B_(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function V_(...e){let t=e.join(` `);t in R_||(R_[t]=!0,Y(...e))}function H_(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var U_={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},W_=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},G_=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),K_=Math.PI/180,q_=180/Math.PI;function J_(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(G_[e&255]+G_[e>>8&255]+G_[e>>16&255]+G_[e>>24&255]+`-`+G_[t&255]+G_[t>>8&255]+`-`+G_[t>>16&15|64]+G_[t>>24&255]+`-`+G_[n&63|128]+G_[n>>8&255]+`-`+G_[n>>16&255]+G_[n>>24&255]+G_[r&255]+G_[r>>8&255]+G_[r>>16&255]+G_[r>>24&255]).toLowerCase()}function Y_(e,t,n){return Math.max(t,Math.min(n,e))}function X_(e,t){return(e%t+t)%t}function Z_(e,t,n){return(1-n)*e+n*t}function Q_(e){return 2**Math.floor(Math.log(e)/Math.LN2)}function $_(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function e1(e,t){if(t.constructor===Float32Array)return e;let n=$_(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function t1(e,t){if(t.constructor===Float32Array)return e;let n=$_(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var n1=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Y_(this.x,e.x,t.x),this.y=Y_(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=Y_(this.x,e,t),this.y=Y_(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Y_(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(Y_(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},r1=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:Y(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Y_(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},Z=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(a1.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(a1.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Y_(this.x,e.x,t.x),this.y=Y_(this.y,e.y,t.y),this.z=Y_(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=Y_(this.x,e,t),this.y=Y_(this.y,e,t),this.z=Y_(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Y_(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return i1.copy(this).projectOnVector(e),this.sub(i1)}reflect(e){return this.sub(i1.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(Y_(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},i1=new Z,a1=new r1,Q=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return V_(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(o1.makeScale(e,t)),this}rotate(e){return V_(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(o1.makeRotation(-e)),this}translate(e,t){return V_(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(o1.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},o1=new Q,s1=new Q().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),c1=new Q().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function l1(){let e={enabled:!0,workingColorSpace:O_,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=d1(e.r),e.g=d1(e.g),e.b=d1(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=f1(e.r),e.g=f1(e.g),e.b=f1(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?k_:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[O_]:{primaries:t,whitePoint:r,transfer:k_,toXYZ:s1,fromXYZ:c1,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:D_},outputColorSpaceConfig:{drawingBufferColorSpace:D_}},[D_]:{primaries:t,whitePoint:r,transfer:A_,toXYZ:s1,fromXYZ:c1,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:D_}}}),e}var u1=l1();function d1(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function f1(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var p1,m1=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{p1===void 0&&(p1=I_(`canvas`)),p1.width=e.width,p1.height=e.height;let t=p1.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=p1}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=I_(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=d1(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(d1(t[e]/255)*255):t[e]=d1(t[e]);return{data:t,width:e.width,height:e.height}}return Y(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},h1=0,g1=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:h1++}),this.uuid=J_(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(_1(r[t].image)):e.push(_1(r[t]))}else e=_1(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function _1(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?m1.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(Y(`Texture: Unable to serialize Texture.`),{})}var v1=0,y1=new Z,b1=class e extends W_{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=og,i=og,a=dg,o=pg,s=kg,c=mg,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:v1++}),this.uuid=J_(),this.name=``,this.source=new g1(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new n1(0,0),this.repeat=new n1(1,1),this.center=new n1(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Q,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(y1).x}get height(){return this.source.getSize(y1).y}get depth(){return this.source.getSize(y1).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){Y(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?Y(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case ag:e.x-=Math.floor(e.x);break;case og:e.x=e.x<0?0:1;break;case sg:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case ag:e.y-=Math.floor(e.y);break;case og:e.y=e.y<0?0:1;break;case sg:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};b1.DEFAULT_IMAGE=null,b1.DEFAULT_MAPPING=300,b1.DEFAULT_ANISOTROPY=1;var x1=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,r=.707106781,i=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(n=.707106781,r=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Y_(this.x,e.x,t.x),this.y=Y_(this.y,e.y,t.y),this.z=Y_(this.z,e.z,t.z),this.w=Y_(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=Y_(this.x,e,t),this.y=Y_(this.y,e,t),this.z=Y_(this.z,e,t),this.w=Y_(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Y_(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},S1=class extends W_{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:dg,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new x1(0,0,e,t),this.scissorTest=!1,this.viewport=new x1(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new b1({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:dg,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=n,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new g1(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},C1=class extends S1{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},w1=class extends b1{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=cg,this.minFilter=cg,this.wrapR=og,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},T1=class extends b1{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=cg,this.minFilter=cg,this.wrapR=og,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},E1=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/D1.setFromMatrixColumn(e,0).length(),i=1/D1.setFromMatrixColumn(e,1).length(),a=1/D1.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(k1,e,A1)}lookAt(e,t,n){let r=this.elements;return N1.subVectors(e,t),N1.lengthSq()===0&&(N1.z=1),N1.normalize(),j1.crossVectors(n,N1),j1.lengthSq()===0&&(Math.abs(n.z)===1?N1.x+=1e-4:N1.z+=1e-4,N1.normalize(),j1.crossVectors(n,N1)),j1.normalize(),M1.crossVectors(N1,j1),r[0]=j1.x,r[4]=M1.x,r[8]=N1.x,r[1]=j1.y,r[5]=M1.y,r[9]=N1.y,r[2]=j1.z,r[6]=M1.z,r[10]=N1.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],M=r[14],N=r[3],P=r[7],ee=r[11],F=r[15];return i[0]=a*x+o*T+s*k+c*N,i[4]=a*S+o*E+s*A+c*P,i[8]=a*C+o*D+s*j+c*ee,i[12]=a*w+o*O+s*M+c*F,i[1]=l*x+u*T+d*k+f*N,i[5]=l*S+u*E+d*A+f*P,i[9]=l*C+u*D+d*j+f*ee,i[13]=l*w+u*O+d*M+f*F,i[2]=p*x+m*T+h*k+g*N,i[6]=p*S+m*E+h*A+g*P,i[10]=p*C+m*D+h*j+g*ee,i[14]=p*w+m*O+h*M+g*F,i[3]=_*x+v*T+y*k+b*N,i[7]=_*S+v*E+y*A+b*P,i[11]=_*C+v*D+y*j+b*ee,i[15]=_*w+v*O+y*M+b*F,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=D1.set(r[0],r[1],r[2]).length(),o=D1.set(r[4],r[5],r[6]).length(),s=D1.set(r[8],r[9],r[10]).length();i<0&&(a=-a),O1.copy(this);let c=1/a,l=1/o,u=1/s;return O1.elements[0]*=c,O1.elements[1]*=c,O1.elements[2]*=c,O1.elements[4]*=l,O1.elements[5]*=l,O1.elements[6]*=l,O1.elements[8]*=u,O1.elements[9]*=u,O1.elements[10]*=u,t.setFromRotationMatrix(O1),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=N_,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=N_,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},D1=new Z,O1=new E1,k1=new Z(0,0,0),A1=new Z(1,1,1),j1=new Z,M1=new Z,N1=new Z,P1=new E1,F1=new r1,I1=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(Y_(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-Y_(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(Y_(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-Y_(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(Y_(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-Y_(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:Y(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return P1.makeRotationFromQuaternion(e),this.setFromRotationMatrix(P1,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return F1.setFromEuler(this),this.setFromQuaternion(F1,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};I1.DEFAULT_ORDER=`XYZ`;var L1=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},R1=0,z1=new Z,B1=new r1,V1=new E1,H1=new Z,U1=new Z,W1=new Z,G1=new r1,K1=new Z(1,0,0),q1=new Z(0,1,0),J1=new Z(0,0,1),Y1={type:`added`},X1={type:`removed`},Z1={type:`childadded`,child:null},Q1={type:`childremoved`,child:null},$1=class e extends W_{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:R1++}),this.uuid=J_(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new Z,n=new I1,r=new r1,i=new Z(1,1,1);function a(){r.setFromEuler(n,!1)}function o(){n.setFromQuaternion(r,void 0,!1)}n._onChange(a),r._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new E1},normalMatrix:{value:new Q}}),this.matrix=new E1,this.matrixWorld=new E1,this.matrixAutoUpdate=e.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new L1,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return B1.setFromAxisAngle(e,t),this.quaternion.multiply(B1),this}rotateOnWorldAxis(e,t){return B1.setFromAxisAngle(e,t),this.quaternion.premultiply(B1),this}rotateX(e){return this.rotateOnAxis(K1,e)}rotateY(e){return this.rotateOnAxis(q1,e)}rotateZ(e){return this.rotateOnAxis(J1,e)}translateOnAxis(e,t){return z1.copy(e).applyQuaternion(this.quaternion),this.position.add(z1.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(K1,e)}translateY(e){return this.translateOnAxis(q1,e)}translateZ(e){return this.translateOnAxis(J1,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(V1.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?H1.copy(e):H1.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),U1.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?V1.lookAt(U1,H1,this.up):V1.lookAt(H1,U1,this.up),this.quaternion.setFromRotationMatrix(V1),r&&(V1.extractRotation(r.matrixWorld),B1.setFromRotationMatrix(V1),this.quaternion.premultiply(B1.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(X(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Y1),Z1.child=e,this.dispatchEvent(Z1),Z1.child=null):X(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(X1),Q1.child=e,this.dispatchEvent(Q1),Q1.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),V1.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),V1.multiply(e.parent.matrixWorld)),e.applyMatrix4(V1),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Y1),Z1.child=e,this.dispatchEvent(Z1),Z1.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(U1,e,W1),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(U1,G1,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}};$1.DEFAULT_UP=new Z(0,1,0),$1.DEFAULT_MATRIX_AUTO_UPDATE=!0,$1.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var e0=class extends $1{constructor(){super(),this.isGroup=!0,this.type=`Group`}},t0={type:`move`},n0=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new e0,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new e0,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new Z,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new Z),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new e0,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new Z,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new Z,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n),i!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,n),r===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(t0)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new e0;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},r0={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},i0={h:0,s:0,l:0},a0={h:0,s:0,l:0};function o0(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var s0=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=D_){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,u1.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=u1.workingColorSpace){return this.r=e,this.g=t,this.b=n,u1.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=u1.workingColorSpace){if(e=X_(e,1),t=Y_(t,0,1),n=Y_(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=o0(i,r,e+1/3),this.g=o0(i,r,e),this.b=o0(i,r,e-1/3)}return u1.colorSpaceToWorking(this,r),this}setStyle(e,t=D_){function n(t){t!==void 0&&parseFloat(t)<1&&Y(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:Y(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);Y(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=D_){let n=r0[e.toLowerCase()];return n===void 0?Y(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=d1(e.r),this.g=d1(e.g),this.b=d1(e.b),this}copyLinearToSRGB(e){return this.r=f1(e.r),this.g=f1(e.g),this.b=f1(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=D_){return u1.workingToColorSpace(c0.copy(this),e),Math.round(Y_(c0.r*255,0,255))*65536+Math.round(Y_(c0.g*255,0,255))*256+Math.round(Y_(c0.b*255,0,255))}getHexString(e=D_){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=u1.workingColorSpace){u1.workingToColorSpace(c0.copy(this),t);let n=c0.r,r=c0.g,i=c0.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)s=0,c=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=u1.workingColorSpace){return u1.workingToColorSpace(c0.copy(this),t),e.r=c0.r,e.g=c0.g,e.b=c0.b,e}getStyle(e=D_){u1.workingToColorSpace(c0.copy(this),e);let t=c0.r,n=c0.g,r=c0.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(i0),this.setHSL(i0.h+e,i0.s+t,i0.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(i0),e.getHSL(a0);let n=Z_(i0.h,a0.h,t),r=Z_(i0.s,a0.s,t),i=Z_(i0.l,a0.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},c0=new s0;s0.NAMES=r0;var l0=class e{constructor(e,t=1,n=1e3){this.isFog=!0,this.name=``,this.color=new s0(e),this.near=t,this.far=n}clone(){return new e(this.color,this.near,this.far)}toJSON(){return{type:`Fog`,name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},u0=class extends $1{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new I1,this.environmentIntensity=1,this.environmentRotation=new I1,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},d0=new Z,f0=new Z,p0=new Z,m0=new Z,h0=new Z,g0=new Z,_0=new Z,v0=new Z,y0=new Z,b0=new Z,x0=new x1,S0=new x1,C0=new x1,w0=class e{constructor(e=new Z,t=new Z,n=new Z){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),d0.subVectors(e,t),r.cross(d0);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){d0.subVectors(r,t),f0.subVectors(n,t),p0.subVectors(e,t);let a=d0.dot(d0),o=d0.dot(f0),s=d0.dot(p0),c=f0.dot(f0),l=f0.dot(p0),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,m0)!==null&&m0.x>=0&&m0.y>=0&&m0.x+m0.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,m0)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,m0.x),s.addScaledVector(a,m0.y),s.addScaledVector(o,m0.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return x0.setScalar(0),S0.setScalar(0),C0.setScalar(0),x0.fromBufferAttribute(e,t),S0.fromBufferAttribute(e,n),C0.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(x0,i.x),a.addScaledVector(S0,i.y),a.addScaledVector(C0,i.z),a}static isFrontFacing(e,t,n,r){return d0.subVectors(n,t),f0.subVectors(e,t),d0.cross(f0).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return d0.subVectors(this.c,this.b),f0.subVectors(this.a,this.b),d0.cross(f0).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;h0.subVectors(r,n),g0.subVectors(i,n),v0.subVectors(e,n);let s=h0.dot(v0),c=g0.dot(v0);if(s<=0&&c<=0)return t.copy(n);y0.subVectors(e,r);let l=h0.dot(y0),u=g0.dot(y0);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(h0,a);b0.subVectors(e,i);let f=h0.dot(b0),p=g0.dot(b0);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(g0,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return _0.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(_0,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(h0,a).addScaledVector(g0,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},T0=class{constructor(e=new Z(1/0,1/0,1/0),t=new Z(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(D0.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(D0.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=D0.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,D0):D0.fromBufferAttribute(r,t),D0.applyMatrix4(e.matrixWorld),this.expandByPoint(D0);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),O0.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),O0.copy(e.boundingBox)),O0.applyMatrix4(e.matrixWorld),this.union(O0)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,D0),D0.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(F0),I0.subVectors(this.max,F0),k0.subVectors(e.a,F0),A0.subVectors(e.b,F0),j0.subVectors(e.c,F0),M0.subVectors(A0,k0),N0.subVectors(j0,A0),P0.subVectors(k0,j0);let t=[0,-M0.z,M0.y,0,-N0.z,N0.y,0,-P0.z,P0.y,M0.z,0,-M0.x,N0.z,0,-N0.x,P0.z,0,-P0.x,-M0.y,M0.x,0,-N0.y,N0.x,0,-P0.y,P0.x,0];return!z0(t,k0,A0,j0,I0)||(t=[1,0,0,0,1,0,0,0,1],!z0(t,k0,A0,j0,I0))?!1:(L0.crossVectors(M0,N0),t=[L0.x,L0.y,L0.z],z0(t,k0,A0,j0,I0))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,D0).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(D0).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(E0[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),E0[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),E0[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),E0[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),E0[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),E0[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),E0[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),E0[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(E0)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},E0=[new Z,new Z,new Z,new Z,new Z,new Z,new Z,new Z],D0=new Z,O0=new T0,k0=new Z,A0=new Z,j0=new Z,M0=new Z,N0=new Z,P0=new Z,F0=new Z,I0=new Z,L0=new Z,R0=new Z;function z0(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){R0.fromArray(e,a);let o=i.x*Math.abs(R0.x)+i.y*Math.abs(R0.y)+i.z*Math.abs(R0.z),s=t.dot(R0),c=n.dot(R0),l=r.dot(R0);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var B0=new Z,V0=new n1,H0=0,U0=class extends W_{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:H0++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=M_,this.updateRanges=[],this.gpuType=bg,this.version=0,this._normalizationScale=e===void 0?void 0:$_(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)V0.fromBufferAttribute(this,t),V0.applyMatrix3(e),this.setXY(t,V0.x,V0.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)B0.fromBufferAttribute(this,t),B0.applyMatrix3(e),this.setXYZ(t,B0.x,B0.y,B0.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)B0.fromBufferAttribute(this,t),B0.applyMatrix4(e),this.setXYZ(t,B0.x,B0.y,B0.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)B0.fromBufferAttribute(this,t),B0.applyNormalMatrix(e),this.setXYZ(t,B0.x,B0.y,B0.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)B0.fromBufferAttribute(this,t),B0.transformDirection(e),this.setXYZ(t,B0.x,B0.y,B0.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?e1(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?t1(e,this.array):Math.round(e*t)}},W0=class extends U0{constructor(e,t,n){super(new Uint16Array(e),t,n)}},G0=class extends U0{constructor(e,t,n){super(new Uint32Array(e),t,n)}},K0=class extends U0{constructor(e,t,n){super(new Float32Array(e),t,n)}},q0=new T0,J0=new Z,Y0=new Z,X0=class{constructor(e=new Z,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?q0.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;J0.subVectors(e,this.center);let t=J0.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(J0,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Y0.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(J0.copy(e.center).add(Y0)),this.expandByPoint(J0.copy(e.center).sub(Y0))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},Z0=0,Q0=new E1,$0=new $1,ev=new Z,tv=new T0,nv=new T0,rv=new Z,iv=class e extends W_{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Z0++}),this.uuid=J_(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(P_(e)?G0:W0)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new Q().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Q0.makeRotationFromQuaternion(e),this.applyMatrix4(Q0),this}rotateX(e){return Q0.makeRotationX(e),this.applyMatrix4(Q0),this}rotateY(e){return Q0.makeRotationY(e),this.applyMatrix4(Q0),this}rotateZ(e){return Q0.makeRotationZ(e),this.applyMatrix4(Q0),this}translate(e,t,n){return Q0.makeTranslation(e,t,n),this.applyMatrix4(Q0),this}scale(e,t,n){return Q0.makeScale(e,t,n),this.applyMatrix4(Q0),this}lookAt(e){return $0.lookAt(e),$0.updateMatrix(),this.applyMatrix4($0.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ev).negate(),this.translate(ev.x,ev.y,ev.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new K0(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&Y(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new T0);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)X(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new Z(-1/0,-1/0,-1/0),new Z(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];tv.setFromBufferAttribute(n),this.morphTargetsRelative?(rv.addVectors(this.boundingBox.min,tv.min),this.boundingBox.expandByPoint(rv),rv.addVectors(this.boundingBox.max,tv.max),this.boundingBox.expandByPoint(rv)):(this.boundingBox.expandByPoint(tv.min),this.boundingBox.expandByPoint(tv.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&X(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new X0);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)X(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new Z,1/0);else if(e){let n=this.boundingSphere.center;if(tv.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];nv.setFromBufferAttribute(n),this.morphTargetsRelative?(rv.addVectors(tv.min,nv.min),tv.expandByPoint(rv),rv.addVectors(tv.max,nv.max),tv.expandByPoint(rv)):(tv.expandByPoint(nv.min),tv.expandByPoint(nv.max))}tv.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)rv.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(rv));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)rv.fromBufferAttribute(a,t),o&&(ev.fromBufferAttribute(e,t),rv.add(ev)),r=Math.max(r,n.distanceToSquared(rv))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&X(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){X(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new U0(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new Z,s[e]=new Z;let l=new Z,u=new Z,d=new Z,f=new n1,p=new n1,m=new n1,h=new Z,g=new Z;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new Z,b=new Z,x=new Z,S=new Z;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new U0(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new Z,i=new Z,a=new Z,o=new Z,s=new Z,c=new Z,l=new Z,u=new Z;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)rv.fromBufferAttribute(e,t),rv.normalize(),e.setXYZ(t,rv.x,rv.y,rv.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new U0(a,r,i)}if(this.index===null)return Y(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},av=new Z,ov=new Z,sv=new Q,cv=class{constructor(e=new Z(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=av.subVectors(n,t).cross(ov.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(av),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||sv.getNormalMatrix(e),r=this.coplanarPoint(av).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},lv=0,uv=class extends W_{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:lv++}),this.uuid=J_(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new s0(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=j_,this.stencilZFail=j_,this.stencilZPass=j_,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){Y(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?Y(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new s0().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new cv().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new n1().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new n1().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},dv=new Z,fv=new Z,pv=new Z,mv=new Z,hv=class{constructor(e=new Z,t=new Z(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,dv)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=dv.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(dv.copy(this.origin).addScaledVector(this.direction,t),dv.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){fv.copy(e).add(t).multiplyScalar(.5),pv.copy(t).sub(e).normalize(),mv.copy(this.origin).sub(fv);let i=e.distanceTo(t)*.5,a=-this.direction.dot(pv),o=mv.dot(this.direction),s=-mv.dot(pv),c=mv.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(fv).addScaledVector(pv,d),f}intersectSphere(e,t){if(e.radius<0)return null;dv.subVectors(e.center,this.origin);let n=dv.dot(this.direction),r=dv.dot(dv)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,dv)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,j,M,N;if(y>=b&&y>=x?(w=s,D=u,A=p,N=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,j=_,M=v):(S=l,C=c,T=f,E=d,O=h,k=m,j=v,M=_)):b>=x?(w=c,D=d,A=m,N=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,j=v,M=g):(S=s,C=l,T=u,E=f,O=p,k=h,j=g,M=v)):(w=l,D=f,A=h,N=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,j=g,M=_):(S=c,C=s,T=d,E=u,O=m,k=p,j=_,M=g)),w===0)return null;let P=S/w,ee=C/w,F=1/w,I=T-P*D,te=E-ee*D,ne=O-P*A,re=k-ee*A,ie=j-P*N,ae=M-ee*N,oe=ie*re-ae*ne,se=I*ae-te*ie,ce=ne*te-re*I;if(r){if(oe<0||se<0||ce<0)return null}else if((oe<0||se<0||ce<0)&&(oe>0||se>0||ce>0))return null;let le=oe+se+ce;if(le===0)return null;let ue=F*(oe*D+se*A+ce*N);return(le>0?ue<0:ue>0)?null:this.at(ue/le,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},gv=class extends uv{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new s0(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new I1,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},_v=new E1,vv=new hv,yv=new X0,bv=new Z,xv=new Z,Sv=new Z,Cv=new Z,wv=new Z,Tv=new Z,Ev=new Z,Dv=new Z,Ov=class extends $1{constructor(e=new iv,t=new gv){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){let n=this.geometry,r=n.attributes.position,i=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(i&&o){Tv.set(0,0,0);for(let n=0,r=i.length;n<r;n++){let r=o[n],s=i[n];r!==0&&(wv.fromBufferAttribute(s,e),a?Tv.addScaledVector(wv,r):Tv.addScaledVector(wv.sub(t),r))}t.add(Tv)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),yv.copy(n.boundingSphere),yv.applyMatrix4(i),vv.copy(e.ray).recast(e.near),yv.containsPoint(vv.origin)===!1&&(vv.intersectSphere(yv,bv)===null||vv.origin.distanceToSquared(bv)>(e.far-e.near)**2)||(_v.copy(i).invert(),vv.copy(e.ray).applyMatrix4(_v),(n.boundingBox===null||vv.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,vv)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);r=Av(this,p,e,n,c,l,u,a,d,f),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);r=Av(this,a,e,n,c,l,u,i,s,f),r&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;r=Av(this,p,e,n,c,l,u,a,s,d),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;r=Av(this,a,e,n,c,l,u,i,o,d),r&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function kv(e,t,n,r,i,a,o,s){let c;if(c=t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s),c===null)return null;Dv.copy(s),Dv.applyMatrix4(e.matrixWorld);let l=n.ray.origin.distanceTo(Dv);return l<n.near||l>n.far?null:{distance:l,point:Dv.clone(),object:e}}function Av(e,t,n,r,i,a,o,s,c,l){e.getVertexPosition(s,xv),e.getVertexPosition(c,Sv),e.getVertexPosition(l,Cv);let u=kv(e,t,n,r,xv,Sv,Cv,Ev);if(u){let e=new Z;w0.getBarycoord(Ev,xv,Sv,Cv,e),i&&(u.uv=w0.getInterpolatedAttribute(i,s,c,l,e,new n1)),a&&(u.uv1=w0.getInterpolatedAttribute(a,s,c,l,e,new n1)),o&&(u.normal=w0.getInterpolatedAttribute(o,s,c,l,e,new Z),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let t={a:s,b:c,c:l,normal:new Z,materialIndex:0};w0.getNormal(xv,Sv,Cv,t.normal),u.face=t,u.barycoord=e}return u}var jv=class extends b1{constructor(e=null,t=1,n=1,r,i,a,o,s,c=cg,l=cg,u,d){super(null,a,o,s,c,l,r,i,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},Mv=new X0,Nv=new n1(.5,.5),Pv=new Z,Fv=class{constructor(e=new cv,t=new cv,n=new cv,r=new cv,i=new cv,a=new cv){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=N_,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Mv.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Mv.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Mv)}intersectsSprite(e){return Mv.center.set(0,0,0),Mv.radius=.7071067811865476+Nv.distanceTo(e.center),Mv.applyMatrix4(e.matrixWorld),this.intersectsSphere(Mv)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(Pv.x=r.normal.x>0?e.max.x:e.min.x,Pv.y=r.normal.y>0?e.max.y:e.min.y,Pv.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(Pv)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Iv=new E1,Lv=class e{constructor(){this.coordinateSystem=N_,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];Iv.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new Fv),n[e].setFromProjectionMatrix(Iv,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new Fv),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},Rv=class extends b1{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},zv=class extends b1{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},Bv=class extends b1{constructor(e,t,n=yg,r,i,a,o=cg,s=cg,c,l=Ag,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new g1(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},Vv=class extends Bv{constructor(e,t=yg,n=301,r,i,a=cg,o=cg,s,c=Ag){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},Hv=class extends b1{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Uv=class e extends iv{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new K0(c,3)),this.setAttribute(`normal`,new K0(l,3)),this.setAttribute(`uv`,new K0(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new Z;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Wv=class e extends iv{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;_(),a===!1&&(e>0&&v(!0),t>0&&v(!1)),this.setIndex(l),this.setAttribute(`position`,new K0(u,3)),this.setAttribute(`normal`,new K0(d,3)),this.setAttribute(`uv`,new K0(f,2));function _(){let a=new Z,_=new Z,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v}function v(n){let i=p,a=new n1,m=new Z,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Gv=class e extends iv{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new K0(p,3)),this.setAttribute(`normal`,new K0(m,3)),this.setAttribute(`uv`,new K0(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},Kv=class e extends iv{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new Z,d=new Z,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new K0(p,3)),this.setAttribute(`normal`,new K0(m,3)),this.setAttribute(`uv`,new K0(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};function qv(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(Yv(i))i.isRenderTargetTexture?(Y(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(Yv(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function Jv(e){let t={};for(let n=0;n<e.length;n++){let r=qv(e[n]);for(let e in r)t[e]=r[e]}return t}function Yv(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function Xv(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function Zv(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:u1.workingColorSpace}var Qv={clone:qv,merge:Jv},$v=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,ey=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,ty=class extends uv{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=$v,this.fragmentShader=ey,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=qv(e.uniforms),this.uniformsGroups=Xv(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new s0().setHex(r.value);break;case`v2`:this.uniforms[n].value=new n1().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new Z().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new x1().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new Q().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new E1().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},ny=class extends ty{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},ry=class extends uv{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new s0(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new s0(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new n1(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new I1,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},iy=class extends uv{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=E_,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},ay=class extends uv{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function oy(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function sy(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var cy=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],i=t[n-1],i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},ly=class extends cy{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:C_,endingEnd:C_}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case w_:i=e,o=2*t-n;break;case T_:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case w_:a=e,s=2*n-t;break;case T_:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},uy=class extends cy{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},dy=class extends cy{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},fy=class extends cy{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=hy(n,t,g,y,r);i[p]=py(x,o,_,b,m)}return i}};function py(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function my(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function hy(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=py(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=my(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var gy=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=oy(t,this.TimeBufferType),this.values=oy(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:oy(e.times,Array),values:oy(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),sy(e.settings)&&(n.settings={inTangents:oy(e.settings.inTangents,Array),outTangents:oy(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new dy(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new uy(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new ly(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new fy(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case y_:t=this.InterpolantFactoryMethodDiscrete;break;case b_:t=this.InterpolantFactoryMethodLinear;break;case x_:t=this.InterpolantFactoryMethodSmooth;break;case S_:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return Y(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return y_;case this.InterpolantFactoryMethodLinear:return b_;case this.InterpolantFactoryMethodSmooth:return x_;case this.InterpolantFactoryMethodBezier:return S_}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;sy(this.settings)&&(_y(this.settings.inTangents,e),_y(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;sy(this.settings)&&(vy(this.settings.inTangents,e),vy(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(X(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(X(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){X(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){X(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&F_(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){X(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===x_,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,sy(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function _y(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function vy(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}gy.prototype.ValueTypeName=``,gy.prototype.TimeBufferType=Float32Array,gy.prototype.ValueBufferType=Float32Array,gy.prototype.DefaultInterpolation=b_;var yy=class extends gy{constructor(e,t,n){super(e,t,n)}};yy.prototype.ValueTypeName=`bool`,yy.prototype.ValueBufferType=Array,yy.prototype.DefaultInterpolation=y_,yy.prototype.InterpolantFactoryMethodLinear=void 0,yy.prototype.InterpolantFactoryMethodSmooth=void 0;var by=class extends gy{constructor(e,t,n,r){super(e,t,n,r)}};by.prototype.ValueTypeName=`color`;var xy=class extends gy{constructor(e,t,n,r){super(e,t,n,r)}};xy.prototype.ValueTypeName=`number`;var Sy=class extends cy{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)r1.slerpFlat(i,0,a,c-o,a,c,s);return i}},Cy=class extends gy{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new Sy(this.times,this.values,this.getValueSize(),e)}};Cy.prototype.ValueTypeName=`quaternion`,Cy.prototype.InterpolantFactoryMethodSmooth=void 0;var wy=class extends gy{constructor(e,t,n){super(e,t,n)}};wy.prototype.ValueTypeName=`string`,wy.prototype.ValueBufferType=Array,wy.prototype.DefaultInterpolation=y_,wy.prototype.InterpolantFactoryMethodLinear=void 0,wy.prototype.InterpolantFactoryMethodSmooth=void 0;var Ty=class extends gy{constructor(e,t,n,r){super(e,t,n,r)}};Ty.prototype.ValueTypeName=`vector`;var Ey=class extends $1{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new s0(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Dy=class extends Ey{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy($1.DEFAULT_UP),this.updateMatrix(),this.groundColor=new s0(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},Oy=new E1,ky=new Z,Ay=new Z,jy=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new n1(512,512),this.mapType=mg,this.map=null,this.mapPass=null,this.matrix=new E1,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Fv,this._frameExtents=new n1(1,1),this._viewportCount=1,this._viewports=[new x1(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;ky.setFromMatrixPosition(e.matrixWorld),t.position.copy(ky),Ay.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Ay),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){Oy.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Oy,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(Oy)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},My=new Z,Ny=new r1,Py=new Z,Fy=class extends $1{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new E1,this.projectionMatrix=new E1,this.projectionMatrixInverse=new E1,this.coordinateSystem=N_,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(My,Ny,Py),Py.x===1&&Py.y===1&&Py.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(My,Ny,Py.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(My,Ny,Py),Py.x===1&&Py.y===1&&Py.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(My,Ny,Py.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},Iy=new Z,Ly=new n1,Ry=new n1,zy=class extends Fy{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=q_*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(K_*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return q_*2*Math.atan(Math.tan(K_*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Iy.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Iy.x,Iy.y).multiplyScalar(-e/Iy.z),Iy.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Iy.x,Iy.y).multiplyScalar(-e/Iy.z)}getViewSize(e,t){return this.getViewBounds(e,Ly,Ry),t.subVectors(Ry,Ly)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(K_*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},By=class extends jy{constructor(){super(new zy(90,1,.5,500)),this.isPointLightShadow=!0}},Vy=class extends Ey{constructor(e,t,n=0,r=2){super(e,t),this.isPointLight=!0,this.type=`PointLight`,this.distance=n,this.decay=r,this.shadow=new By}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},Hy=class extends Fy{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Uy=class extends Ey{constructor(e,t){super(e,t),this.isAmbientLight=!0,this.type=`AmbientLight`}},Wy=-90,Gy=1,Ky=class extends $1{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new zy(Wy,Gy,e,t);r.layers=this.layers,this.add(r);let i=new zy(Wy,Gy,e,t);i.layers=this.layers,this.add(i);let a=new zy(Wy,Gy,e,t);a.layers=this.layers,this.add(a);let o=new zy(Wy,Gy,e,t);o.layers=this.layers,this.add(o);let s=new zy(Wy,Gy,e,t);s.layers=this.layers,this.add(s);let c=new zy(Wy,Gy,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},qy=class extends zy{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},Jy=`\\[\\]\\.:\\/`,Yy=RegExp(`[\\[\\]\\.:\\/]`,`g`),Xy=`[^\\[\\]\\.:\\/]`,Zy=`[^`+Jy.replace(`\\.`,``)+`]`,Qy=`((?:WC+[\\/:])*)`.replace(`WC`,Xy),$y=`(WCOD+)?`.replace(`WCOD`,Zy),e2=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,Xy),t2=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,Xy),n2=RegExp(`^`+Qy+$y+e2+t2+`$`),r2=[`material`,`materials`,`bones`,`map`],i2=class{constructor(e,t,n){let r=n||a2.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},a2=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(Yy,``)}static parseTrackName(e){let t=n2.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);r2.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Y(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){X(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){X(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){X(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){X(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){X(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){X(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){X(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){X(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){X(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){X(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};a2.Composite=i2,a2.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},a2.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},a2.prototype.GetterByBindingType=[a2.prototype._getValue_direct,a2.prototype._getValue_array,a2.prototype._getValue_arrayElement,a2.prototype._getValue_toArray],a2.prototype.SetterByBindingTypeAndVersioning=[[a2.prototype._setValue_direct,a2.prototype._setValue_direct_setNeedsUpdate,a2.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[a2.prototype._setValue_array,a2.prototype._setValue_array_setNeedsUpdate,a2.prototype._setValue_array_setMatrixWorldNeedsUpdate],[a2.prototype._setValue_arrayElement,a2.prototype._setValue_arrayElement_setNeedsUpdate,a2.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[a2.prototype._setValue_fromArray,a2.prototype._setValue_fromArray_setNeedsUpdate,a2.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var o2=new E1,s2=class{constructor(e,t,n=0,r=1/0){this.ray=new hv(e,t),this.near=n,this.far=r,this.camera=null,this.layers=new L1,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):X(`Raycaster: Unsupported camera type: `+t.type)}setFromXRController(e){return o2.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(o2),this}intersectObject(e,t=!0,n=[]){return l2(e,this,n,t),n.sort(c2),n}intersectObjects(e,t=!0,n=[]){for(let r=0,i=e.length;r<i;r++)l2(e[r],this,n,t);return n.sort(c2),n}};function c2(e,t){return e.distance-t.distance}function l2(e,t,n,r){let i=!0;if(e.layers.test(t.layers)&&e.raycast(t,n)===!1&&(i=!1),i===!0&&r===!0){let r=e.children;for(let e=0,i=r.length;e<i;e++)l2(r[e],t,n,!0)}}(class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}});function u2(e,t,n,r){let i=d2(r);switch(n){case Dg:return e*t;case Mg:case Ng:return e*t/i.components*i.byteLength;case Pg:case Fg:return e*t*2/i.components*i.byteLength;case Og:return e*t*3/i.components*i.byteLength;case kg:case Ig:return e*t*4/i.components*i.byteLength;case Lg:case Rg:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case zg:case Bg:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case Hg:case Wg:return Math.max(e,16)*Math.max(t,8)/4;case Vg:case Ug:return Math.max(e,8)*Math.max(t,8)/2;case Gg:case Kg:case Jg:case Yg:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case qg:case Xg:case Zg:case Qg:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case $g:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case e_:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case t_:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case n_:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case r_:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case i_:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case a_:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case o_:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case s_:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case c_:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case l_:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case u_:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case d_:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case f_:case p_:case m_:return Math.ceil(e/4)*Math.ceil(t/4)*16;case h_:case g_:return Math.ceil(e/4)*Math.ceil(t/4)*8;case __:case v_:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function d2(e){switch(e){case mg:case hg:return{byteLength:1,components:1};case _g:case gg:case xg:return{byteLength:2,components:1};case Sg:case Cg:return{byteLength:2,components:4};case yg:case vg:case bg:return{byteLength:4,components:1};case Tg:case Eg:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`187`}})),typeof window<`u`&&(window.__THREE__?Y(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`187`);function f2(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function p2(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var m2={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},$={common:{diffuse:{value:new s0(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new Q},alphaMap:{value:null},alphaMapTransform:{value:new Q},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Q}},envmap:{envMap:{value:null},envMapRotation:{value:new Q},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Q}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Q}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Q},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Q},normalScale:{value:new n1(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Q},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Q}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Q}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Q}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new s0(0xffffff)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new s0(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Q},alphaTest:{value:0},uvTransform:{value:new Q}},sprite:{diffuse:{value:new s0(0xffffff)},opacity:{value:1},center:{value:new n1(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Q},alphaMap:{value:null},alphaMapTransform:{value:new Q},alphaTest:{value:0}}},h2={basic:{uniforms:Jv([$.common,$.specularmap,$.envmap,$.aomap,$.lightmap,$.fog]),vertexShader:m2.meshbasic_vert,fragmentShader:m2.meshbasic_frag},lambert:{uniforms:Jv([$.common,$.specularmap,$.envmap,$.aomap,$.lightmap,$.emissivemap,$.bumpmap,$.normalmap,$.displacementmap,$.fog,$.lights,{emissive:{value:new s0(0)},envMapIntensity:{value:1}}]),vertexShader:m2.meshlambert_vert,fragmentShader:m2.meshlambert_frag},phong:{uniforms:Jv([$.common,$.specularmap,$.envmap,$.aomap,$.lightmap,$.emissivemap,$.bumpmap,$.normalmap,$.displacementmap,$.fog,$.lights,{emissive:{value:new s0(0)},specular:{value:new s0(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:m2.meshphong_vert,fragmentShader:m2.meshphong_frag},standard:{uniforms:Jv([$.common,$.envmap,$.aomap,$.lightmap,$.emissivemap,$.bumpmap,$.normalmap,$.displacementmap,$.roughnessmap,$.metalnessmap,$.fog,$.lights,{emissive:{value:new s0(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:m2.meshphysical_vert,fragmentShader:m2.meshphysical_frag},toon:{uniforms:Jv([$.common,$.aomap,$.lightmap,$.emissivemap,$.bumpmap,$.normalmap,$.displacementmap,$.gradientmap,$.fog,$.lights,{emissive:{value:new s0(0)}}]),vertexShader:m2.meshtoon_vert,fragmentShader:m2.meshtoon_frag},matcap:{uniforms:Jv([$.common,$.bumpmap,$.normalmap,$.displacementmap,$.fog,{matcap:{value:null}}]),vertexShader:m2.meshmatcap_vert,fragmentShader:m2.meshmatcap_frag},points:{uniforms:Jv([$.points,$.fog]),vertexShader:m2.points_vert,fragmentShader:m2.points_frag},dashed:{uniforms:Jv([$.common,$.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:m2.linedashed_vert,fragmentShader:m2.linedashed_frag},depth:{uniforms:Jv([$.common,$.displacementmap]),vertexShader:m2.depth_vert,fragmentShader:m2.depth_frag},normal:{uniforms:Jv([$.common,$.bumpmap,$.normalmap,$.displacementmap,{opacity:{value:1}}]),vertexShader:m2.meshnormal_vert,fragmentShader:m2.meshnormal_frag},sprite:{uniforms:Jv([$.sprite,$.fog]),vertexShader:m2.sprite_vert,fragmentShader:m2.sprite_frag},background:{uniforms:{uvTransform:{value:new Q},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:m2.background_vert,fragmentShader:m2.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Q}},vertexShader:m2.backgroundCube_vert,fragmentShader:m2.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:m2.cube_vert,fragmentShader:m2.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:m2.equirect_vert,fragmentShader:m2.equirect_frag},distance:{uniforms:Jv([$.common,$.displacementmap,{referencePosition:{value:new Z},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:m2.distance_vert,fragmentShader:m2.distance_frag},shadow:{uniforms:Jv([$.lights,$.fog,{color:{value:new s0(0)},opacity:{value:1}}]),vertexShader:m2.shadow_vert,fragmentShader:m2.shadow_frag}};h2.physical={uniforms:Jv([h2.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Q},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Q},clearcoatNormalScale:{value:new n1(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Q},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Q},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Q},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Q},sheen:{value:0},sheenColor:{value:new s0(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Q},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Q},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Q},transmissionSamplerSize:{value:new n1},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Q},attenuationDistance:{value:0},attenuationColor:{value:new s0(0)},specularColor:{value:new s0(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Q},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Q},anisotropyVector:{value:new n1},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Q}}]),vertexShader:m2.meshphysical_vert,fragmentShader:m2.meshphysical_frag};var g2={r:0,b:0,g:0},_2=new E1,v2=new Q;v2.set(-1,0,0,0,1,0,0,0,1);function y2(e,t,n,r,i,a){let o=new s0(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new Ov(new Uv(1,1,1),new ty({name:`BackgroundCubeMaterial`,uniforms:qv(h2.backgroundCube.uniforms),vertexShader:h2.backgroundCube.vertexShader,fragmentShader:h2.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(_2.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(v2),l.material.toneMapped=u1.getTransfer(i.colorSpace)!==A_,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new Ov(new Gv(2,2),new ty({name:`BackgroundMaterial`,uniforms:qv(h2.background.uniforms),vertexShader:h2.background.vertexShader,fragmentShader:h2.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=u1.getTransfer(i.colorSpace)!==A_,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(g2,Zv(e)),n.buffers.color.setClear(g2.r,g2.g,g2.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function b2(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function x2(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function S2(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(Y(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),f=n.logarithmicDepthBuffer===!0&&d===!1;n.reversedDepthBuffer===!0&&d===!1&&Y(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&d===!0&&Y(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:f,reversedDepthBuffer:d,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function C2(e){let t=this,n=null,r=0,i=!1,a=!1,o=new cv,s=new Q,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var w2=class extends C1{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new Rv(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new Uv(5,5,5),i=new ty({name:`CubemapFromEquirect`,uniforms:qv(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new Ov(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=dg),new Ky(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},T2=256,E2=3,D2=20,O2=256,k2=16,A2=3,j2=new Z,M2=new s0,N2=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new Ky(1,10,null),this._boxMesh=new Ov(new Uv(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=j2}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(M2));let h=new Ky(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=B2(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=z2(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(T2,Q_(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?T2:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=P2(e,!1,!1),n=Math.log2(e)-E2;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=P2(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=B2()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=z2()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=I2(),this._integrationMaterial=L2());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/k2);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-A2)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(O2*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=R2());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function P2(e,t,n){return new w2(e,{minFilter:pg,generateMipmaps:t,type:xg,colorSpace:O_,depthBuffer:n})}function F2(e,t,n){return new ty({name:e,uniforms:t,vertexShader:m2.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function I2(){return F2(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${O2}u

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
	`)}function L2(){return F2(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:k2}},`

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
	`)}function R2(){return F2(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${D2}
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
	`)}function z2(){return F2(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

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
	`)}function B2(){return F2(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function V2(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return s(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new w2(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new N2(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new N2(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function H2(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&V_(`WebGLRenderer: `+e+` extension not supported.`),t}}}function U2(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t}function u(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function d(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?G0:W0)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}function f(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&d(e)}else d(e);return a.get(e)}function p(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}return{get:l,update:u,getWireframeAttribute:f,dispose:p}}function W2(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function G2(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:X(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function K2(e,t,n){let r=new WeakMap,i=new x1;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new w1(h,p,m,u);g.type=bg,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new n1(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function q2(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var J2={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function Y2(e,t,n,r,i,a){let o=new C1(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new iv;u.setAttribute(`position`,new K0([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new K0([0,2,0,0,2,0],2));let d=new ny({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),f=new Ov(u,d),p=new Hy(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new C1(t,n,{type:xg,depthBuffer:!1,stencilBuffer:!1}),c=new C1(t,n,{type:xg,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new Bv(t,n),a===!0&&(l.format=jg,l.type=wg)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e,t){e.toneMapping=_,g=!0;let n=o,r=s;for(let i=0;i<y.length;i++){let a=y[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},u1.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=J2[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),u.dispose(),d.dispose()}}var X2=new b1,Z2=new Bv(1,1),Q2=new Vv(1),$2=new w1,e4=new T1,t4=new Rv,n4=[],r4=[],i4=new Float32Array(16),a4=new Float32Array(9),o4=new Float32Array(4);function s4(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=n4[i];if(a===void 0&&(a=new Float32Array(i),n4[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function c4(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function l4(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function u4(e,t){let n=r4[t];n===void 0&&(n=new Int32Array(t),r4[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function d4(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function f4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(c4(n,t))return;e.uniform2fv(this.addr,t),l4(n,t)}}function p4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(c4(n,t))return;e.uniform3fv(this.addr,t),l4(n,t)}}function m4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(c4(n,t))return;e.uniform4fv(this.addr,t),l4(n,t)}}function h4(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(c4(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),l4(n,t)}else{if(c4(n,r))return;o4.set(r),e.uniformMatrix2fv(this.addr,!1,o4),l4(n,r)}}function g4(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(c4(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),l4(n,t)}else{if(c4(n,r))return;a4.set(r),e.uniformMatrix3fv(this.addr,!1,a4),l4(n,r)}}function _4(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(c4(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),l4(n,t)}else{if(c4(n,r))return;i4.set(r),e.uniformMatrix4fv(this.addr,!1,i4),l4(n,r)}}function v4(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function y4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(c4(n,t))return;e.uniform2iv(this.addr,t),l4(n,t)}}function b4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(c4(n,t))return;e.uniform3iv(this.addr,t),l4(n,t)}}function x4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(c4(n,t))return;e.uniform4iv(this.addr,t),l4(n,t)}}function S4(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function C4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(c4(n,t))return;e.uniform2uiv(this.addr,t),l4(n,t)}}function w4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(c4(n,t))return;e.uniform3uiv(this.addr,t),l4(n,t)}}function T4(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(c4(n,t))return;e.uniform4uiv(this.addr,t),l4(n,t)}}function E4(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function D4(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_2D_SHADOW?E4(Z2):X2,n.setTexture2D(t||a,i)}function O4(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||e4,i)}function k4(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_CUBE_SHADOW?E4(Q2):t4,n.setTextureCube(t||a,i)}function A4(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||$2,i)}function j4(e){switch(e){case 5126:return d4;case 35664:return f4;case 35665:return p4;case 35666:return m4;case 35674:return h4;case 35675:return g4;case 35676:return _4;case 5124:case 35670:return v4;case 35667:case 35671:return y4;case 35668:case 35672:return b4;case 35669:case 35673:return x4;case 5125:return S4;case 36294:return C4;case 36295:return w4;case 36296:return T4;case 35678:case 36198:case 36298:case 36306:case 35682:return D4;case 35679:case 36299:case 36307:return O4;case 35680:case 36300:case 36308:case 36293:return k4;case 36289:case 36303:case 36311:case 36292:return A4}}function M4(e,t){e.uniform1fv(this.addr,t)}function N4(e,t){let n=s4(t,this.size,2);e.uniform2fv(this.addr,n)}function P4(e,t){let n=s4(t,this.size,3);e.uniform3fv(this.addr,n)}function F4(e,t){let n=s4(t,this.size,4);e.uniform4fv(this.addr,n)}function I4(e,t){let n=s4(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function L4(e,t){let n=s4(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function R4(e,t){let n=s4(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function z4(e,t){e.uniform1iv(this.addr,t)}function B4(e,t){e.uniform2iv(this.addr,t)}function V4(e,t){e.uniform3iv(this.addr,t)}function H4(e,t){e.uniform4iv(this.addr,t)}function U4(e,t){e.uniform1uiv(this.addr,t)}function W4(e,t){e.uniform2uiv(this.addr,t)}function G4(e,t){e.uniform3uiv(this.addr,t)}function K4(e,t){e.uniform4uiv(this.addr,t)}function q4(e,t,n){let r=this.cache,i=t.length,a=u4(n,i);c4(r,a)||(e.uniform1iv(this.addr,a),l4(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?E4(Z2):X2;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function J4(e,t,n){let r=this.cache,i=t.length,a=u4(n,i);c4(r,a)||(e.uniform1iv(this.addr,a),l4(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||e4,a[e])}function Y4(e,t,n){let r=this.cache,i=t.length,a=u4(n,i);c4(r,a)||(e.uniform1iv(this.addr,a),l4(r,a));let o;o=this.type===e.SAMPLER_CUBE_SHADOW?E4(Q2):t4;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function X4(e,t,n){let r=this.cache,i=t.length,a=u4(n,i);c4(r,a)||(e.uniform1iv(this.addr,a),l4(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||$2,a[e])}function Z4(e){switch(e){case 5126:return M4;case 35664:return N4;case 35665:return P4;case 35666:return F4;case 35674:return I4;case 35675:return L4;case 35676:return R4;case 5124:case 35670:return z4;case 35667:case 35671:return B4;case 35668:case 35672:return V4;case 35669:case 35673:return H4;case 5125:return U4;case 36294:return W4;case 36295:return G4;case 36296:return K4;case 35678:case 36198:case 36298:case 36306:case 35682:return q4;case 35679:case 36299:case 36307:return J4;case 35680:case 36300:case 36308:case 36293:return Y4;case 36289:case 36303:case 36311:case 36292:return X4}}var Q4=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=j4(t.type)}},$4=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Z4(t.type)}},e3=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},t3=/(\w+)(\])?(\[|\.)?/g;function n3(e,t){e.seq.push(t),e.map[t.id]=t}function r3(e,t,n){let r=e.name,i=r.length;for(t3.lastIndex=0;;){let a=t3.exec(r),o=t3.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){n3(n,l===void 0?new Q4(s,e,t):new $4(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new e3(s),n3(n,e)),n=e}}}var i3=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);r3(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function a3(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var o3=37297,s3=0;function c3(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var l3=new Q;function u3(e){u1._getMatrix(l3,u1.workingColorSpace,e);let t=`mat3( ${l3.elements.map(e=>e.toFixed(4))} )`;switch(u1.getTransfer(e)){case k_:return[t,`LinearTransferOETF`];case A_:return[t,`sRGBTransferOETF`];default:return Y(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function d3(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+c3(e.getShaderSource(t),r)}return i}function f3(e,t){let n=u3(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}var p3={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function m3(e,t){let n=p3[t];return n===void 0?(Y(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var h3=new Z;function g3(){return u1.getLuminanceCoefficients(h3),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${h3.x.toFixed(4)}, ${h3.y.toFixed(4)}, ${h3.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function _3(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(b3).join(`
`)}function v3(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function y3(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function b3(e){return e!==``}function x3(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function S3(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var C3=/^[ \t]*#include +<([\w\d./]+)>/gm;function w3(e){return e.replace(C3,T3)}function T3(e,t){let n=m2[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return w3(n)}var E3=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function D3(e){return e.replace(E3,O3)}function O3(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function k3(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}var A3={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function j3(e){return A3[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var M3={302:`ENVMAP_MODE_REFRACTION`};function N3(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:M3[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var P3={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function F3(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:P3[e.combine]||`ENVMAP_BLENDING_NONE`}function I3(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=j3(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=N3(n),d=F3(n),f=_3(n),p=v3(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(b3).join(`
`),h.length>0&&(h+=`
`),g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(b3).join(`
`),g.length>0&&(g+=`
`)):(h=[k3(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(b3).join(`
`),g=[k3(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:m2.tonemapping_pars_fragment,n.toneMapping===0?``:m3(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,m2.colorspace_pars_fragment,f3(`linearToOutputTexel`,n.outputColorSpace),g3(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(b3).join(`
`)),o=w3(o),o=x3(o,n),o=S3(o,n),s=w3(s),s=x3(s,n),s=S3(s,n),o=D3(o),s=D3(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=a3(i,i.VERTEX_SHADER,v),x=a3(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=d3(i,b,`vertex`),n=d3(i,x,`fragment`);X(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):Y(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new i3(i,m),w=y3(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,o3)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=s3++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var L3=0,R3=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new z3(e),t.set(e,n)),n}},z3=class{constructor(e){this.id=L3++,this.code=e,this.usedTimes=0}};function B3(e){return e===1030||e===37490||e===36285}function V3(e,t,n,r,i,a){let o=new L1,s=new R3,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(i,o,l,u,m,h){let g=u.fog,_=m.geometry,v=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,b=t.get(i.envMap||v,y),x=f[i.type],S=r.precision;i.precision!==null&&(S=r.getMaxPrecision(i.precision),S!==i.precision&&Y(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,S,`instead.`));let C=_.morphAttributes.position||_.morphAttributes.normal||_.morphAttributes.color,w=C===void 0?0:C.length,T=0;_.morphAttributes.position!==void 0&&(T=1),_.morphAttributes.normal!==void 0&&(T=2),_.morphAttributes.color!==void 0&&(T=3);let E,D,O,k;if(x){let e=h2[x];E=e.vertexShader,D=e.fragmentShader}else{E=i.vertexShader,D=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),O=e.id,k=t.id}let A=e.getRenderTarget(),j=e.state.buffers.depth.getReversed(),M=m.isInstancedMesh===!0,N=m.isBatchedMesh===!0,P=!!i.map,ee=!!i.matcap,F=!!b,I=F&&b.isPMREMTexture===!0,te=!!i.aoMap,ne=!!i.lightMap,re=!!i.bumpMap&&i.wireframe===!1,ie=!!i.normalMap,ae=!!i.displacementMap,oe=!!i.emissiveMap,se=!!i.metalnessMap,ce=!!i.roughnessMap,le=i.anisotropy>0,ue=i.clearcoat>0,de=i.diffuseRoughness>0,fe=i.dispersion>0,pe=i.retroreflectivity>0,me=i.iridescence>0,he=i.sheen>0,ge=i.transmission>0,_e=le&&!!i.anisotropyMap,ve=ue&&!!i.clearcoatMap,ye=ue&&!!i.clearcoatNormalMap,be=ue&&!!i.clearcoatRoughnessMap,xe=de&&!!i.diffuseRoughnessMap,L=me&&!!i.iridescenceMap,Se=me&&!!i.iridescenceThicknessMap,Ce=he&&!!i.sheenColorMap,we=he&&!!i.sheenRoughnessMap,R=!!i.specularMap,Te=!!i.specularColorMap,z=!!i.specularIntensityMap,B=ge&&!!i.transmissionMap,Ee=ge&&!!i.thicknessMap,De=!!i.gradientMap,Oe=!!i.alphaMap,ke=i.alphaTest>0,Ae=!!i.alphaHash,je=!!i.extensions,Me=0;i.toneMapped&&(A===null||A.isXRRenderTarget===!0)&&(Me=e.toneMapping);let Ne=I?b.isCompressedCubeTexture?b.image[0].mipmaps:b.mipmaps:null,Pe={shaderID:x,shaderType:i.type,shaderName:i.name,vertexShader:E,fragmentShader:D,defines:i.defines,customVertexShaderID:O,customFragmentShaderID:k,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:S,batching:N,batchingColor:N&&m._colorsTexture!==null,instancing:M,instancingColor:M&&m.instanceColor!==null,instancingMorph:M&&m.morphTexture!==null,outputColorSpace:A===null?e.outputColorSpace:A.isXRRenderTarget===!0?A.texture.colorSpace:u1.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:P,matcap:ee,envMap:F,envMapMode:F&&b.mapping,envMapPMREM:I,envMapMaxLod:I?Ne.length-1:null,envMapSize:I?Ne[0].width:null,aoMap:te,lightMap:ne,bumpMap:re,normalMap:ie,displacementMap:ae,emissiveMap:oe,normalMapObjectSpace:ie&&i.normalMapType===1,normalMapTangentSpace:ie&&i.normalMapType===0,packedNormalMap:ie&&i.normalMapType===0&&B3(i.normalMap.format),metalnessMap:se,roughnessMap:ce,anisotropy:le,anisotropyMap:_e,clearcoat:ue,clearcoatMap:ve,clearcoatNormalMap:ye,clearcoatRoughnessMap:be,diffuseRoughness:de,diffuseRoughnessMap:xe,dispersion:fe,retroreflection:pe,iridescence:me,iridescenceMap:L,iridescenceThicknessMap:Se,sheen:he,sheenColorMap:Ce,sheenRoughnessMap:we,specularMap:R,specularColorMap:Te,specularIntensityMap:z,transmission:ge,transmissionMap:B,thicknessMap:Ee,gradientMap:De,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:Oe,alphaTest:ke,alphaHash:Ae,combine:i.combine,mapUv:P&&p(i.map.channel),aoMapUv:te&&p(i.aoMap.channel),lightMapUv:ne&&p(i.lightMap.channel),bumpMapUv:re&&p(i.bumpMap.channel),normalMapUv:ie&&p(i.normalMap.channel),displacementMapUv:ae&&p(i.displacementMap.channel),emissiveMapUv:oe&&p(i.emissiveMap.channel),metalnessMapUv:se&&p(i.metalnessMap.channel),roughnessMapUv:ce&&p(i.roughnessMap.channel),anisotropyMapUv:_e&&p(i.anisotropyMap.channel),clearcoatMapUv:ve&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:ye&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:be&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:xe&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:L&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Se&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:Ce&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:we&&p(i.sheenRoughnessMap.channel),specularMapUv:R&&p(i.specularMap.channel),specularColorMapUv:Te&&p(i.specularColorMap.channel),specularIntensityMapUv:z&&p(i.specularIntensityMap.channel),transmissionMapUv:B&&p(i.transmissionMap.channel),thicknessMapUv:Ee&&p(i.thicknessMap.channel),alphaMapUv:Oe&&p(i.alphaMap.channel),vertexTangents:!!_.attributes.tangent&&(ie||le),vertexNormals:!!_.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!_.attributes.color&&_.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!_.attributes.uv&&(P||Oe),fog:!!g,useFog:i.fog===!0,fogExp2:!!g&&g.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||_.attributes.normal===void 0&&ie===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:j,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:_.attributes.position!==void 0,morphTargets:_.morphAttributes.position!==void 0,morphNormals:_.morphAttributes.normal!==void 0,morphColors:_.morphAttributes.color!==void 0,morphTargetsCount:w,morphTextureStride:T,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:Me,decodeVideoTexture:P&&i.map.isVideoTexture===!0&&u1.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:oe&&i.emissiveMap.isVideoTexture===!0&&u1.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:je&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(je&&i.extensions.multiDraw===!0||N)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return Pe.vertexUv1s=c.has(1),Pe.vertexUv2s=c.has(2),Pe.vertexUv3s=c.has(3),c.clear(),Pe}function h(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(g(n,t),_(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function g(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function _(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function v(e){let t=f[e.type],n;if(t){let e=h2[t];n=Qv.clone(e.uniforms)}else n=e.uniforms;return n}function y(t,n){let r=u.get(n);return r===void 0?(r=new I3(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function b(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function x(e){s.remove(e)}function S(){s.dispose()}return{getParameters:m,getProgramCacheKey:h,getUniforms:v,acquireProgram:y,releaseProgram:b,releaseShaderCache:x,programs:l,dispose:S}}function H3(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function U3(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function W3(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function G3(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||U3),r.length>1&&r.sort(t||W3),i.length>1&&i.sort(t||W3)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function K3(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new G3,e.set(t,[i])):n>=r.length?(i=new G3,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function q3(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new Z,color:new s0};break;case`SpotLight`:n={position:new Z,direction:new Z,color:new s0,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new Z,color:new s0,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new Z,skyColor:new s0,groundColor:new s0};break;case`RectAreaLight`:n={color:new s0,position:new Z,halfWidth:new Z,halfHeight:new Z}}return e[t.id]=n,n}}}function J3(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new n1};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new n1,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var Y3=0;function X3(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function Z3(e){let t=new q3,n=J3(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new Z);let i=new Z,a=new E1,o=new E1;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(X3);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=$.LTC_FLOAT_1,r.rectAreaLTC2=$.LTC_FLOAT_2):(r.rectAreaLTC1=$.LTC_HALF_1,r.rectAreaLTC2=$.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=Y3++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function Q3(e){let t=new Z3(e),n=[],r=[],i=[];function a(e){u.camera=e,n.length=0,r.length=0,i.length=0}function o(e){e.isLightProbeGrid?i.push(e):n.push(e)}function s(e){r.push(e)}function c(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)}function l(e){t.setupView(n,e)}let u={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:u,setupLights:c,setupLightsView:l,pushLight:o,pushShadow:s}}function $3(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new Q3(e),t.set(n,[a])):r>=i.length?(a=new Q3(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var e6=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,t6=`uniform sampler2D shadow_pass;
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
}`,n6=[new Z(1,0,0),new Z(-1,0,0),new Z(0,1,0),new Z(0,-1,0),new Z(0,0,1),new Z(0,0,-1)],r6=[new Z(0,-1,0),new Z(0,-1,0),new Z(0,0,1),new Z(0,0,-1),new Z(0,-1,0),new Z(0,-1,0)],i6=new E1,a6=new Z,o6=new Z;function s6(e,t,n){let r=new Fv,i=new n1,a=new n1,o=new x1,s=new iy,c=new ay,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new ty({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new n1},radius:{value:4}},vertexShader:e6,fragmentShader:t6}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new iv;m.setAttribute(`position`,new U0(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new Ov(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(Y(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){Y(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){Y(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new C1(i.x,i.y,{format:Pg,type:xg,minFilter:dg,magFilter:dg,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new Bv(i.x,i.y,bg),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=Ag,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=cg,d.map.depthTexture.magFilter=cg}else l.isPointLight?(d.map=new w2(i.x),d.map.depthTexture=new Vv(i.x,yg)):(d.map=new C1(i.x,i.y),d.map.depthTexture=new Bv(i.x,i.y,yg)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=Ag,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=dg,d.map.depthTexture.magFilter=dg):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=cg,d.map.depthTexture.magFilter=cg);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let g=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);let _=d.camera.layers.mask&0xfffffffe?d.camera.layers:s.layers;for(let t=0;t<g;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),a6.setFromMatrixPosition(l.matrixWorld),e.position.copy(a6),o6.copy(e.position),o6.add(n6[t]),e.up.copy(r6[t]),e.lookAt(o6),e.updateMatrixWorld(),n.makeTranslation(-a6.x,-a6.y,-a6.z),i6.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(i6,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),b(n,s,i,l,_,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new C1(i.x,i.y,{format:Pg,type:xg}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=y(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)b(l[e],i,a,o,s,c)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function c6(e,t){function n(){let t=!1,n=new x1,r=null,i=new x1(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?se(e.DEPTH_TEST):ce(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=U_[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?se(e.STENCIL_TEST):ce(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c={},l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new s0(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,M=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),N=!1,P=0,ee=e.getParameter(e.VERSION);ee.indexOf(`WebGL`)===-1?ee.indexOf(`OpenGL ES`)!==-1&&(P=parseFloat(/^OpenGL ES (\d)/.exec(ee)[1]),N=P>=2):(P=parseFloat(/^WebGL (\d)/.exec(ee)[1]),N=P>=1);let F=null,I={},te=e.getParameter(e.SCISSOR_BOX),ne=e.getParameter(e.VIEWPORT),re=new x1().fromArray(te),ie=new x1().fromArray(ne);function ae(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let oe={};oe[e.TEXTURE_2D]=ae(e.TEXTURE_2D,e.TEXTURE_2D,1),oe[e.TEXTURE_CUBE_MAP]=ae(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),oe[e.TEXTURE_2D_ARRAY]=ae(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),oe[e.TEXTURE_3D]=ae(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),se(e.DEPTH_TEST),o.setFunc(3),ge(!1),_e(1),se(e.CULL_FACE),me(0);function se(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function ce(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function le(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function ue(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function de(t){return h!==t&&(e.useProgram(t),h=t,!0)}let fe={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};fe[103]=e.MIN,fe[104]=e.MAX;let pe={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function me(t,n,r,i,a,o,s,c,l,u){if(t===0)g===!0&&(ce(e.BLEND),g=!1);else if(g===!1&&(se(e.BLEND),g=!0),t!==5){if(t!==_||u!==E){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:X(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:X(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:X(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:X(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,w.set(0,0,0),T=0,_=t,E=u}}else a||=n,o||=r,s||=i,(n!==v||a!==x)&&(e.blendEquationSeparate(fe[n],fe[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(pe[r],pe[i],pe[o],pe[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),_=t,E=!1}function he(t,n){t.side===2?ce(e.CULL_FACE):se(e.CULL_FACE);let r=t.side===1;n&&(r=!r),ge(r),t.blending===1&&t.transparent===!1?me(0):me(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),ye(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?se(e.SAMPLE_ALPHA_TO_COVERAGE):ce(e.SAMPLE_ALPHA_TO_COVERAGE)}function ge(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function _e(t){t===0?ce(e.CULL_FACE):(se(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function ve(t){t!==k&&(N&&e.lineWidth(t),k=t)}function ye(t,n,r){t?(se(e.POLYGON_OFFSET_FILL),(A!==n||j!==r)&&(A=n,j=r,o.getReversed()&&(n=-n,r=-r),e.polygonOffset(n,r))):ce(e.POLYGON_OFFSET_FILL)}function be(t){t?se(e.SCISSOR_TEST):ce(e.SCISSOR_TEST)}function xe(t){t===void 0&&(t=e.TEXTURE0+M-1),F!==t&&(e.activeTexture(t),F=t)}function L(t,n,r){r===void 0&&(r=F===null?e.TEXTURE0+M-1:F);let i=I[r];i===void 0&&(i={type:void 0,texture:void 0},I[r]=i),(i.type!==t||i.texture!==n)&&(F!==r&&(e.activeTexture(r),F=r),e.bindTexture(t,n||oe[t]),i.type=t,i.texture=n)}function Se(){let t=I[F];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function Ce(){try{e.compressedTexImage2D(...arguments)}catch(e){X(`WebGLState:`,e)}}function we(){try{e.compressedTexImage3D(...arguments)}catch(e){X(`WebGLState:`,e)}}function R(){try{e.texSubImage2D(...arguments)}catch(e){X(`WebGLState:`,e)}}function Te(){try{e.texSubImage3D(...arguments)}catch(e){X(`WebGLState:`,e)}}function z(){try{e.compressedTexSubImage2D(...arguments)}catch(e){X(`WebGLState:`,e)}}function B(){try{e.compressedTexSubImage3D(...arguments)}catch(e){X(`WebGLState:`,e)}}function Ee(){try{e.texStorage2D(...arguments)}catch(e){X(`WebGLState:`,e)}}function De(){try{e.texStorage3D(...arguments)}catch(e){X(`WebGLState:`,e)}}function Oe(){try{e.texImage2D(...arguments)}catch(e){X(`WebGLState:`,e)}}function ke(){try{e.texImage3D(...arguments)}catch(e){X(`WebGLState:`,e)}}function Ae(t){return d[t]===void 0?e.getParameter(t):d[t]}function je(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function Me(t){re.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),re.copy(t))}function Ne(t){ie.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ie.copy(t))}function Pe(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))}function Fe(t,n,r){let i=l.get(n).get(t);c[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),c[i]=r)}function Ie(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},F=null,I={},f={},c={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new s0(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,re.set(0,0,e.canvas.width,e.canvas.height),ie.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:se,disable:ce,bindFramebuffer:le,drawBuffers:ue,useProgram:de,setBlending:me,setMaterial:he,setFlipSided:ge,setCullFace:_e,setLineWidth:ve,setPolygonOffset:ye,setScissorTest:be,activeTexture:xe,bindTexture:L,unbindTexture:Se,compressedTexImage2D:Ce,compressedTexImage3D:we,texImage2D:Oe,texImage3D:ke,pixelStorei:je,getParameter:Ae,updateUBOMapping:Pe,uniformBlockBinding:Fe,texStorage2D:Ee,texStorage3D:De,texSubImage2D:R,texSubImage3D:Te,compressedTexSubImage2D:z,compressedTexSubImage3D:B,scissor:Me,viewport:Ne,reset:Ie}}function l6(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new n1,u=new WeakMap,d=new Set,f,p=new WeakMap,m=new Set,h=new FinalizationRegistry(e=>m.delete(e)),g=!1;try{g=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function _(e,t){return g?new OffscreenCanvas(e,t):I_(`canvas`)}function v(e,t,n){let r=1,i=ye(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=_(n,a));let o=t?_(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),Y(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&Y(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function y(e){return e.generateMipmaps}function b(t){e.generateMipmap(t)}function x(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function S(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];Y(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||Y(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?k_:u1.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function C(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,Y(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function w(e,t){return y(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function T(e){let t=new WeakRef(e);r.get(e).__ref=t,m.add(t),h.register(e,t,t)}function E(e){let t=r.get(e).__ref;t!==void 0&&(m.delete(t),h.unregister(t))}function D(e){k(e.target)}function O(e){A(e.target)}function k(e){e.removeEventListener(`dispose`,D),E(e),j(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function A(e){e.removeEventListener(`dispose`,O),E(e),N(e)}function j(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&M(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function M(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function N(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&k(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let P=0;function ee(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function F(t,i){let a=r.get(t);if(t.isVideoTexture&&_e(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)Y(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)Y(`WebGLRenderer: Texture marked for update but image is incomplete`);else{ce(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function I(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?le(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let te={[ag]:e.REPEAT,[og]:e.CLAMP_TO_EDGE,[sg]:e.MIRRORED_REPEAT},ne={[cg]:e.NEAREST,[lg]:e.NEAREST_MIPMAP_NEAREST,[ug]:e.NEAREST_MIPMAP_LINEAR,[dg]:e.LINEAR,[fg]:e.LINEAR_MIPMAP_NEAREST,[pg]:e.LINEAR_MIPMAP_LINEAR},re={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ie(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&Y(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,te[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,te[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,te[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,ne[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,ne[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,re[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function ae(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,D),T(n));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=ee(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&M(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function oe(e,t,n){return Math.floor(Math.floor(e/n)/t)}function se(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=oe(n.start,r.width,4),c=oe(t.start,r.width,4);n.start<=i+1&&a===c&&oe(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function ce(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=ae(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=u1.getPrimaries(u1.workingColorSpace),r=o.colorSpace===``?null:u1.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=v(o.image,!1,i.maxTextureSize);t=ve(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=S(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);ie(c,o);let h,g=o.mipmaps,_=o.isVideoTexture!==!0,x=f.__version===void 0||l===!0,T=u.dataReady,E=w(o,t);if(o.isDepthTexture)m=C(o.format===jg,o.type),x&&(_?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture){if(g.length>0){_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else _?(x&&n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height),T&&se(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){_&&x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,g[0].width,g[0].height,t.depth);for(let i=0,a=g.length;i<a;i++)if(h=g[i],o.format!==1023){if(r!==null){if(_){if(T){if(o.layerUpdates.size>0){let t=u2(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else Y(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?T&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],o.format===1023?_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?Y(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?T&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(_){if(x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,t.width,t.height,t.depth),T){if(o.layerUpdates.size>0){let i=u2(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data)}else if(o.isData3DTexture)_?(x&&n.texStorage3D(e.TEXTURE_3D,E,m,t.width,t.height,t.depth),T&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(x){if(_)n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<E;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&x){let t=ye(g[0]);n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height)}for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(_){if(x){let r=ye(t);n.texStorage2D(e.TEXTURE_2D,E,m,r.width,r.height)}T&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);y(o)&&o.mipmapsAutoUpdate===!0&&b(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function le(t,o,s){if(o.image.length!==6)return;let c=ae(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=u1.getPrimaries(u1.workingColorSpace),r=o.colorSpace===``?null:u1.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=v(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=ve(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),x=S(o.internalFormat,g,_,o.normalized,o.colorSpace),T=o.isVideoTexture!==!0,E=u.__version===void 0||c===!0,D=l.dataReady,O=w(o,h);ie(e.TEXTURE_CUBE_MAP,o);let k;if(o.isDepthTexture){if(x=C(o.format===jg,o.type),E){if(T)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,x,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,h.width,h.height,0,g,_,null)}}else if(f){T&&E&&n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,h.width,h.height);for(let t=0;t<6;t++){k=m[t].mipmaps;for(let r=0;r<k.length;r++){let i=k[r];o.format===1023?T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,g,_,i.data):g===null?Y(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):T?D&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,i.data)}}}else{if(k=o.mipmaps,T&&E){k.length>0&&O++;let t=ye(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,t.width,t.height)}for(let t=0;t<6;t++)if(p){T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<k.length;r++){let i=k[r].image[t].image;T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,i.width,i.height,0,g,_,i.data)}}else{T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,g,_,m[t]);for(let r=0;r<k.length;r++){let i=k[r];T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,g,_,i.image[t])}}}y(o)&&o.mipmapsAutoUpdate===!0&&b(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function ue(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=S(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),ge(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,he(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function de(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=C(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;ge(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,he(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,he(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=S(o.internalFormat,c,l,o.normalized,o.colorSpace);ge(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,he(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,he(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function fe(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?I(i.depthTexture,0):F(i.depthTexture,0);let u=c.__webglTexture,d=he(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)ge(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)ge(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function pe(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)fe(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?fe(i.__webglFramebuffer[0],t,0):fe(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),de(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),de(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let me=[];function he(e){return Math.min(i.maxSamples,e.samples)}function ge(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function _e(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}function ve(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(u1.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&Y(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):X(`WebGLTextures: Unsupported texture color space:`,n)),t}function ye(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=function(){let e=P;return e>=i.maxTextures&&Y(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),P+=1,e},this.resetTextureUnits=function(){P=0},this.getTextureUnits=function(){return P},this.setTextureUnits=function(e){P=e},this.setTexture2D=F,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ce(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ce(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=I,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&ue(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&pe(t)},this.setupRenderTarget=function(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,O),T(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&ge(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=S(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=he(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),de(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),ie(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)ue(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else ue(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);y(i)?b(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),ie(c,a),ue(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),y(a)&&b(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),ie(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)ue(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else ue(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);y(i)?b(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&pe(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(y(a)&&a.mipmapsAutoUpdate===!0){let t=x(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),b(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(ge(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(me.length=0,me.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&me.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,me))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=pe,this.setupFrameBufferTexture=ue,this.useMultisampledRTT=ge,this.dispose=function(){for(let e of m){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?A(t):k(t))}m.clear(),d.clear()}}function u6(e,t){function n(n,r=``){let i,a=u1.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var d6=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,f6=`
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

}`,p6=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new Hv(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new ty({vertexShader:d6,fragmentShader:f6,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Ov(new Gv(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},m6=class extends W_{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new p6,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new n1,C=null,w=null,T=new zy;T.viewport=new x1;let E=new zy;E.viewport=new x1;let D=[T,E],O=new qy,k=null,A=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new n0,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new n0,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new n0,b[e]=t),t.getHandSpace()};function j(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function M(){r.removeEventListener(`select`,j),r.removeEventListener(`selectstart`,j),r.removeEventListener(`selectend`,j),r.removeEventListener(`squeeze`,j),r.removeEventListener(`squeezestart`,j),r.removeEventListener(`squeezeend`,j),r.removeEventListener(`end`,M),r.removeEventListener(`inputsourceschange`,N);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}k=null,A=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,te.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),w!==null){let e=w.camera;e.fov=w.fov,e.zoom=w.zoom,e.updateProjectionMatrix(),w=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&Y(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&Y(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,j),r.addEventListener(`selectstart`,j),r.addEventListener(`selectend`,j),r.addEventListener(`squeeze`,j),r.addEventListener(`squeezestart`,j),r.addEventListener(`squeezeend`,j),r.addEventListener(`end`,M),r.addEventListener(`inputsourceschange`,N),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?jg:Ag,a=_.stencil?wg:yg);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new C1(d.textureWidth,d.textureHeight,{format:kg,type:mg,depthTexture:new Bv(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new C1(f.framebufferWidth,f.framebufferHeight,{format:kg,type:mg,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),te.setContext(r),te.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function N(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}function P(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),O.near=E.near=T.near=t,O.far=E.far=T.far=n,(k!==O.near||A!==O.far)&&(r.updateRenderState({depthNear:O.near,depthFar:O.far}),k=O.near,A=O.far),O.layers.mask=e.layers.mask|6,T.layers.mask=O.layers.mask&-5,E.layers.mask=O.layers.mask&-3;let i=e.parent,a=O.cameras;P(O,i);for(let e=0;e<a.length;e++)P(a[e],i);O.projectionMatrix.copy(T.projectionMatrix),O.projectionMatrixInverse.copy(T.projectionMatrixInverse),w===null&&e.isPerspectiveCamera&&(w={camera:e,fov:e.fov,zoom:e.zoom}),ee(e,O,i)};function ee(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=q_*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return O},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(O)},this.getCameraTexture=function(e){return g[e]};let F=null;function I(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==O.cameras.length&&(O.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=D[n];o===void 0&&(o=new zy,o.layers.enable(n),o.viewport=new x1,D[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(O.matrix.copy(o.matrix),O.matrix.decompose(O.position,O.quaternion,O.scale)),i===!0&&O.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new Hv,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}F&&F(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}let te=new f2;te.setAnimationLoop(I),this.setAnimationLoop=function(e){F=e},this.dispose=function(){}}},h6=new E1,g6=new Q;g6.set(-1,0,0,0,1,0,0,0,1);function _6(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,Zv(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(h6.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(g6),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function v6(e,t,n,r){let i={},a={};function o(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])}function s(e,n){let o=i[e.id];o===void 0&&(m(e),o=c(e),i[e.id]=o,e.addEventListener(`dispose`,g));let s=n.program;r.updateUBOMapping(e,s);let u=t.render.frame;a[e.id]!==u&&(l(e),a[e.id]=u)}function c(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}function l(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)u(t[n],e,n,a);else u(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function u(t,n,r,i){if(f(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=h(i,!0);d(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else d(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function d(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function f(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)p(i[n],e,n)===!0&&(t=!0);return t}return p(i,r,a)}function p(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function m(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=h(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function h(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?Y(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):Y(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function g(t){let n=t.target;n.removeEventListener(`dispose`,g),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function _(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}return{bind:o,update:s,dispose:_}}var y6=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),b6=null;function x6(){return b6===null&&(b6=new jv(y6,16,16,Pg,xg),b6.name=`DFG_LUT`,b6.minFilter=dg,b6.magFilter=dg,b6.wrapS=og,b6.wrapT=og,b6.generateMipmaps=!1,b6.needsUpdate=!0),b6}var S6=class{constructor(e={}){let{canvas:t=L_(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=mg}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([Ig,Fg,Ng]),g=new Set([mg,yg,_g,wg,Sg,Cg]),_=new Uint32Array(4),v=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[]},b=null,x=null,S=[],C=[],w=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,E=!1,D=null,O=null,k=null,A=null;this._outputColorSpace=D_;let j=0,M=0,N=null,P=-1,ee=null,F=new x1,I=new x1,te=null,ne=new s0(0),re=0,ie=t.width,ae=t.height,oe=1,se=null,ce=null,le=new x1(0,0,ie,ae),ue=new x1(0,0,ie,ae),de=!1,fe=new Fv,pe=new Lv,me=!1,he=!1,ge=new E1,_e=new Z,ve=new x1,ye={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},be=!1;function xe(){return N===null?oe:1}let L=n;function Se(e,n){return t.getContext(e,n)}let Ce,we,R,Te,z,B,Ee,De,Oe,ke,Ae,je,Me,Ne,Pe,Fe,Ie,Le,Re,ze,Be,Ve,He;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,Ge,!1),t.addEventListener(`webglcontextrestored`,Ke,!1),t.addEventListener(`webglcontextcreationerror`,qe,!1),L===null){let t=`webgl2`;if(L=Se(t,e),L===null)throw Se(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}Ue()}catch(e){throw t.removeEventListener(`webglcontextlost`,Ge,!1),t.removeEventListener(`webglcontextrestored`,Ke,!1),t.removeEventListener(`webglcontextcreationerror`,qe,!1),X(`WebGLRenderer: `+e.message),e}function Ue(){Ce=new H2(L),Ce.init(),Be=new u6(L,Ce),we=new S2(L,Ce,e,Be),R=new c6(L,Ce),we.reversedDepthBuffer&&d&&R.buffers.depth.setReversed(!0),O=L.createFramebuffer(),k=L.createFramebuffer(),A=L.createFramebuffer(),Te=new G2(L),z=new H3,B=new l6(L,Ce,R,z,we,Be,Te),Ee=new V2(T),De=new p2(L),Ve=new b2(L,De),Oe=new U2(L,De,Te,Ve),ke=new q2(L,Oe,De,Ve,Te),Le=new K2(L,we,B),Pe=new C2(z),Ae=new V3(T,Ee,Ce,we,Ve,Pe),je=new _6(T,z),Me=new K3,Ne=new $3(Ce),Ie=new y2(T,Ee,R,ke,p,s),Fe=new s6(T,ke,we),He=new v6(L,Te,we,R),Re=new x2(L,Ce,Te),ze=new W2(L,Ce,Te),Te.programs=Ae.programs,T.capabilities=we,T.extensions=Ce,T.properties=z,T.renderLists=Me,T.shadowMap=Fe,T.state=R,T.info=Te}m!==1009&&(w=new Y2(m,t.width,t.height,o,r,i));let We=new m6(T,L);this.xr=We,this.getContext=function(){return L},this.getContextAttributes=function(){return L.getContextAttributes()},this.forceContextLoss=function(){let e=Ce.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Ce.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return oe},this.setPixelRatio=function(e){e!==void 0&&(oe=e,this.setSize(ie,ae,!1))},this.getSize=function(e){return e.set(ie,ae)},this.setSize=function(e,n,r=!0){We.isPresenting?Y(`WebGLRenderer: Can't change size while VR device is presenting.`):(ie=e,ae=n,t.width=Math.floor(e*oe),t.height=Math.floor(n*oe),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(ie*oe,ae*oe).floor()},this.setDrawingBufferSize=function(e,n,r){ie=e,ae=n,oe=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009)X(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){Y(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}w.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(F)},this.getViewport=function(e){return e.copy(le)},this.setViewport=function(e,t,n,r){e.isVector4?le.set(e.x,e.y,e.z,e.w):le.set(e,t,n,r),R.viewport(F.copy(le).multiplyScalar(xe()).round())},this.getScissor=function(e){return e.copy(ue)},this.setScissor=function(e,t,n,r){e.isVector4?ue.set(e.x,e.y,e.z,e.w):ue.set(e,t,n,r),R.scissor(I.copy(ue).multiplyScalar(xe()).round())},this.getScissorTest=function(){return de},this.setScissorTest=function(e){R.setScissorTest(de=e)},this.setOpaqueSort=function(e){se=e},this.setTransparentSort=function(e){ce=e},this.getClearColor=function(e){return e.copy(Ie.getClearColor())},this.setClearColor=function(){Ie.setClearColor(...arguments)},this.getClearAlpha=function(){return Ie.getClearAlpha()},this.setClearAlpha=function(){Ie.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(N!==null){let t=N.texture.format;e=h.has(t)}if(e){let e=N.texture.type,t=g.has(e),n=Ie.getClearColor(),r=Ie.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,L.clearBufferuiv(L.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,L.clearBufferiv(L.COLOR,0,v))}else r|=L.COLOR_BUFFER_BIT}t&&(r|=L.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=L.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&L.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),D=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,Ge,!1),t.removeEventListener(`webglcontextrestored`,Ke,!1),t.removeEventListener(`webglcontextcreationerror`,qe,!1),Ie.dispose(),Me.dispose(),Ne.dispose(),B.dispose(),z.dispose(),Ee.dispose(),ke.dispose(),Oe.dispose(),Ve.dispose(),He.dispose(),Ae.dispose(),We.dispose(),We.removeEventListener(`sessionstart`,et),We.removeEventListener(`sessionend`,tt),nt.stop()};function Ge(e){e.preventDefault(),z_(`WebGLRenderer: Context Lost.`),E=!0}function Ke(){z_(`WebGLRenderer: Context Restored.`),E=!1;let e=Te.autoReset,t=Fe.enabled,n=Fe.autoUpdate,r=Fe.needsUpdate,i=Fe.type;Ue(),Te.autoReset=e,Fe.enabled=t,Fe.autoUpdate=n,Fe.needsUpdate=r,Fe.type=i}function qe(e){X(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function Je(e){let t=e.target;t.removeEventListener(`dispose`,Je),Ye(t)}function Ye(e){Xe(e),z.remove(e)}function Xe(e){let t=z.get(e).programs;t!==void 0&&(t.forEach(function(e){Ae.releaseProgram(e)}),e.isShaderMaterial&&Ae.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=ye);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=pt(e,t,n,r,i);R.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=Oe.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;Ve.setup(i,r,s,n,c);let h,g=Re;if(c!==null&&(h=De.get(c),g=ze,g.setIndex(h)),i.isMesh)r.wireframe===!0?(R.setLineWidth(r.wireframeLinewidth*xe()),g.setMode(L.LINES)):g.setMode(L.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),R.setLineWidth(e*xe()),i.isLineSegments?g.setMode(L.LINES):i.isLineLoop?g.setMode(L.LINE_LOOP):g.setMode(L.LINE_STRIP)}else i.isPoints?g.setMode(L.POINTS):i.isSprite&&g.setMode(L.TRIANGLES);if(i.isBatchedMesh){if(Ce.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?De.get(c).bytesPerElement:1,o=z.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(L,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function Ze(e,t,n,r){D!==null&&e.isNodeMaterial&&D.setObject(r,e),me===!0&&Pe.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,lt(e,t,r),e.side=0,e.needsUpdate=!0,lt(e,t,r),e.side=2):lt(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),D!==null&&D.renderStart(e,t,n),x=Ne.get(n),x.init(t),C.push(x),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),x.setupLights(),D!==null&&D.updateLights(x.state.lightsArray),he=this.localClippingEnabled,me=Pe.init(this.clippingPlanes,he),me===!0&&Pe.setGlobalState(this.clippingPlanes,t),D!==null&&Fe.render(x.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];Ze(o,n,t,e),r.add(o)}else Ze(i,n,t,e),r.add(i)}}),x=C.pop(),D!==null&&D.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=z.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Ce.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let Qe=null;function $e(e){Qe&&Qe(e)}function et(){nt.stop()}function tt(){nt.start()}let nt=new f2;nt.setAnimationLoop($e),typeof self<`u`&&nt.setContext(self),this.setAnimationLoop=function(e){Qe=e,We.setAnimationLoop(e),e===null?nt.stop():nt.start()},We.addEventListener(`sessionstart`,et),We.addEventListener(`sessionend`,tt),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){X(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(E===!0)return;D!==null&&D.renderStart(e,t);let n=We.enabled===!0&&We.isPresenting===!0,r=w!==null&&(N===null||n)&&w.begin(T,N);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),We.enabled===!0&&We.isPresenting===!0&&(w===null||w.isCompositing()===!1)&&(We.cameraAutoUpdate===!0&&We.updateCamera(t),t=We.getCamera()),e.isScene===!0&&e.onBeforeRender(T,e,t,N),x=Ne.get(e,C.length),x.init(t),x.state.textureUnits=B.getTextureUnits(),C.push(x),ge.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?pe.setFromArrayCamera(t):fe.setFromProjectionMatrix(ge,N_,t.reversedDepth),he=this.localClippingEnabled,me=Pe.init(this.clippingPlanes,he),b=Me.get(e,S.length),b.init(),S.push(b),this.info.render.frame++,We.enabled===!0&&We.isPresenting===!0){let e=T.xr.getDepthSensingMesh();e!==null&&rt(e,t,-1/0,T.sortObjects)}rt(e,t,0,T.sortObjects),b.finish(),D!==null&&D.updateLights(x.state.lightsArray),T.sortObjects===!0&&b.sort(se,ce),be=We.enabled===!1||We.isPresenting===!1||We.hasDepthSensing()===!1,be&&Ie.addToRenderList(b,e),this.info.autoReset===!0&&this.info.reset(),me===!0&&Pe.beginShadows();let i=x.state.shadowsArray;if(Fe.render(i,e,t),me===!0&&Pe.endShadows(),(r&&w.hasRenderPass())===!1){let n=b.opaque,r=b.transmissive;if(x.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)at(n,r,e,i[t]);be&&Ie.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];it(b,e,n,n.viewport)}}else r.length>0&&at(n,r,e,t),be&&Ie.render(e),it(b,e,t)}N!==null&&M===0&&(B.updateMultisampleRenderTarget(N),B.updateRenderTargetMipmap(N)),r&&w.end(T),e.isScene===!0&&e.onAfterRender(T,e,t),Ve.resetDefaultState(),P=-1,ee=null,C.pop(),C.length>0?(x=C[C.length-1],B.setTextureUnits(x.state.textureUnits),me===!0&&Pe.setGlobalState(T.clippingPlanes,x.state.camera)):x=null,S.pop(),b=S.length>0?S[S.length-1]:null,D!==null&&D.renderEnd()};function rt(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)x.pushLight(e),e.castShadow&&x.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?pe:fe;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&ve.setFromMatrixPosition(e.matrixWorld).applyMatrix4(ge);let i=ke.update(e),a=e.material;a.visible&&b.push(e,i,a,n,ve.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?pe:fe;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=ke.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),ve.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),ve.copy(e.boundingSphere.center)),ve.applyMatrix4(e.matrixWorld).applyMatrix4(ge)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&b.push(e,i,c,n,ve.z,s,t)}}else a.visible&&b.push(e,i,a,n,ve.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)rt(i[e],t,n,r)}function it(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;x.setupLightsView(n),me===!0&&Pe.setGlobalState(T.clippingPlanes,n),r&&R.viewport(F.copy(r)),i.length>0&&ot(i,t,n),a.length>0&&ot(a,t,n),o.length>0&&ot(o,t,n),R.buffers.depth.setTest(!0),R.buffers.depth.setMask(!0),R.buffers.color.setMask(!0),R.setPolygonOffset(!1)}function at(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[r.id]===void 0){let e=Ce.has(`EXT_color_buffer_half_float`)||Ce.has(`EXT_color_buffer_float`);x.state.transmissionRenderTarget[r.id]=new C1(1,1,{generateMipmaps:!0,type:e?xg:mg,minFilter:pg,samples:Math.max(4,we.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:u1.workingColorSpace})}let a=x.state.transmissionRenderTarget[r.id],o=r.viewport||F;a.setSize(o.z*T.transmissionResolutionScale,o.w*T.transmissionResolutionScale);let s=T.getRenderTarget(),c=T.getActiveCubeFace(),l=T.getActiveMipmapLevel();T.setRenderTarget(a),T.getClearColor(ne),re=T.getClearAlpha(),re<1&&T.setClearColor(0xffffff,.5),T.clear(),be&&Ie.render(n);let u=T.toneMapping;T.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),x.setupLightsView(r),me===!0&&Pe.setGlobalState(T.clippingPlanes,r),ot(e,n,r),B.updateMultisampleRenderTarget(a),B.updateRenderTargetMipmap(a),Ce.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,st(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(B.updateMultisampleRenderTarget(a),B.updateRenderTargetMipmap(a))}T.setRenderTarget(s,c,l),T.setClearColor(ne,re),d!==void 0&&(r.viewport=d),T.toneMapping=u}function ot(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&st(o,t,n,s,l,c)}}function st(e,t,n,r,i,a){D!==null&&i.isNodeMaterial&&D.setObject(e,i),e.onBeforeRender(T,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(T,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=2):T.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(T,t,n,r,i,a)}function ct(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function lt(e,t,n){t.isScene!==!0&&(t=ye);let r=z.get(e),i=x.state.lights,a=x.state.shadowsArray,o=i.state.version,s=Ae.getParameters(e,i.state,a,t,n,x.state.lightProbeGridArray),c=Ae.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Ee.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,Je),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return ft(e,s),d}else s.uniforms=Ae.getUniforms(e),D!==null&&e.isNodeMaterial&&D.build(e,n,s),e.onBeforeCompile(s,T),d=Ae.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Pe.uniform),ft(e,s),r.needsLights=ht(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=ct(x.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function ut(e,t,n,r,i){let a=z.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=lt(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function dt(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=i3.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function ft(e,t){let n=z.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function pt(e,t,n,r,i){t.isScene!==!0&&(t=ye),B.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=N===null?T.outputColorSpace:N.isXRRenderTarget===!0?N.texture.colorSpace:u1.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Ee.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(N===null||N.isXRRenderTarget===!0)&&(h=T.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=z.get(r),b=x.state.lights;if(me===!0&&(he===!0||e!==ee)){let t=e===ee&&r.id===P;Pe.setState(r,e,t)}let S=!1,C=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==b.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?S=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==Pe.numPlanes||v.numIntersection!==Pe.numIntersection)?S=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===ct(x.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(C=!0):S=!0:S=!0:(S=!0,v.__version=r.version);let w=v.currentProgram;(S===!0||C===!0)&&(w=C===!0?ut(r,t,i,s,h):lt(r,t,i),D&&r.isNodeMaterial&&D.onUpdateProgram(r,w,v));let E=!1,O=!1,k=!1,A=w.getUniforms(),j=v.uniforms;if(R.useProgram(w.program)&&(E=!0,O=!0,k=!0),r.id!==P&&(P=r.id,O=!0),E||ee!==e){R.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),A.setValue(L,`projectionMatrix`,e.projectionMatrix),A.setValue(L,`viewMatrix`,e.matrixWorldInverse);let t=A.map.cameraPosition;t!==void 0&&t.setValue(L,_e.setFromMatrixPosition(e.matrixWorld)),we.logarithmicDepthBuffer&&A.setValue(L,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&A.setValue(L,`isOrthographic`,e.isOrthographicCamera===!0),ee!==e&&(ee=e,O=!0,k=!0)}if(v.needsLights&&(b.state.sunShadowMap.length>0&&A.setValue(L,`sunShadowMap`,b.state.sunShadowMap,B),b.state.directionalShadowMap.length>0&&A.setValue(L,`directionalShadowMap`,b.state.directionalShadowMap,B),b.state.spotShadowMap.length>0&&A.setValue(L,`spotShadowMap`,b.state.spotShadowMap,B),b.state.pointShadowMap.length>0&&A.setValue(L,`pointShadowMap`,b.state.pointShadowMap,B)),i.isSkinnedMesh){A.setOptional(L,i,`bindMatrix`),A.setOptional(L,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),A.setValue(L,`boneTexture`,e.boneTexture,B))}i.isBatchedMesh&&(A.setOptional(L,i,`batchingTexture`),A.setValue(L,`batchingTexture`,i._matricesTexture,B),A.setOptional(L,i,`batchingIdTexture`),A.setValue(L,`batchingIdTexture`,i._indirectTexture,B),A.setOptional(L,i,`batchingColorTexture`),i._colorsTexture!==null&&A.setValue(L,`batchingColorTexture`,i._colorsTexture,B));let M=n.morphAttributes;if((M.position!==void 0||M.normal!==void 0||M.color!==void 0)&&Le.update(i,n,w),(O||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,A.setValue(L,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(j.envMapIntensity.value=t.environmentIntensity),j.dfgLUT!==void 0&&(j.dfgLUT.value=x6()),O){if(A.setValue(L,`toneMappingExposure`,T.toneMappingExposure),v.needsLights&&mt(j,k),a&&r.fog===!0&&je.refreshFogUniforms(j,a),je.refreshMaterialUniforms(j,r,oe,ae,x.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=y,t=0;for(let n of x.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;j.probesSH.value=e.textures,j.probesMin.value=e.min,j.probesMax.value=e.max,j.probesResolution.value=e.resolution}i3.upload(L,dt(v),j,B)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(i3.upload(L,dt(v),j,B),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&A.setValue(L,`center`,i.center),A.setValue(L,`modelViewMatrix`,i.modelViewMatrix),A.setValue(L,`normalMatrix`,i.normalMatrix),A.setValue(L,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];He.update(n,w),He.bind(n,w)}}return w}function mt(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function ht(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return M},this.getRenderTarget=function(){return N},this.setRenderTargetTextures=function(e,t,n){let r=z.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),z.get(e.texture).__webglTexture=t,z.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=z.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){N=e,j=t,M=n;let r=null,i=!1,a=!1;if(e){let o=z.get(e);if(o.__useDefaultFramebuffer!==void 0){R.bindFramebuffer(L.FRAMEBUFFER,o.__webglFramebuffer),F.copy(e.viewport),I.copy(e.scissor),te=e.scissorTest,R.viewport(F),R.scissor(I),R.setScissorTest(te),P=-1;return}if(o.__webglFramebuffer===void 0)B.setupRenderTarget(e);else if(o.__hasExternalTextures)B.rebindTextures(e,z.get(e.texture).__webglTexture,z.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&z.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);B.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=z.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&B.useMultisampledRTT(e)===!1?z.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,F.copy(e.viewport),I.copy(e.scissor),te=e.scissorTest}else F.copy(le).multiplyScalar(oe).floor(),I.copy(ue).multiplyScalar(oe).floor(),te=de;if(n!==0&&(r=O),R.bindFramebuffer(L.FRAMEBUFFER,r)&&R.drawBuffers(e,r),R.viewport(F),R.scissor(I),R.setScissorTest(te),i){let r=z.get(e.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=z.get(e.textures[t]);L.framebufferTextureLayer(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=z.get(e.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,t.__webglTexture,n)}P=-1};function gt(e){let t=z.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=we.textureFormatReadable(e.format),t.__typeReadable=we.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){X(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=z.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){R.bindFramebuffer(L.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&L.readBuffer(L.COLOR_ATTACHMENT0+s);let u=gt(o);if(u.__formatReadable===!1){X(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){X(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&L.readPixels(t,n,r,i,Be.convert(c),Be.convert(l),a)}finally{let e=N===null?null:z.get(N).__webglFramebuffer;R.bindFramebuffer(L.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=z.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){R.bindFramebuffer(L.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&L.readBuffer(L.COLOR_ATTACHMENT0+s);let d=gt(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=L.createBuffer();L.bindBuffer(L.PIXEL_PACK_BUFFER,f),L.bufferData(L.PIXEL_PACK_BUFFER,a.byteLength,L.STREAM_READ),L.readPixels(t,n,r,i,Be.convert(l),Be.convert(u),0),L.bindBuffer(L.PIXEL_PACK_BUFFER,null);let p=N===null?null:z.get(N).__webglFramebuffer;R.bindFramebuffer(L.FRAMEBUFFER,p);let m=L.fenceSync(L.SYNC_GPU_COMMANDS_COMPLETE,0);return L.flush(),await H_(L,m,4),L.bindBuffer(L.PIXEL_PACK_BUFFER,f),L.getBufferSubData(L.PIXEL_PACK_BUFFER,0,a),L.bindBuffer(L.PIXEL_PACK_BUFFER,null),L.deleteBuffer(f),L.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;B.setTexture2D(e,0),L.copyTexSubImage2D(L.TEXTURE_2D,n,0,0,o,s,i,a),R.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=Be.convert(t.format),_=Be.convert(t.type),v;t.isData3DTexture?(B.setTexture3D(t,0),v=L.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(B.setTexture2DArray(t,0),v=L.TEXTURE_2D_ARRAY):(B.setTexture2D(t,0),v=L.TEXTURE_2D),R.activeTexture(L.TEXTURE0),R.pixelStorei(L.UNPACK_FLIP_Y_WEBGL,t.flipY),R.pixelStorei(L.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),R.pixelStorei(L.UNPACK_ALIGNMENT,t.unpackAlignment);let y=R.getParameter(L.UNPACK_ROW_LENGTH),b=R.getParameter(L.UNPACK_IMAGE_HEIGHT),x=R.getParameter(L.UNPACK_SKIP_PIXELS),S=R.getParameter(L.UNPACK_SKIP_ROWS),C=R.getParameter(L.UNPACK_SKIP_IMAGES);R.pixelStorei(L.UNPACK_ROW_LENGTH,h.width),R.pixelStorei(L.UNPACK_IMAGE_HEIGHT,h.height),R.pixelStorei(L.UNPACK_SKIP_PIXELS,l),R.pixelStorei(L.UNPACK_SKIP_ROWS,u),R.pixelStorei(L.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=z.get(e),r=z.get(t),h=z.get(n.__renderTarget),g=z.get(r.__renderTarget);R.bindFramebuffer(L.READ_FRAMEBUFFER,h.__webglFramebuffer),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,z.get(e).__webglTexture,i,d+n),L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,z.get(t).__webglTexture,a,m+n)),L.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,L.DEPTH_BUFFER_BIT,L.NEAREST);R.bindFramebuffer(L.READ_FRAMEBUFFER,null),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||z.has(e)){let n=z.get(e),r=z.get(t);R.bindFramebuffer(L.READ_FRAMEBUFFER,k),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,A);for(let e=0;e<c;e++)w?L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):L.framebufferTexture2D(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,n.__webglTexture,i),T?L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):L.framebufferTexture2D(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,r.__webglTexture,a),i===0?T?L.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):L.copyTexSubImage2D(v,a,f,p,l,u,o,s):L.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,L.COLOR_BUFFER_BIT,L.NEAREST);R.bindFramebuffer(L.READ_FRAMEBUFFER,null),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?L.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?L.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):L.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?L.texSubImage2D(L.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?L.compressedTexSubImage2D(L.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):L.texSubImage2D(L.TEXTURE_2D,a,f,p,o,s,g,_,h);R.pixelStorei(L.UNPACK_ROW_LENGTH,y),R.pixelStorei(L.UNPACK_IMAGE_HEIGHT,b),R.pixelStorei(L.UNPACK_SKIP_PIXELS,x),R.pixelStorei(L.UNPACK_SKIP_ROWS,S),R.pixelStorei(L.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&L.generateMipmap(v),R.unbindTexture()},this.initRenderTarget=function(e){z.get(e).__webglFramebuffer===void 0&&B.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?B.setTextureCube(e,0):e.isData3DTexture?B.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?B.setTexture2DArray(e,0):B.setTexture2D(e,0),R.unbindTexture()},this.resetState=function(){j=0,M=0,N=null,R.reset(),Ve.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return N_}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=u1._getDrawingBufferColorSpace(e),t.unpackColorSpace=u1._getUnpackColorSpace()}},C6=1.6,w6=1.8,T6=1.45,E6=.0025,D6=(e,t,n)=>Math.min(n,Math.max(t,e));function O6(e,t){return{x:e.x,y:C6+t.y,z:e.z,yaw:e.yaw+t.yaw,pitch:D6(e.pitch+t.pitch,-1.45,T6),roll:t.roll}}function k6(e){let t=Math.PI*2;return e-t*Math.floor((e+Math.PI)/t)}function A6(e,t,n,r=E6){return{...e,yaw:k6(e.yaw-t*r),pitch:D6(e.pitch-n*r,-1.45,T6)}}function j6(e,t,n){let r=n.radius,i=n.room,a=D6(e,i.minX+r,i.maxX-r),o=D6(t,i.minZ+r,i.maxZ-r);for(let e of n.obstacles){let t=e.minX-r,n=e.maxX+r,s=e.minZ-r,c=e.maxZ+r;if(a<=t||a>=n||o<=s||o>=c)continue;let l=(e,t,n)=>e>=t+r&&e<=n-r,u=[{d:a-t,x:t,z:o},{d:n-a,x:n,z:o},{d:o-s,x:a,z:s},{d:c-o,x:a,z:c}].filter(e=>l(e.x,i.minX,i.maxX)&&l(e.z,i.minZ,i.maxZ));if(u.length===0)continue;let d=u.reduce((e,t)=>t.d<e.d?t:e);a=d.x,o=d.z}return{x:D6(a,i.minX+r,i.maxX-r),z:D6(o,i.minZ+r,i.maxZ-r)}}function M6(e,t,n,r,i=w6){let a=Math.hypot(t.forward,t.strafe);if(a===0||n<=0)return e;let o=i*n/1e3,s=t.forward/a,c=t.strafe/a,l=Math.sin(e.yaw),u=Math.cos(e.yaw),d=(-l*s+u*c)*o,f=(-u*s-l*c)*o,p=Math.max(1,Math.ceil(o/(r.radius/2))),m=e.x,h=e.z;for(let e=0;e<p;e++){let e=j6(m+d/p,h+f/p,r);m=e.x,h=e.z}return{...e,x:m,z:h}}function N6(e){try{let t=e.getContext(`webgl2`,{antialias:!0,alpha:!1,powerPreference:`high-performance`});return t===null||t.isContextLost?.()===!0?null:t}catch{return null}}var P6={set:(e,t)=>globalThis.setTimeout(e,t),clear:e=>globalThis.clearTimeout(e)};function F6(e,t){let n=t.timers??P6,r=t.graceMs??3e3,i=new AbortController,a=`ok`,o=null,s=()=>{o!==null&&n.clear(o),o=null};return e.addEventListener(`webglcontextlost`,e=>{a!==`gaveUp`&&(e.preventDefault(),a!==`lost`&&(a=`lost`,o=n.set(()=>{o=null,a=`gaveUp`,i.abort(),t.onGaveUp()},r),t.onLost()))},{signal:i.signal}),e.addEventListener(`webglcontextrestored`,()=>{a===`lost`&&(s(),a=`ok`,t.onRestored())},{signal:i.signal}),{get state(){return a},dispose(){s(),i.abort()}}}var I6=Object.freeze({minX:-3,maxX:3,minZ:-3,maxZ:3,height:2.8}),L6=.3,R6=2.5,z6=35*Math.PI/180;function B6(e,t,n){let r=n.x-e,i=n.z-t;return{x:e,z:t,yaw:Math.atan2(-r,-i),pitch:Math.atan2(n.y-C6,Math.hypot(r,i))}}var V6=1.1;function H6(e,t,n,r){let i={...n,y:V6};return Object.freeze({id:e,desk:Object.freeze(t),target:Object.freeze(i),stand:Object.freeze(B6(r.x,r.z,i))})}var U6=Object.freeze([H6(`authorisation`,{minX:-2,maxX:-.4,minZ:-2.9,maxZ:-2.1},{x:-1.2,z:-2.6},{x:-1.2,z:-1.2}),H6(`disputes`,{minX:.4,maxX:2,minZ:-2.9,maxZ:-2.1},{x:1.2,z:-2.6},{x:1.2,z:-1.2}),H6(`settlement`,{minX:2.1,maxX:2.9,minZ:-.6,maxZ:1},{x:2.6,z:.2},{x:1.2,z:.2}),H6(`applications`,{minX:-2.9,maxX:-2.1,minZ:-.6,maxZ:1},{x:-2.6,z:.2},{x:-1.2,z:.2}),H6(`ledger`,{minX:.4,maxX:2,minZ:2.1,maxZ:2.9},{x:1.2,z:2.6},{x:1.2,z:1.2})]),W6=Object.freeze({room:I6,obstacles:U6.map(e=>e.desk),radius:L6}),G6=Object.freeze(B6(-1.2,2.2,U6[0].target));function K6(e){let t=U6.find(t=>t.id===e);if(t===void 0)throw RangeError(`no station ${JSON.stringify(e)} in the garage`);return t}function q6(e,t,n=R6){let r=Math.cos(e.pitch),i=-Math.sin(e.yaw)*r,a=Math.sin(e.pitch),o=-Math.cos(e.yaw)*r,s=null,c=1/0;for(let r of t){let t=r.target.x-e.x,l=r.target.y-C6,u=r.target.z-e.z,d=Math.hypot(t,l,u);if(d===0||d>n)continue;let f=(i*t+a*l+o*u)/d,p=Math.acos(Math.min(1,Math.max(-1,f)));p<=z6&&p<c&&(s=r.id,c=p)}return s}var J6=(e,t=.85,n=.05)=>new ry({color:e,roughness:t,metalness:n});function Y6(e,t,n,r,i,a,o,s){let c=new Ov(new Uv(e,t,n),r);return c.position.set(i,a,o),s.add(c),c}function X6(e,t,n,r){let i=e.createElement(`canvas`);i.width=t,i.height=n;let a=i.getContext(`2d`);if(a===null)return null;r(a);let o=new zv(i);return o.colorSpace=D_,o}var Z6=`-apple-system, "Segoe UI", Roboto, Arial, sans-serif`;function Q6(e,t,n){return X6(e,512,320,e=>{e.fillStyle=`#0d1a24`,e.fillRect(0,0,512,320),e.fillStyle=`#ffcf6e`,e.font=`bold 40px ${Z6}`,e.fillText(`${n}`,28,64),e.fillStyle=`#e8eef5`,e.font=`bold 38px ${Z6}`;let r=t.split(` `),i=``,a=140;for(let t of r){let n=i===``?t:`${i} ${t}`;e.measureText(n).width>456&&i!==``?(e.fillText(i,28,a),i=t,a+=48):i=n}e.fillText(i,28,a),e.fillStyle=`#9fb0c3`,e.font=`28px ${Z6}`,e.fillText(`E or click to open`,28,290)})}function $6(e,t,n,r){let i=new e0;i.userData.station=t.id;let a=t.desk,o=a.maxX-a.minX,s=a.maxZ-a.minZ,c=(a.minX+a.maxX)/2,l=(a.minZ+a.maxZ)/2,u=J6(7033398,.8),d=J6(2830131,.5,.6);Y6(o,.05,s,u,c,.75,l,i);for(let[e,t]of[[a.minX+.05,a.minZ+.05],[a.maxX-.05,a.minZ+.05],[a.minX+.05,a.maxZ-.05],[a.maxX-.05,a.maxZ-.05]])Y6(.05,.75,.05,d,e,.375,t,i);let f=t.target,p=Math.atan2(t.stand.x-f.x,t.stand.z-f.z),m=new e0;m.position.set(f.x,f.y,f.z),m.rotation.y=p,Y6(.08,.3,.08,d,0,-.2,-.04,m),Y6(.66,.44,.04,J6(1382428,.6,.2),0,0,-.03,m);let h=Q6(e,n,r),g=new Ov(new Gv(.6,.375),new ry({color:0xffffff,map:h,emissive:new s0(0xffffff),emissiveMap:h,emissiveIntensity:.6,roughness:.4}));g.position.z=0,m.add(g),i.add(m);let _={x:Math.sin(p),z:Math.cos(p)},v=Y6(.42,.02,.14,J6(1909808),f.x+_.x*.3,.785,f.z+_.z*.3,i);return v.rotation.y=p,i}function eb(e){let t=new u0;t.background=new s0(724240);let n=I6.maxX-I6.minX,r=I6.maxZ-I6.minZ,i=I6.height,a=new Ov(new Gv(n,r),J6(2763822,.95));a.rotation.x=-Math.PI/2,t.add(a);let o=new Ov(new Gv(n,r),J6(1842978,1));o.rotation.x=Math.PI/2,o.position.y=i,t.add(o);let s=new Ov(new Gv(.12,4),J6(0xb59a3a,.9));s.rotation.x=-Math.PI/2,s.position.set(0,.002,.6),t.add(s);let c=J6(3883078);Y6(n,i,.1,c,0,i/2,I6.minZ-.05,t),Y6(.1,i,r,c,I6.maxX+.05,i/2,0,t),Y6(.1,i,r,c,I6.minX-.05,i/2,0,t);for(let e=0;e<16;e++)Y6(n,.17,.06,J6(e%2==1?5857384:5265246,.6,.4),0,.09+e*.175,I6.maxZ+.03,t);let l=X6(e,256,192,e=>{e.fillStyle=`#8a6d4b`,e.fillRect(0,0,256,192),e.fillStyle=`#5b452e`;for(let t=8;t<256;t+=16)for(let n=8;n<192;n+=16)e.fillRect(t-2,n-2,4,4);e.fillStyle=`#c0392b`,e.fillRect(180,50,36,80),e.fillStyle=`#2b2f33`,e.fillRect(40,30,8,110),e.fillRect(90,30,14,70)}),u=new Ov(new Gv(1.4,1.05),new ry({map:l,roughness:.9}));u.position.set(-1.2,1.95,I6.minZ+.01),t.add(u);let d=X6(e,512,320,e=>{e.fillStyle=`#eef1f2`,e.fillRect(0,0,512,320),e.fillStyle=`#1d3f8a`,e.font=`bold 30px ${Z6}`,e.fillText(`How a payment moves`,24,50),e.font=`24px ${Z6}`,[`Card → Me → Network → Issuer`,`Settle by 17:00`,`Reserve ≠ collateral`].forEach((t,n)=>e.fillText(t,24,120+n*60))}),f=new Ov(new Gv(1.4,.875),new ry({map:d,roughness:.5}));f.position.set(1.2,1.95,I6.minZ+.01),t.add(f),Y6(1.2,.04,.12,new ry({color:0xfff4d6,emissive:new s0(0xfff4d6),emissiveIntensity:1}),0,i-.03,-.4,t),t.add(new Dy(0xdfe8f5,2763822,1.1)),t.add(new Uy(0xffffff,.35));let p=new Vy(0xffe6bf,18,12,1.6);p.position.set(0,i-.2,-.4),t.add(p);let m=new Map;return U6.forEach((n,r)=>{let i=$6(e,n,sd.find(e=>e.id===n.id)?.name??n.id,r+1);t.add(i),m.set(n.id,i)}),{scene:t,stations:m}}var tb=Object.freeze({KeyW:{forward:1,strafe:0},ArrowUp:{forward:1,strafe:0},KeyS:{forward:-1,strafe:0},ArrowDown:{forward:-1,strafe:0},KeyA:{forward:0,strafe:-1},ArrowLeft:{forward:0,strafe:-1},KeyD:{forward:0,strafe:1},ArrowRight:{forward:0,strafe:1}}),nb=Object.freeze(Object.fromEntries(sd.map((e,t)=>[`Digit${t+1}`,e.id]))),rb=e=>Math.sign(e);function ib(e){let t=0,n=0,r=new Set;for(let i of e){let e=tb[i];if(e===void 0)continue;let a=`${e.forward},${e.strafe}`;r.has(a)||(r.add(a),t+=e.forward,n+=e.strafe)}return{forward:rb(t),strafe:rb(n)}}function ab(e){return nb[e.replace(/^Numpad/,`Digit`)]??null}function ob(e){return typeof HTMLElement>`u`||!(e instanceof HTMLElement)?!1:e.isContentEditable||[`INPUT`,`TEXTAREA`,`SELECT`].includes(e.tagName)}var sb=class{held=new Set;doc;canvas;hooks;releasing=!1;controller=new AbortController;constructor(e,t,n){this.doc=e,this.canvas=t,this.hooks=n;let r=this.controller.signal;e.addEventListener(`keydown`,e=>this.keydown(e),{signal:r}),e.addEventListener(`keyup`,e=>this.held.delete(e.code),{signal:r}),e.defaultView?.addEventListener(`blur`,()=>this.clear(),{signal:r}),e.addEventListener(`mousemove`,e=>{this.locked&&n.active()&&n.look(e.movementX,e.movementY)},{signal:r}),t.addEventListener(`click`,e=>this.click(e),{signal:r}),e.addEventListener(`pointerlockchange`,()=>{let e=this.locked;if(!e){let e=this.releasing;this.releasing=!1,e||n.unexpectedUnlock()}n.lockChanged(e)},{signal:r})}get locked(){return this.doc.pointerLockElement===this.canvas}get move(){return!this.hooks.active()||this.hooks.panelOpen()?{forward:0,strafe:0}:ib(this.held)}releasePointer(){this.locked&&(this.releasing=!0,this.doc.exitPointerLock())}clear(){this.held.clear()}dispose(){this.controller.abort(),this.releasePointer()}blocked(e){return!this.hooks.active()||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||ob(e.target)||this.doc.querySelector(`dialog[open]`)!==null}keydown(e){if(this.blocked(e))return;let t=ab(e.code);t===null?this.hooks.panelOpen()||(tb[e.code]===void 0?e.code===`KeyE`&&!e.repeat&&(e.preventDefault(),this.hooks.interact()):(e.preventDefault(),this.held.add(e.code))):(e.preventDefault(),this.hooks.pick(t))}click(e){if(!this.hooks.active()||e.button!==0)return;let t=e.pointerType;if(t!==`touch`&&t!==`pen`){if(this.locked)this.hooks.interact();else if(!this.hooks.clickAt(e.clientX,e.clientY)){this.hooks.beforeCapture();try{let e=this.canvas.requestPointerLock();e instanceof Promise&&e.catch(()=>void 0)}catch{}}}}},cb=Object.freeze({x:I6.maxX,y:1.85,z:1.9,width:1.5,height:.94}),lb=(e,t)=>`${e} ${t}${e===1?``:`s`}`;function ub(e){if(e.length===0)return`No decisions yet`;let t=new Map;for(let n of e){let e=t.get(n.short)??{decisions:0,mistakes:0};t.set(n.short,{decisions:e.decisions+n.decisions,mistakes:e.mistakes+n.mistakes})}let n=e=>e===`Fallback`?2**53-1:Number(e.slice(5));return[...t.entries()].sort(([e],[t])=>n(e)-n(t)).map(([e,t])=>`${e===`Fallback`?`fallback`:e}: ${t.decisions}${t.mistakes>0?` (${lb(t.mistakes,`mistake`)})`:``}`).join(` · `).replace(/^fallback/,`Fallback`)}function db(e){return e===null?[]:e.rows.slice(0,4).flatMap(e=>[{text:e.name,heading:!0},{text:`Backlog ${e.backlog} · worked today ${e.workedToday} · open incidents ${e.openIncidents.length}`,heading:!1},{text:ub(e.byRule),heading:!1},{text:`Lost: ${e.losses.map(e=>`${e.name} ${J(e.lost)}`).join(` · `)}`,heading:!1}])}var fb=`-apple-system, "Segoe UI", Roboto, Arial, sans-serif`,pb=1024,mb=640;function hb(e,t){e.fillStyle=`#f4f6f7`,e.fillRect(0,0,pb,mb),e.fillStyle=`#1b2430`,e.font=`bold 40px ${fb}`,e.textBaseline=`alphabetic`,e.fillText(`Staff board`,28,52);let n=96;for(let r of t)e.fillStyle=r.heading?`#1d3f8a`:`#1b2430`,e.font=r.heading?`bold 30px ${fb}`:`24px ${fb}`,r.heading&&(n+=8),e.fillText(r.text,28,n,968),n+=r.heading?34:30}var gb=class{mesh;canvas;texture;drawn=null;constructor(e,t){this.canvas=e.createElement(`canvas`),this.canvas.width=pb,this.canvas.height=mb;let n=this.canvas.getContext(`2d`);this.texture=n===null?null:new zv(this.canvas),this.texture!==null&&(this.texture.colorSpace=D_);let r=new ry(this.texture===null?{color:0xf4f6f7,roughness:.6}:{map:this.texture,roughness:.6});this.mesh=new Ov(new Gv(cb.width,cb.height),r),this.mesh.position.set(cb.x-.01,cb.y,cb.z),this.mesh.rotation.y=-Math.PI/2,this.mesh.name=`staff-board`,this.mesh.userData.board=!0,this.mesh.visible=!1;let i=new e0;i.add(this.mesh),t.add(i)}sync(e){let t=JSON.stringify(e);if(t===this.drawn)return!1;this.drawn=t,this.mesh.visible=e.length>0;let n=this.canvas.getContext(`2d`);return n!==null&&e.length>0&&(hb(n,e),this.texture!==null&&(this.texture.needsUpdate=!0)),!0}get object(){return this.mesh}get visible(){return this.mesh.visible}},_b=1.1,vb=.45,yb=.65;function bb(e,t){let n=K6(e),r=n.stand.x-n.target.x,i=n.stand.z-n.target.z,a=Math.hypot(r,i),o=r/a,s=i/a,c=-s,l=o,u=vb+yb*t;return{x:n.target.x+o*u+c*_b,z:n.target.z+s*u+l*_b,yaw:Math.atan2(o,s)}}var xb=e=>new ry({color:e,roughness:.8,metalness:.05});function Sb(e,t,n,r,i,a,o,s){let c=new Ov(new Uv(e,t,n),r);return c.position.set(i,a,o),s.add(c),c}function Cb(e,t){let n=e.createElement(`canvas`);n.width=256,n.height=64;let r=n.getContext(`2d`);if(r===null)return null;r.fillStyle=`#f4efe6`,r.fillRect(0,0,256,64),r.fillStyle=`#1b2430`,r.font=`bold 28px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`,r.textAlign=`center`,r.textBaseline=`middle`,r.fillText(t,128,34,240);let i=new zv(n);return i.colorSpace=D_,i}var wb=[4160684,0xb5523b,5999706,9071536,0xc9a227];function Tb(e,t,n){let r=new e0;r.name=`staff:${t.id}`,r.userData.staff=t.id;let i=xb(9136712);Sb(.5,.04,.4,i,0,.72,-.25,r);for(let[e,t]of[[-.22,-.08],[.22,-.08],[-.22,-.42],[.22,-.42]])Sb(.03,.7,.03,i,e,.35,t,r);let a=xb(2764598);Sb(.3,.015,.2,a,0,.75,-.22,r);let o=Sb(.3,.2,.012,a,0,.85,-.33,r);o.rotation.x=-.25;let s=Cb(e,t.name),c=new Ov(new Uv(.22,.055,.01),s===null?xb(0xf4efe6):new ry({map:s,roughness:.9}));c.position.set(0,.77,-.07),r.add(c);let l=xb(3159099);Sb(.4,.05,.4,l,0,.45,.15,r),Sb(.4,.45,.05,l,0,.7,.35,r);let u=xb(wb[n%wb.length]),d=new Ov(new Wv(.16,.18,.55,12),u);d.position.set(0,.75,.15),r.add(d);let f=new Ov(new Kv(.11,16,12),xb(0xd9a77c));return f.position.set(0,1.15,.13),r.add(f),r}var Eb=class{root=new e0;doc;drawn=``;constructor(e,t){this.doc=e,this.root.name=`staff`,t.add(this.root)}sync(e){let t=e.map(e=>`${e.id}@${e.station}`).join(`|`);if(t===this.drawn)return!1;this.drawn=t;for(let e of[...this.root.children])this.root.remove(e);let n=new Map;return e.forEach((e,t)=>{let r=n.get(e.station)??0;n.set(e.station,r+1);let i=bb(e.station,r),a=Tb(this.doc,e,t);a.position.set(i.x,0,i.z),a.rotation.y=i.yaw,this.root.add(a)}),!0}get ids(){return this.root.children.map(e=>e.userData.staff)}};function Db(e,t){let n=k6(t-e);return n===-Math.PI?Math.PI:n}var Ob=e=>e*e*(3-2*e),kb=class{from;to;turn;elapsed;current;constructor(e,t,n){this.from=e,this.to=t,this.turn=Db(e.yaw,t.yaw),this.elapsed=n?600:0,this.current=n?t:e}get pose(){return this.current}get done(){return this.elapsed>=600}advance(e){if(this.done)return;if(this.elapsed+=e,this.done){this.current=this.to;return}let t=Ob(this.elapsed/600),n=this.from;this.current={x:n.x+(this.to.x-n.x)*t,z:n.z+(this.to.z-n.z)*t,yaw:k6(n.yaw+this.turn*t),pitch:n.pitch+(this.to.pitch-n.pitch)*t}}},Ab=e=>sd.find(t=>t.id===e)?.name??e,jb=100,Mb={color:724240,near:4,far:14},Nb=512;function Pb(e){e.scene.traverse(e=>{e instanceof Ov?(e.castShadow=!0,e.receiveShadow=!0):e instanceof Vy&&(e.shadow.mapSize.set(Nb,Nb),e.shadow.bias=-.002)})}function Fb(e,t){let n=e.createElement(`canvas`);n.className=`view3d`,n.setAttribute(`role`,`img`),n.setAttribute(`aria-label`,`The garage, seen in first person`);let r=N6(n);if(r===null)return null;let i;try{i=new S6({canvas:n,context:r,antialias:!0})}catch{return null}let a=e.defaultView,o=eb(e),s=new Eb(e,o.scene),c=[],l=new gb(e,o.scene),u=[];Pb(o);let d=new ig(t.quality),f=new Yh;f.setRunning(!1);let p=new l0(Mb.color,Mb.near,Mb.far),m=new zy(t.fov,1,.05,30);m.rotation.order=`YXZ`;let h=Wp(e),g=t.panels,_=G6,v=null,y=!1,b=null,x=null,S=0,C=0,w=null,T=null,E=!0,D=!1,O=!1,k=()=>{let e=Math.max(1,a?.innerWidth??1),t=Math.max(1,a?.innerHeight??1);(e!==S||t!==C)&&(E=!0,S=e,C=t,i.setPixelRatio(tg(a?.devicePixelRatio??1,d.quality)),i.setSize(e,t,!1),m.aspect=e/t,m.updateProjectionMatrix())},A=()=>{let e=d.quality;i.shadowMap.enabled=e.shadows,i.shadowMap.autoUpdate=!1,i.shadowMap.needsUpdate=!0,i.toneMapping=e.effects?4:0,o.scene.fog=e.effects?p:null,o.scene.traverse(t=>{if(t instanceof Vy&&(t.castShadow=e.shadows),t instanceof Ov)for(let e of Array.isArray(t.material)?t.material:[t.material])e.needsUpdate=!0}),S=0,C=0,E=!0};A();let j=e=>{v=new kb(_,K6(e).stand,t.reducedMotion()),I.releasePointer(),I.clear(),te?.clear(),g.openStation(e)||g.closePanels()},M=new s2,N=[...o.stations.values()],P=e=>{for(let t=e;t!==null;t=t.parent){let e=t.userData.station;if(e!==void 0)return e}return null},ee=(e,t)=>{let r=n.getBoundingClientRect();if(r.width===0||r.height===0)return null;let i=new n1((e-r.left)/r.width*2-1,-((t-r.top)/r.height)*2+1);M.setFromCamera(i,m);let a=l.visible?[...N,l.object]:N,o=M.intersectObjects(a,!0)[0];return o===void 0?null:o.object.userData.board===!0?`board`:P(o.object)},F=()=>{I.releasePointer(),I.clear(),te?.clear(),g.openBoard()||g.closePanels()},I=new sb(e,n,{active:()=>y,panelOpen:()=>g.openPanel()!==null,look:(e,t)=>{v===null&&(_=A6(_,e,t))},interact:()=>{let e=q6(_,U6);e!==null&&j(e)},pick:j,clickAt:(e,t)=>{let n=ee(e,t);return n!==null&&(n===`board`?F():j(n),!0)},beforeCapture:()=>g.closePanels(),unexpectedUnlock:()=>t.onEscape(),lockChanged:()=>void 0}),te=t.touch?new zh(e,n,{active:()=>y,panelOpen:()=>g.openPanel()!==null,look:(e,t)=>{v===null&&(_=A6(_,e,t,Ph))},tap:(e,t)=>{let n=ee(e,t);n===`board`?F():n===null?g.closePanels():j(n)}}):null;te!==null&&h.element.append(te.element);let ne=()=>{if(O)return;k();let e=O6(_,t.reducedMotion()?Bh:f.offset);m.position.set(e.x,e.y,e.z),m.rotation.set(e.pitch,e.yaw,e.roll),i.render(o.scene,m),w=_,T=f.offset,E=!1};i.compile(o.scene,m),ne();let re=F6(n,{onLost:()=>{O=!0},onRestored:()=>{let r=N6(n);if(r!==null){i.dispose();try{i=new S6({canvas:n,context:r,antialias:!0})}catch{t.onContextGaveUp();return}o=eb(e),s=new Eb(e,o.scene),s.sync(c),l=new gb(e,o.scene),l.sync(u),Pb(o),N=[...o.stations.values()],A(),O=!1,i.compile(o.scene,m),ne()}},onGaveUp:()=>t.onContextGaveUp()}),ie=e=>{if(b=null,!y)return;let n=x===null?null:e-x,r=n===null?0:Math.min(jb,n);x=e,n!==null&&D&&d.sample(n)&&A(),k();let i=_;if(v!==null)v.advance(r),_=v.pose,v.done&&(v=null);else{let e=I.move,t=te?.walking;_=e.forward!==0||e.strafe!==0||t===void 0?M6(_,e,r,W6):M6(_,t.move,r,W6,w6*t.speed)}let o=v===null&&_!==i?Math.hypot(_.x-i.x,_.z-i.z):0;f.update(r,o,t.reducedMotion()),te?.sync();let s=g.openPanel(),c=s===null?q6(_,U6):null;h.update({locked:I.locked,inView:c===null?null:Ab(c),hasWork:c!==null&&g.hasPanel(c),panel:s,touch:te!==null}),D=E||_!==w||f.offset!==T,D&&ne(),b=a?.requestAnimationFrame(ie)??null},ae={canvas:n,overlay:h.element,setRunning(e){e!==y&&(y=e,f.setRunning(y),y?(x=null,D=!1,b=a?.requestAnimationFrame(ie)??null):(b!==null&&a?.cancelAnimationFrame(b),b=null,I.releasePointer(),I.clear(),te?.sync()))},setFov(e){m.fov!==e&&(m.fov=e,m.updateProjectionMatrix(),E=!0)},setQuality(e){d.setSetting(e)&&A()},get renderQuality(){return d.quality},shake(e){f.shake(e,t.reducedMotion())},pick:j,setStaff(e){c=e,s.sync(c)&&(Pb(o),A())},setBoard(e){u=e,l.sync(e)&&(E=!0)},draw:ne,dispose(){ae.setRunning(!1),re.dispose(),I.dispose(),te?.dispose(),i.dispose(),n.remove(),h.element.remove()}};return ae}function Ib(){try{return window.localStorage}catch{return null}}function Lb(){try{return window.sessionStorage}catch{return null}}function Rb(){return crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}async function zb(e){let n=!1,r=()=>{},i=()=>null;f(window,t=>{n=!0;try{r()}catch{}Bb(e,t,i())});let a=m(Lb()),o=Ib(),s=No(o),c=s.settings,l=s.available,u=window.matchMedia(`(prefers-reduced-motion: reduce)`),d=Lh(window);document.documentElement.dataset.touch=d?`on`:`off`;let p=()=>{let e=document.documentElement;e.dataset.motion=Mo(c,u.matches)?`reduced`:`full`,e.dataset.view=c.desk2d?`2d`:`3d`};p(),u.addEventListener(`change`,p);let h=lo(Ya(crypto.getRandomValues(new Uint32Array(1))[0],S,{tutorial:!0,onboarding:Io.onboarding}),S);i=()=>h.state.seed;let g=uo(Rb()),_=null,v=!1,y=!1,b=null,x=()=>ho({desk2d:c.desk2d,fallback:b}),C=e=>e.staff.members.map(e=>({id:e.id,name:e.name,station:S.staff.roles[e.role].station})),w=[],T=[],E=e=>{let t=[e.staff,e.work.decisions,e.incidents,e.payments.items,e.disputes.items,e.settlement,e.clock.day,e.onboarding];return t.some((e,t)=>e!==w[t])&&(w=t,T=db(dp(e,S))),T},D=()=>{},O=()=>{},k=()=>_!==null&&y&&x().scene===`3d`,A=cu(window,{openPanel:()=>document.querySelector(`main .panel:not([hidden])`),topCover:()=>document.documentElement.dataset.layout===`compact`?document.querySelector(`.slim-bar`)?.getBoundingClientRect().bottom??0:0}),j=()=>{},M=()=>{},N=Fp(document,S,{layout:A,onPause:()=>j(),command:g,dispatch:e=>void h.dispatch(e),onStationOpen:e=>{k()&&_?.pick(e)},onHiringScreen:e=>D(e),onRulesBuilder:e=>O(e)}),P=So(h,S,{newSeed:()=>crypto.getRandomValues(new Uint32Array(1))[0],command:g,onboarding:Io.onboarding}),ee=Yc(o),F=Zc(ee),I=Qc(o,o===null?null:Hc(o,pc,F.kind===`current`||F.kind===`backup`?F.position:null,Xc(ee)),Xc(ee)),te=t(h,S,(e,t)=>!n&&(t===`start`?I.claim(e):I.save(e))),ne=()=>{te.start(),te.saveNow(`start`)},re=Cl(document,S),ie=ch(document,{openSaveCode:()=>M(),saveHere:()=>ne()});I.onChange(e=>ie.update(e));let ae=Vp(document,P);h.subscribe((e,t)=>{ae.update(e,P.rewindDay());let n=t.reduce((e,t)=>Math.max(e,Kh(t)),0);n>0&&_?.shake(n),_?.setStaff(C(e)),_?.setBoard(E(e))});let oe=Tm(Io.launch),se=ph(document,S,{notesHref:oe}),ce=kh(document),le=[Cu(document,`topUp`),Cu(document,`review`)];h.subscribe(e=>{for(let t of le)t.update(e)});let ue=Dh(document,S,{openFeed:()=>N.openFeed()});h.subscribe(e=>ue.update(e));let de=()=>{},fe=new po({stepMs:50,maxFrameMs:fo,onStep:e=>h.advance(e),onFrame:()=>N.update(h.state),scheduler:{request:e=>requestAnimationFrame(e),cancel:e=>cancelAnimationFrame(e)}}),pe=new yo(e=>{e&&!n?fe.start():fe.stop(),de()},document.hidden?[`title`,`hidden`]:[`title`]);pe.watchWorld(()=>de()),document.addEventListener(`visibilitychange`,()=>document.hidden?pe.hold(`hidden`):pe.release(`hidden`)),document.addEventListener(`visibilitychange`,()=>{document.hidden&&te.saveNow(`hidden`)}),window.addEventListener(`pagehide`,()=>te.saveNow(`hidden`));let me=null,he=()=>{me!==null&&clearTimeout(me),me=setTimeout(()=>{me=null,!document.hidden&&I.needsClaim()&&ne()},300)};document.addEventListener(`visibilitychange`,he),window.addEventListener(`focus`,he),D=e=>e?pe.hold(`hiring`):pe.release(`hiring`),O=e=>e?pe.hold(`rules`):pe.release(`rules`),h.subscribe(e=>{pe.running||N.update(e)});let ge=Of(document,S,{command:g,dispatch:e=>void h.dispatch(e),openHiring:()=>N.openHiring()});h.subscribe(e=>ge.update(e)),ge.update(h.state);let _e=of(document,S,{openIncidents:()=>N.openIncidents()});h.subscribe(e=>_e.update(e)),_e.update(h.state);let ve=Vm(navigator),ye=$m(document,S,{command:g,dispatch:e=>void h.dispatch(e),notesHref:oe,recordHref:Fm(Io.launch),device:ve}),be=()=>{ye.update(h.state),qi(h.state)&&h.state.bank.runEnd===null?pe.hold(`report`):pe.release(`report`)};h.subscribe(be),be();let xe=Mh(document,{command:g,dispatch:e=>void h.dispatch(e),openStation:e=>{k()?_?.pick(e):N.openStation(e)}}),L=()=>{xe.update(h.state),na(h.state)?pe.hold(`tutorial`):pe.release(`tutorial`)};h.subscribe(L),L();let Se=xh(document);Se.add(re.element,`other`),Se.add(ie.element,`other`),Se.add(xe.element,`prompt`),Se.add(ge.element,`prompt`),Se.add(_e.element,`incident`),Se.add(se.element,`other`);for(let e of le)Se.add(e.element,`bank`);Se.add(ue.element,`other`);let Ce=ru(document);Ce.append(N.stationsControl,Se.element);let we=()=>{},R=qm(document,{saveCode:()=>mm(document,{exportCode:()=>dl(h.state),importCode:ml,onLoad:e=>we(e),device:ve,inPlay:!0,idPrefix:`menu-save-code`}),notesHref:oe,recordHref:Fm(Io.launch),shareText:()=>Lm(h.state),device:ve,companyName:()=>h.state.companyName,onOpen:()=>pe.hold(`menu`),onClose:()=>pe.release(`menu`),settings:()=>({settings:c,devicePrefersReducedMotion:u.matches,remembered:s.available,renderQuality:_===null?null:ng(_.renderQuality),onChange(e,t){c=Po(o,l,c,e,t),l=Fo(o,c),p(),de()}})});window.addEventListener(`storage`,e=>{e.storageArea===o&&I.storageChanged(e.key,e.newValue)}),window.addEventListener(`storage`,e=>{e.key===`float.founder.settings`&&e.storageArea===o&&l&&(c=ko(e.newValue),p(),de())});let Te=document.createElement(`div`);Te.className=`overlay-slot`,de=()=>{if(n)return;if(!v&&!c.desk2d){if(v=!0,_=Fb(document,{panels:N,fov:c.fov,quality:c.quality,reducedMotion:()=>Mo(c,u.matches),touch:d,onEscape:()=>window.setTimeout(()=>{R.open||R.show()},100),onContextGaveUp:()=>{b=`context-lost`,Se.setIdle(null),_?.dispose(),_=null,de()}}),_!==null){document.body.prepend(_.canvas),Te.append(_.overlay);let e=Up(_.overlay);e!==null&&Se.setIdle(e),_.setStaff(C(h.state)),_.setBoard(E(h.state))}else b=`no-webgl2`}let e=k();document.documentElement.dataset.scene=e?`3d`:`none`,ce.update(x().reason),_!==null&&(e&&_.canvas.hidden&&_.draw(),_.canvas.hidden=!e,Te.hidden=!e,_.setFov(c.fov),_.setQuality(c.quality),_.setRunning(e&&pe.worldLive))},r=()=>{fe.stop(),y=!1,document.documentElement.dataset.scene=`none`;let e=_;_=null;try{e?.dispose()}finally{e?.canvas.remove(),document.pointerLockElement&&typeof document.exitPointerLock==`function`&&document.exitPointerLock()}},j=()=>R.show(),M=()=>R.showSaveCode(),we=e=>{P.restart(e),N.collapseStatus(),y&&ne(),R.close()};let z=t=>{if(t!==``){let e=h.dispatch(g(`setCompanyName`,{name:t})).find(e=>e.type===`commandRejected`);if(e!==void 0)return`Choose another company name: the ${e.reason}.`}N.collapseStatus(),N.update(h.state);for(let e of le)e.reset(h.state);return ue.reset(h.state),e.replaceChildren(ce.element,Ce,ae.element,ye.element,N.element,Te,R.element),se.deadlineShown(),document.addEventListener(`keydown`,e=>{e.key!==`Escape`||e.defaultPrevented||n||(e.preventDefault(),R.open?R.close():R.show())}),y=!0,ne(),de(),k()?requestAnimationFrame(()=>requestAnimationFrame(()=>pe.release(`title`))):pe.release(`title`),null},B=()=>{let e=Yc(o),t=Xc(e).meta===Xc(ee).meta?Zc(e):F,n=t.kind===`current`||t.kind===`backup`?t:F;(n.kind===`current`||n.kind===`backup`)&&(P.restart(n.state),z(``),n.kind===`backup`&&re.showBackup(n.state))},Ee=km(document,{canContinue:F.kind===`current`||F.kind===`backup`,preview:!Io.launch,notesHref:oe,onStart:z,onContinue:()=>B()});(F.kind===`current`||F.kind===`backup`)&&Ee.element.append(Sl(document,F.state,S)),ee.kind===`newer`&&Ee.element.append(El(document)),F.kind===`unreadable`&&Ee.element.append(Nl(document,F.code,ve)),Ee.element.append(hm(document,{importCode:ml,onLoad:e=>{we(e),z(``)},device:ve,idPrefix:`title-save-code`})),e.replaceChildren(Ee.element),a&&(F.kind===`current`||F.kind===`backup`)&&B(),window.setTimeout(()=>de(),0)}function Bb(e,t,n){let r=Zc(Yc(Ib())),i=r.kind===`current`||r.kind===`backup`,a=Hl(document,{report:u({error:s(t),build:pc,browser:l(navigator.userAgent),seed:n}),lastSave:i?yl(r.state,S):null,onReload:()=>{i&&p(Lb()),window.location.reload()},device:Vm(navigator)});e.replaceChildren(a.element),a.element.querySelector(`h2`)?.focus()}var Vb=document.getElementById(`app`);Vb!==null&&zb(Vb);