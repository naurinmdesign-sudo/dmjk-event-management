// Static venue drawing traced from "DMJK Ticketed Event Layout.pdf" (863x1034 coordinates).
// Walls, tables, pillars, floor seating and stage. Seats 1-200 are in data/seats.json.
import { $ } from './utils.js';

export function drawVenue() {const W='#4b4b57';
const walls=['M15 16H849','M15 16V350','M15 409V426','M849 16V350','M849 409V426','M12 423H260','M328 423H603','M671 423H852','M54 423V552','M54 582V677','M54 707V717H142V857L173 948H213','M253 948H282','M322 948H337V958','M337 997V1020H708','M810 423V808','M810 838V854','M810 913V1021'];
const gaps=['M15 350V409','M849 350V409','M260 423H328','M603 423H671','M54 552V582','M54 677V707','M213 948H253','M282 948H322','M337 958V997','M810 808V838','M810 854V913'];
const tables=[28,97,166,236,306,375,507,576,644,713,782].map(x=>[x,40,54,17]).concat([[37,94,17,56],[37,150,17,56],[37,220,17,56],[37,276,17,56],[808,94,17,56],[808,150,17,56],[808,220,17,55],[808,277,17,55]]);
const dots=[[254,279,0],[615,279,1],[254,597,0],[327,597,2],[601,597,2],[675,597,0],[254,851,0],[595,921,2]];
let v=`<rect x="328" y="427" width="282" height="429" fill="#F29E1F"/><text x="469" y="638" text-anchor="middle" style="font:700 16px Inter,sans-serif;fill:#3B1E5A;letter-spacing:.5px">FLOOR SEATING</text><text x="469" y="662" text-anchor="middle" style="font:500 13px Inter,sans-serif;fill:#3B1E5A">Adult &amp; Kid · General Admission</text><rect x="340" y="921" width="329" height="95" fill="#F29E1F"/><text x="504" y="974" text-anchor="middle" style="font:600 15px Inter,sans-serif;fill:#3B1E5A;letter-spacing:1px">STAGE</text>`;
v+=tables.map(([x,y,w,h])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#D5A14B" stroke="#a87b2e" stroke-width=".8"/>`).join('');
v+=`<rect x="457" y="40" width="22" height="17" fill="#F6A029"/><rect x="457" y="79" width="22" height="17" fill="#F6A029"/>`;
v+=gaps.map(d=>`<path d="${d}" stroke="#cfd0d6" stroke-width="2" fill="none"/>`).join('');
v+=walls.map(d=>`<path d="${d}" stroke="${W}" stroke-width="6" fill="none"/>`).join('');
v+=dots.map(([x,y,k])=>`<circle cx="${x}" cy="${y}" r="8.5" fill="#F6A029" stroke="${k==1?'#333':k==2?'#fff':'none'}" stroke-width="${k?2:0}"/>`).join('');
$('venue').innerHTML=v;}
