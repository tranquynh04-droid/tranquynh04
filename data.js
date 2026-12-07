export const shops={'DEMO-A':'Cửa hàng mẫu A','DEMO-B':'Cửa hàng mẫu B','DEMO-C':'Cửa hàng mẫu C','DEMO-D':'Cửa hàng mẫu D'};
export const targets={'DEMO-A':905000000,'DEMO-B':710000000,'DEMO-C':650000000,'DEMO-D':540000000};
export const dim=30;
export const tot=(rows,col)=>rows.reduce((n,r)=>n+(r[col]||0),0);
export const ratio=(a,b)=>b>0?a/b:null;
const day=(month,n)=>'2027-'+month+'-'+String(n).padStart(2,'0');
function generate(month,count){
 return Array.from({length:count},(_,i)=>Object.keys(shops).flatMap((shop,j)=>{
  if(month==='05'&&j===3)return [];
  const swing=((i*43+j*17)%19-9)*190000, dt=(33-j*5)*1000000+swing+(i%7>=5?3700000:0)+(month==='05'?-1450000:0);
  return [{date:day(month,i+1),shop,revenue:dt,bills:Math.round(dt/(109000+j*5000)),online:Math.round(dt*(.07+j*.012))}];
 })).flat();
}
export const baseline=generate('05',31);
export const initial=generate('06',7);
const sample=generate('06',8).map(r=>r.date===day('06',8)&&r.shop==='DEMO-B'?{...r,revenue:r.revenue+3500000,bills:r.bills+32}:r);
const hdr='ngay,ma_shop,doanh_thu,so_bill,doanh_thu_online';
export const demoCsv=()=>hdr+'\n'+sample.map(x=>[x.date,x.shop,x.revenue,x.bills,x.online].join(',')).join('\n')+'\n';
export function parseCsv(text){
 const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(x=>x.trim()); const head=lines.shift()?.trim();
 if(head!==hdr||!lines.length||lines.length>120)throw Error('Mẫu cần 5 cột đúng định dạng và dữ liệu trong tháng giả lập 06/2027.');
 const seen=new Set(),dates=new Set();
 const rows=lines.map((line,i)=>{
  const cells=line.split(',').map(x=>x.trim()); const [date,shop,revenue,bills,online]=cells;
  if(cells.length!==5||!/^2027-06-(0[1-9]|[12]\d|30)$/.test(date)||!Object.hasOwn(shops,shop)||![revenue,bills,online].every(x=>/^\d{1,10}$/.test(x))||+online>+revenue)throw Error('Dòng '+(i+2)+' không đúng dữ liệu demo (ngày, mã shop hoặc số).');
  const k=date+'|'+shop;if(seen.has(k))throw Error('Dòng '+(i+2)+' bị trùng ngày và cửa hàng.');seen.add(k);dates.add(date);
  return {date,shop,revenue:+revenue,bills:+bills,online:+online};
 });
 const max=Math.max(...rows.map(r=>Number(r.date.slice(-2))));
 if(rows.length!==max*4||dates.size!==max)throw Error('CSV lũy kế phải đủ 4 cửa hàng mỗi ngày, từ 01/06 đến ngày chốt.');
 return rows.sort((a,b)=>a.date.localeCompare(b.date)||a.shop.localeCompare(b.shop));
}
export function scope(rows,shop,day){return rows.filter(r=>(!shop||r.shop===shop)&&r.date<=day);}
export function snapshot(rows,day,shop){
 const rr=scope(rows,shop,day),current=rr.filter(x=>x.date===day),n=Number(day.slice(-2));
 const keys=shop?[shop]:Object.keys(shops),target=keys.reduce((v,k)=>v+targets[k],0);
 const revenue=tot(rr,'revenue'),bills=tot(rr,'bills'),online=tot(rr,'online'),projection=revenue/n*dim;
 return {revenue,bills,online,dailyRevenue:tot(current,'revenue'),dailyBills:tot(current,'bills'),projection,target,attainment:ratio(revenue,target*n/dim),needed:n<dim?Math.max(0,target-revenue)/(dim-n):null};
}
export function comparisons(day){
 const date=new Date(day+'T00:00:00Z'), dow=date.getUTCDay(),n=date.getUTCDate();
 const prevWeek=new Date(date); prevWeek.setUTCDate(n-7);
 const m=new Date(Date.UTC(2027,4,1));
 m.setUTCDate(1+(dow-m.getUTCDay()+7)%7+7*Math.floor((n-1)/7));
 return [prevWeek.toISOString().slice(0,10),m.getUTCMonth()===4?m.toISOString().slice(0,10):null];
}
export const products=[
 ['MẪU-01','Nấm gói mẫu','Gói',[62,43,27,51],[42,67,55,22]],
 ['MẪU-02','Trứng hộp mẫu','Hộp',[30,49,35,12],[33,48,0,19]],
 ['MẪU-03','Su hào mẫu','Kg',[9.5,8.7,6.9,12.2],[4.5,18,7.3,20]],
 ['MẪU-04','Bắp cải mẫu','Kg',[11.2,12.4,13.4,8.5],[16.2,8.7,15.1,12]]
];
export function freshDay(date,shop){
 const j=Object.keys(shops).indexOf(shop),n=Number(date.slice(-2)),x=(n*17+j*13)%11;
 return [
 {name:'Thịt',sales:6800000+x*120000-j*720000,waste:175000+x*13000+j*6000,cost:6200000+x*117000-j*620000},
 {name:'Thủy hải sản',sales:2550000+x*97000+j*200000,waste:95000+x*17000+j*12000,cost:2500000+x*88000+j*266000},
 {name:'Rau củ',sales:3900000+x*108000-j*200000,waste:130000+x*9000+j*12000,cost:3510000+x*110000-j*155000}
 ];
}

