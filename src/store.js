// Data layer. For now everything lives in memory and resets on refresh.
// Step 2 replaces this file's internals with Firebase Firestore (shared, saved, real-time).
import SEATS from './data/seats.json';
import { cfg } from './config.js';

export { SEATS };
export const st={};SEATS.forEach(s=>st[s.n]={s:'av'});
export const tickets=[]; // {cat,num,seat,tx,status,cancelledAt}
export const txs=[];     // {id,name,phone,at,by,total,cash}

// Sample sales so the screens have something to show. Removed in Step 2.
export function loadSampleData(){const fn=['Aliya','Karim','Zahra','Salim','Nadia','Rahim','Farah','Imran','Shirin','Amin','Sabrina','Nizar'];
 const ln=['Jiwani','Lalani','Merchant','Kassam','Dhanani','Virani','Rajan','Hirji','Ladha','Somji','Kanji','Damji'];
 const chairs=[1,2,3,7,8,19,20,21,30,60,61,62,63,76,77,98,99,100,142,143,151,152,153,154,162,163,173,174,192,193];
 const sizes=[3,2,3,2,3,2,3,2,3,2,3,2];let a=251,k=501,c=1,ci=0;
 sizes.forEach((sz,i)=>{const id='S'+String(i+1).padStart(3,'0');const ad=1+(i%3),kd=i%2?1:(i%4?2:0);
  const t=new Date();t.setHours(17,10+i*6,0,0);
  txs.push({id,name:`${fn[i]} ${ln[i]}`,phone:`41655501${String(10+i)}`,at:t,by:i%2?'Counter 2 volunteer':'Counter 1 volunteer',total:0,cash:0});
  for(let j=0;j<ad;j++)tickets.push({cat:'adult',num:String(a++),seat:null,tx:id,status:'sold'});
  for(let j=0;j<kd;j++)tickets.push({cat:'kid',num:String(k++),seat:null,tx:id,status:'sold'});
  for(let j=0;j<sz;j++){const n=chairs[ci++];tickets.push({cat:'chair',num:String(c++),seat:n,tx:id,status:'sold'});st[n]={s:'so'}}
  const tx=txs[i];tx.total=tickets.filter(t=>t.tx===id).reduce((s,t)=>s+cfg.price[t.cat],0);tx.cash=tx.total;});
 [44,88].forEach(n=>st[n]={s:'he'});}

export const live=t=>t.status==='sold';
export const findSold=(cat,num)=>tickets.find(t=>t.cat===cat&&t.num===num&&live(t));
export const seatTicket=n=>tickets.find(t=>t.seat===n&&live(t));
export const txOf=id=>txs.find(t=>t.id===id);
export const soldCount=cat=>tickets.filter(t=>t.cat===cat&&live(t)).length;
