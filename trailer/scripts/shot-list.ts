// Print the scene and shot boundaries (trailer seconds): npx tsx scripts/shot-list.ts
import { SCENES, SHOTS, REPRISE_AT, ATTACK1, ATTACK2, TITLE_BEATS, TOTAL_SEC } from '../src/timing';
const r = (x: number) => x.toFixed(2);
for (const [k, [a, b]] of Object.entries(SCENES)) console.log(`scene ${k}: ${r(a)} - ${r(b)}`);
for (const [k, o] of Object.entries(SHOTS)) console.log(`${k}: ` + Object.entries(o).map(([n, t]) => `${n} ${r(t as number)}`).join(', '));
console.log('reprise', r(REPRISE_AT), 'attack1', JSON.stringify(ATTACK1), 'attack2', JSON.stringify(ATTACK2), 'hero beats', r(TITLE_BEATS[13]), r(TITLE_BEATS[15]), r(TITLE_BEATS[17]), 'total', TOTAL_SEC);
