// Small helpers shared across the app.
export const NS='http://www.w3.org/2000/svg';
export const $=id=>document.getElementById(id);
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const money=n=>'$'+(Math.round(n*100)/100).toLocaleString('en-CA',{minimumFractionDigits:Number.isInteger(Math.round(n*100)/100)?0:2,maximumFractionDigits:2});
export const digits=s=>String(s).replace(/\D/g,'');
export const fmtPhone=p=>{const d=digits(p);if(!d)return'No phone';return d.length===10?`${d.slice(0,3)}-${d.slice(3,6)}-${d.slice(6)}`:d};
