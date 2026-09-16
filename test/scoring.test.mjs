import { CATEGORIES, PROFILES, ALL_CRITERIA } from '../src/criteria.js'
import { totalScore, rank, sensitivity, coverage, disqualifications, toCsv } from '../src/scoring.js'

const W = PROFILES.software.weights
let fails = 0
const ok = (name, cond, extra='') => { console.log((cond?'PASS':'FAIL')+' '+name+(extra?' :: '+extra:'')); if(!cond) fails++ }

console.log('criteria count:', ALL_CRITERIA.length, '| categories:', CATEGORIES.length)
ok('unique criterion ids', new Set(ALL_CRITERIA.map(c=>c.id)).size === ALL_CRITERIA.length)
ok('all profiles cover all categories', Object.values(PROFILES).every(p => CATEGORIES.every(c => typeof p.weights[c.id] === 'number')))
ok('profile weights sum to 100', Object.entries(PROFILES).every(([k,p]) => {
  const s = Object.values(p.weights).reduce((a,b)=>a+b,0); if(s!==100) console.log('   ',k,'=',s); return s===100 }))

// all 5s => 100 ; all 3s => 60 ; all 0s => 0
const mk = v => ({ name:'X', scores: Object.fromEntries(ALL_CRITERIA.map(c=>[c.id,{score:v,confidence:'verified',note:''}])) })
ok('all 5s = 100', Math.abs(totalScore(mk(5),W).value - 100) < 1e-9, String(totalScore(mk(5),W).value))
ok('all 3s = 60',  Math.abs(totalScore(mk(3),W).value - 60)  < 1e-9, String(totalScore(mk(3),W).value))
ok('all 0s = 0',   totalScore(mk(0),W).value === 0)
ok('empty = null', totalScore({name:'E',scores:{}},W).value === null)

// unassessed excluded, not zeroed
const partial = { name:'P', scores:{ [ALL_CRITERIA[0].id]:{score:5,confidence:'docs',note:''} } }
ok('partial scores 100 not near-0', Math.abs(totalScore(partial,W).value - 100) < 1e-9, String(totalScore(partial,W).value))
ok('coverage reports partial', coverage(partial).scored===1 && coverage(partial).total===ALL_CRITERIA.length)
ok('verifiedPct counts demo+ only', coverage(partial).verifiedPct===0)

// must-have gating
const mh = { [ALL_CRITERIA[0].id]: true }
ok('must-have unassessed disqualifies', disqualifications({name:'D',scores:{}}, mh, 3).length===1)
ok('must-have below threshold disqualifies', disqualifications({name:'D',scores:{[ALL_CRITERIA[0].id]:{score:2,confidence:'docs'}}}, mh, 3).length===1)
ok('must-have at threshold passes', disqualifications({name:'D',scores:{[ALL_CRITERIA[0].id]:{score:3,confidence:'docs'}}}, mh, 3).length===0)

// ranking puts DQ last even with higher score
const strong = { ...mk(5), name:'Strong' }
const strongDQ = { name:'StrongDQ', scores:{ ...mk(5).scores, [ALL_CRITERIA[0].id]:{score:1,confidence:'docs',note:''} } }
const weak = { ...mk(3), name:'Weak' }
const r = rank([strongDQ, weak, strong], W, {}, mh, 3)
ok('DQ ranked last', r[r.length-1].candidate.name==='StrongDQ', r.map(x=>x.candidate.name).join(' > '))
ok('leader is Strong', r[0].candidate.name==='Strong')

// sensitivity determinism + sanity
const a = { name:'A', scores:Object.fromEntries(ALL_CRITERIA.map(c=>[c.id,{score: c.categoryId==='integration'?5:3, confidence:'verified',note:''}])) }
const b = { name:'B', scores:Object.fromEntries(ALL_CRITERIA.map(c=>[c.id,{score: c.categoryId==='integration'?1:3, confidence:'verified',note:''}])) }
const s1 = sensitivity([a,b], W, {}, {}, 3)
const s2 = sensitivity([a,b], W, {}, {}, 3)
ok('sensitivity deterministic', JSON.stringify(s1)===JSON.stringify(s2))
ok('sensitivity picks A', s1.winner==='A', 'robustness '+s1.robustness)
ok('robust when dominant on weighted category', s1.robustness > 0.9, String(s1.robustness))
ok('sensitivity null with <2 eligible', sensitivity([a], W, {}, {}, 3)===null)

// fragile case: ai and workflow are both weighted 12 in the software profile,
// so a candidate strong on one vs the other should be near a coin flip
const c1 = { name:'C1', scores:Object.fromEntries(ALL_CRITERIA.map(c=>[c.id,{score: c.categoryId==='ai'?5:3, confidence:'verified',note:''}])) }
const c2 = { name:'C2', scores:Object.fromEntries(ALL_CRITERIA.map(c=>[c.id,{score: c.categoryId==='workflow'?5:3, confidence:'verified',note:''}])) }
const s3 = sensitivity([c1,c2], W, {}, {}, 3)
ok('fragile case detected (equal-weight categories)', s3.robustness < 0.8, 'robustness '+s3.robustness+' winner '+s3.winner)
ok('flips identified', Array.isArray(s3.flips) && s3.flips.length > 0, JSON.stringify(s3.flips.slice(0,2)))

// dominant case must still read as robust
const d1 = { name:'D1', scores:Object.fromEntries(ALL_CRITERIA.map(c=>[c.id,{score: c.categoryId==='integration'?5:2, confidence:'verified',note:''}])) }
const d2 = { name:'D2', scores:Object.fromEntries(ALL_CRITERIA.map(c=>[c.id,{score:2, confidence:'verified',note:''}])) }
ok('dominant case robust', sensitivity([d1,d2], W, {}, {}, 3).robustness === 1)

const csv = toCsv([a,b], W, {}, mh)
ok('csv has header + all criteria rows', csv.split('\n').length >= ALL_CRITERIA.length+2)
ok('csv has TOTAL row', csv.includes('TOTAL (out of 100)'))
ok('csv escapes quotes/commas', toCsv([{name:'Q,"x',scores:{}}], W, {}, {}).includes('"Q,""x'))

console.log(fails? `\n${fails} FAILURE(S)` : '\nALL TESTS PASSED')
process.exit(fails?1:0)
