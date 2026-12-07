import {shops,targets,dim,tot,ratio,baseline,initial,demoCsv,parseCsv,scope,snapshot,comparisons,products,freshDay} from './data.js';
const $=id=>document.getElementById(id), nf=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1}), df=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:0});
const inc=x=>x==null?'—':nf.format(x*100)+'%';
const mil=x=>x==null?'—':nf.format(x/1e6)+' tr';
const dong=x=>x==null?'—':df.format(x)+' đ';
const showDate=x=>x?x.slice(8,10)+'/'+x.slice(5,7):'—';
const cell=(v,c='')=>({v,c});
const att=x=>cell(inc(x),x==null?'empty':x>=1?'good':'bad');
const months=[['overview','Tổng quan','Tổng quan vận hành','Kết quả chung, doanh thu theo ngày và những cửa hàng cần chú ý.'],['target','Target tháng','Tiến độ hoàn thành Target','Doanh thu lũy kế, dự kiến cuối tháng và phần cần bán trong các ngày còn lại.'],['rsm','RSM theo ngày','Hoàn thành doanh thu theo RSM','Đối chiếu đúng ngày và cửa hàng. Thiếu mốc thì không tính tỷ lệ.'],['stock','Bán & tồn','Bán và tồn theo Model','Minh họa cách đọc số bán, tồn cuối kỳ và tỷ lệ bán/tồn.'],['fresh','Hủy & lãi Fresh','Hiệu quả hàng Fresh','Tiền hủy và lãi gộp là hai chỉ số riêng, không phải LNTT.'],['load','Nạp dữ liệu mẫu','Nạp thử dữ liệu','Mô phỏng cập nhật doanh thu bằng một tệp CSV giả lập.']];
let source=initial, day='2027-06-07',shop='', tab='overview',dirty=false, msg='',isError=false;
const latest=()=>source.at(-1).date;
const keys=()=>shop?[shop]:Object.keys(shops);
const rows=()=>scope(source,shop,day);
const tabInfo=()=>months.find(a=>a[0]===tab);
function panel(title,body,note=''){return '<section class="box"><h2>'+title+'</h2>'+(note?'<p>'+note+'</p>':'')+body+'</section>';}
function table(head,body,title){return '<div class="scroll" tabindex="0" aria-label="'+title+'"><table><thead><tr>'+head.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+body.map(r=>'<tr>'+r.map(x=>typeof x==='object'?'<td class="'+x.c+'">'+x.v+'</td>':'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
function cards(list){return '<div class="cards">'+list.map(([k,n,foot])=>'<div class="card"><span class="eyebrow">'+k+'</span><b>'+n+'</b><span class="mini">'+foot+'</span></div>').join('')+'</div>';}
function plot(bits){
 const days=[...new Set(bits.map(r=>r.date))];
 if(!days.length)return '<p>Không có ngày để vẽ.</p>';
 const vals=days.map(d=>tot(bits.filter(r=>r.date===d),'revenue')/1e6), yMax=Math.max(30,Math.ceil(Math.max(...vals)/30)*30);
 const x=i=>days.length===1?310:48+i*514/(days.length-1), y=d=>142-d/yMax*116;
 const points=vals.map((d,i)=>[x(i),y(d)]);
 return '<svg class="chart" role="img" aria-label="Xu hướng doanh thu từng ngày, đơn vị triệu đồng" viewBox="0 0 590 178">'+[0,1,2,3].map(i=>{const v=Math.round(yMax*i/3);return '<text x="7" y="'+(y(v)+4)+'">'+v+'</text><path d="M44 '+y(v)+' H566" stroke="#dfebe3"/>';}).join('')+
 '<polygon fill="#d9eee1" points="'+x(0)+',142 '+points.map(p=>p.join(',')).join(' ')+' '+x(points.length-1)+',142"/><polyline fill="none" stroke="#007354" stroke-linejoin="round" stroke-width="3" points="'+points.map(p=>p.join(',')).join(' ')+'"/>'+
 points.map(([a,b],i)=>'<circle cx="'+a+'" cy="'+b+'" r="4.2" fill="#00664b"><title>'+showDate(days[i])+': '+mil(vals[i]*1e6)+'</title></circle>'+((i%Math.ceil(days.length/8)===0||i===days.length-1)?'<text x="'+a+'" y="165" text-anchor="middle">'+showDate(days[i])+'</text>':'')).join('')+'</svg>';
}
function overview(){
 const s=snapshot(source,day,shop), k=keys().map(k=>[k,snapshot(source,day,k)]).sort((a,b)=>b[1].revenue-a[1].revenue);
 return cards([['Doanh thu lũy kế',mil(s.revenue),'Từ 01/06 đến '+showDate(day)],['Số bill',df.format(s.bills),'Lũy kế tháng'],['Doanh thu / bill',dong(ratio(s.revenue,s.bills)),'Bình quân lũy kế'],['Tỷ trọng online',inc(ratio(s.online,s.revenue)),'Trên doanh thu lũy kế']])+
 '<div class="grid">'+panel('Doanh thu theo ngày',plot(rows()),'Đơn vị: triệu đồng.')+
 panel('Tiến độ và dự kiến','<ul class="lst"><li><span>HT target lũy kế</span><strong>'+inc(s.attainment)+'</strong></li><li><span>Dự kiến tháng</span><strong>'+mil(s.projection)+'</strong></li><li><span>Cần bán/ngày</span><strong>'+mil(s.needed)+'</strong></li><li><span>Doanh thu ngày xem</span><strong>'+mil(s.dailyRevenue)+'</strong></li></ul>','Target cố định của bộ dữ liệu giả.')+'</div>'+
 panel('Kết quả theo cửa hàng',table(['Cửa hàng','DT ngày','DT lũy kế','Số bill LK','HT target LK'],k.map(([a,b])=>[shops[a],mil(b.dailyRevenue),mil(b.revenue),df.format(b.bills),att(b.attainment)]),'Bảng kết quả cửa hàng'));
}
function target(){
 const s=snapshot(source,day,shop);
 return cards([['Target tháng',mil(s.target),'Chỉ tiêu giả lập'],['Dự kiến cả tháng',mil(s.projection),'Theo bình quân ngày đã qua'],['% HT dự kiến',inc(ratio(s.projection,s.target)),'Dự kiến / target tháng'],['Cần bán mỗi ngày',mil(s.needed),'Từ ngày sau mốc chốt']])+
 panel('Bảng theo dõi chỉ tiêu',table(['Cửa hàng','Target tháng','DT lũy kế','% HT LK','Dự kiến tháng','% HT dự kiến','Chênh target','Cần bán/ngày'],keys().map(k=>[k,snapshot(source,day,k)]).sort((a,b)=>b[1].projection/b[1].target-a[1].projection/a[1].target).map(([k,v])=>[shops[k],mil(v.target),mil(v.revenue),att(v.attainment),mil(v.projection),att(ratio(v.projection,v.target)),cell(mil(v.projection-v.target),v.projection<v.target?'bad':'good'),mil(v.needed)]),'Bảng target'),'Cần bán/ngày = phần target chưa đạt chia cho số ngày còn lại. Dự kiến không phải doanh thu cam kết.');
}
function rsm(){
 const [pw,pm]=comparisons(day), all=baseline.concat(source);
 function at(k,d){return all.find(x=>x.date===d&&x.shop===k)}
 return panel('Đối chiếu cùng thứ theo cửa hàng',table(['Cửa hàng','DT '+showDate(day),'DT '+showDate(pw),'% so tuần','DT '+showDate(pm),'% so tháng','Bill hôm xem','% Bill so tuần','% Bill so tháng','DT/bill'],keys().map(k=>{
  const now=at(k,day),w=at(k,pw),m=at(k,pm);
  return [shops[k],mil(now?.revenue),mil(w?.revenue),att(ratio(now?.revenue,w?.revenue)),mil(m?.revenue),att(ratio(now?.revenue,m?.revenue)),now?df.format(now.bills):'—',att(ratio(now?.bills,w?.bills)),att(ratio(now?.bills,m?.bills)),dong(ratio(now?.revenue,now?.bills))];
 }),'Bảng so sánh RSM'),'Cột tháng trước dùng lần xuất hiện tương ứng của cùng thứ. Cửa hàng mẫu D không có dữ liệu tháng 5.');
}
function stock(){
 const ks=keys().map(k=>Object.keys(shops).indexOf(k));
 return panel('Số bán và tồn theo sản phẩm',table(['Mã mẫu','Sản phẩm','ĐVT','Số bán','Tồn chốt','Tỷ lệ bán/tồn'],products.map(([id,n,u,s,t])=>{
  const a=ks.reduce((n,i)=>n+s[i],0),b=ks.reduce((n,i)=>n+t[i],0),whole=ratio(s.reduce((x,y)=>x+y,0),t.reduce((x,y)=>x+y,0));
  return [id,n,u,nf.format(a),nf.format(b),cell(inc(ratio(a,b)),!b?'empty':a/b>=whole&&a>0?'good':'bad')];}),'Bảng bán và tồn'),'Bán 01–07/06; tồn chốt 07/06. Chỉ bộ lọc cửa hàng áp dụng. Tỷ lệ có thể vượt 100%; tồn bằng 0 không tính tỷ lệ.');
}
function fres(){
 const ds=[...new Set(rows().map(x=>x.date))].filter(d=>d<='2027-06-07');
 const rr=ds.flatMap(d=>keys().flatMap(k=>freshDay(d,k).map(x=>({...x,date:d,shop:k}))));
 const sales=tot(rr,'sales'), waste=tot(rr,'waste'), gross=sales-tot(rr,'cost');
 const F=keys().flatMap(k=>['Thịt','Thủy hải sản','Rau củ'].map(g=>{
  const a=rr.filter(r=>r.shop===k&&r.name===g),s=tot(a,'sales'),w=tot(a,'waste'),l=s-tot(a,'cost');
  return [shops[k],g,mil(s),mil(day>'2027-06-07'?null:tot(a.filter(r=>r.date===day),'waste')),mil(w),inc(ratio(w,s)),cell(mil(l),l<0?'bad':'good'),inc(ratio(l,s))];
 }));
 return cards([['Doanh thu Fresh',mil(sales),'Cùng kỳ theo nguồn Fresh'],['Tiền hủy lũy kế',mil(waste),'Từ bảng hủy giả lập'],['Tỷ lệ hủy / DT',inc(ratio(waste,sales)),'Cùng nhóm và thời gian'],['Lãi gộp Fresh',mil(gross),'DT Fresh trừ giá vốn']])+
 panel('Fresh theo cửa hàng và nhóm',table(['Cửa hàng','Nhóm','DT Fresh','Hủy trong ngày','Hủy lũy kế','% Hủy / DT','Lãi gộp LK','Biên lãi gộp'],F,'Bảng hiệu quả Fresh'),'Nguồn Fresh demo chỉ có đến 07/06. Visual không tự suy ra tiền hủy từ file doanh thu mới.');
}
function load(){
 return panel('Thử cập nhật báo cáo','<p>1. Tải CSV giả lập có thêm ngày <strong>08/06</strong>. 2. Chọn lại tệp vừa tải. 3. Mở tab Tổng quan: ngày chốt tự chuyển sang 08/06 và số được tính lại.</p><div class="buttons"><button type="button" id="download" class="primary">Tải CSV mẫu</button><button type="button" id="restore" class="quiet">Khôi phục dữ liệu demo</button></div><label class="field">Chọn CSV giả lập <input id="pick" type="file" accept=".csv,text/csv"></label><div id="status" role="status" aria-live="polite" class="'+(isError?'fail':'')+'"></div>','Tệp chỉ đọc tại trình duyệt, không tải lên máy chủ và không lưu sau khi tải lại trang. Không chọn file thật.');
}
const renderers={overview,target,rsm,stock,fresh:fres,load};
function dates(){
 $('day').innerHTML=[...new Set(source.map(x=>x.date))].sort().reverse().map(d=>'<option value="'+d+'">'+showDate(d)+'/2027</option>').join('');
 $('day').value=day;
}
function render(){
 const t=tabInfo();$('title').textContent=t[2];$('subtitle').textContent=t[3];$('badge').textContent=(dirty?'CSV mẫu · ':'Bản mẫu · ')+showDate(latest())+'/2027';
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
 $('reset').disabled=tab==='load';
 $('panel').innerHTML=renderers[tab]();
 if(tab!=='load')return;
 $('status').textContent=msg;
 $('download').onclick=()=>{
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\uFEFF',demoCsv()],{type:'text/csv;charset=utf-8'}));a.href=url;a.download='DoanhThuShop_DEMO_2027-06-08.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 $('restore').onclick=()=>{source=initial;dirty=false;day=latest();dates();msg='Đã khôi phục bộ dữ liệu đến 07/06.';isError=false;render();$('restore').focus();};
 $('pick').onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{
   if(file.size>150000)throw Error('Tệp vượt kích thước cho phép của bản thử.');
   const incoming=parseCsv(await file.text());
   source=incoming;dirty=true;day=latest();dates();msg='Đã nạp '+source.length+' dòng giả lập. Ngày chốt: '+showDate(day)+'/2027. Mở Tổng quan để kiểm tra.';
   isError=false;
  }catch(err){msg=err.message;isError=true;}
  render();$('pick').focus();
 };
}
$('nav').innerHTML=months.map(([id,name])=>'<button data-tab="'+id+'" type="button" aria-pressed="false">'+name+'</button>').join('');
$('nav').onclick=e=>{const t=e.target.closest('button[data-tab]');if(!t)return;tab=t.dataset.tab;render();if(matchMedia('(max-width:640px)').matches)$('title').scrollIntoView({block:'nearest'});};
$('shop').innerHTML+=Object.entries(shops).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('');
$('shop').onchange=e=>{shop=e.target.value;render();};$('day').onchange=e=>{day=e.target.value;render();};
$('reset').onclick=()=>{shop='';$('shop').value='';day=latest();dates();render();};
dates();render();

