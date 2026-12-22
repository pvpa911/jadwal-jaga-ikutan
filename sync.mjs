import fs from 'node:fs';
const config=JSON.parse(fs.readFileSync('sources.json','utf8'));

// Read the displayed cells, including line breaks within a quoted CSV cell.
function csv(input){
  const rows=[], row=[];
  let field='', quoted=false;
  for(let i=0;i<input.length;i++){
    const c=input[i];
    if(c==='"'){
      if(quoted && input[i+1]==='"'){field+='"';i++}
      else quoted=!quoted;
    }else if(!quoted && (c===','||c==='\n')){
      row.push(field.trim());field='';
      if(c==='\n')rows.push(row.splice(0));
    }else if(c!=='\r')field+=c;
  }
  if(quoted)throw Error('CSV tidak lengkap');
  if(row.length||field)rows.push([...row,field.trim()]);
  return rows;
}
async function read(i){
  const {label,url,tab}=config.sources[i], id=url.match(/spreadsheets\/d\/([\w-]+)/)?.[1], gid=url.match(/gid=(\d+)/)?.[1];
  if(!id)throw Error(label+' URL salah');
  const base='https://docs.google.com/spreadsheets/d/'+id;
  const endpoints=[base+'/gviz/tq?tqx=out:csv&headers=0&sheet='+encodeURIComponent(tab)];
  if(gid)endpoints.unshift(base+'/export?format=csv&gid='+gid);
  for(const endpoint of endpoints){
    try{
      const res=await fetch(endpoint,{signal:AbortSignal.timeout(35000)});
      if(!res.ok||res.headers.get('content-type')?.includes('html'))continue;
      const rows=csv(await res.text());
      if(rows.length>5){console.log(label,rows.length);return rows}
    }catch{console.warn(label,'gagal diunduh')}
  }
  throw Error(label+' tidak dapat dibaca secara publik');
}

const norm=s=>String(s??'').trim().toLowerCase().replace(/^dr\.\s*/,'').replace(/[^a-z0-9]/g,'');
const pad=x=>String(x).padStart(2,'0');
const months='jan feb mar apr mei jun jul agu sep okt nov des'.split(' ');
function month(x){
  const m=String(x).trim().toLowerCase().slice(0,3);
  return Number(m)||months.indexOf(({dec:'des',oct:'okt',may:'mei',aug:'agu'})[m]||m)+1;
}
function date(x,year){
  const m=String(x).match(/(\d{1,2})[ /-]+([A-Za-z]+|\d{1,2})(?:[ /-]+(\d{2,4}))?$/);
  if(!m||!month(m[2]))return '';
  return (m[3]?m[3].padStart(4,'20'):year)+'-'+pad(month(m[2]))+'-'+pad(m[1]);
}
function contacts(rows){
  const p={};
  for(let [name,tel,cohort,title,nick] of rows.slice(1)){
    if(!name)continue;
    const key=norm(name);
    if(!nick||!title||!cohort||p[key])throw Error('Kontak tidak lengkap atau ganda: '+name);
    const phone=String(tel).replace(/\D/g,'');
    p[key]=[nick,name.replace(/^dr\.\s*/i,''),cohort,title,/^62\d{8,14}$/.test(phone)?phone:''];
  }
  const nums=Object.values(p).map(r=>r[4]);
  for(const r of Object.values(p))if(nums.filter(n=>n===r[4]).length>1)r[4]='';
  return p;
}
const positions=['COW','Ruang 1','Ruang 2','Ruang 3','Ruang 5','Ruang 6','Ruang 7','Ruang 8','IGD 1','IGD 2R','IGD 2B','IGD 3','IGD 4','IGD 7','IGD 8'];
// Date column, then source column -> position index. Duplicate dates are morning then night.
const mapping={2:[3,{4:8,5:1}],3:[2,{3:9,6:10,7:2}],4:[2,{3:11,4:12,5:3}],5:[1,{3:13,4:14,5:6,6:7,7:4,8:5}],6:[3,{4:0}]};
const aliases={
  2:{kevin:'Upin',rakhmah:'Rakhma',cela:'Marcella'},
  3:{safira:'Fira',mikhael:'Miki',nisja:'Annisa Layalia W',della:'Della Puspita Sari',mario:'Mario'},
  4:{nisa:'Ifa',hana:'Nana',dhila:'Fadhilah',abdillah:'Abi',athaza:'Atha',vania:'Cut Vania Syarira',niken:'Niken Rachma Sayekti'},
  5:{egi:'Egie',elisah:'Elisa',reva:'Revania',agus:'Agustien',nabila:'Bila',febby:'Valen',vera:'Tata',sabrine:'Sab'},
  6:{kiki:'Rizki Febriawan',pratiwi:'Pratiwi Indah Palupi'}
};
function schedule(t,p,year,prev={},now=new Date().toISOString()){
  const all=Object.keys(p), rows={},official={},manual={}, notes={},locks={}, changes=[], warnings=[];
  function lookup(s,i){
    let n=norm(s);
    if(!n)return '';
    n=norm(aliases[i]?.[n]||s);
    if(Object.hasOwn(p,n))return n;
    const batch=['','Juli 2026','Juli 2023','Januari 2024','Juli 2024','2025|Januari 2026','2022|Januari 2023'][i];
    const candidates=all.filter(k=>norm(p[k][0])===n);
    const match=candidates.filter(k=>new RegExp(batch).test(p[k][2]));
    if(match.length===1)return match[0];
    if(i===1){
      const a=all.filter(k=>p[k][2]===batch && (k.startsWith(n)||k.endsWith(n)||p[k][1].split(' ').some(w=>norm(w)===n)));
      if(a.length===1)return a[0];
    }else if(candidates.length===1)return candidates[0];
    warnings.push('Periksa nama '+s+' (sumber '+i+')');return '?'+s;
  }
  // Labels in the recap often omit the year. December rolls over to January.
  let recapYear=year, previousMonth=0;
  for(const row of t[0].slice(2)){
    let d=date(row[0],recapYear);
    if(!d)continue;
    if(previousMonth===12&&d.slice(5,7)==='01')d=date(row[0],recapYear+1);
    previousMonth=Number(d.slice(5,7));
    recapYear=Number(d.slice(0,4));
    const id=d+(/pagi/i.test(row[1])?'P':/malam/i.test(row[1])?'M':'W');
    if(rows[id])throw Error('Shift ganda '+id);
    rows[id]={}; manual[id]=[]; official[id]=[];
    for(let j=0;j<15;j++){
      const cell=row[j+3]||'', name=cell.split('\n')[1]?.split(' ·')[0].trim();
      const note=cell.match(/\((?:tukar|ganti)[^)]*\)/i)?.[0];
      if(note)notes[id+'/'+j]=note;
      manual[id][j]=!cell?'':norm(name)==='aleksandertryutomo'?'aleksandertryhutomo':lookup(name||cell.split('\n')[0],0);
    }
  }
  const recap=Object.keys(rows).sort();
  if(!recap.length)throw Error('Rekap jadwal tidak tersedia');
  const lastDay=recap.at(-1).slice(0,10);
  // Extend the recap using dates and shifts in the official senior rosters.
  // Prefer a two-shift day if a source only lists one of the two shifts.
  const extra=new Map();
  for(const [i,[col,map]] of Object.entries(mapping)){
    if(!t[i])continue;
    const groups={};
    for(const row of t[i]){
      const d=date(row[col],year);
      if(!d||/\(TG\)/i.test(row[2]))continue;
      (groups[d]??=[]).push(row);
    }
    for(const [d,list] of Object.entries(groups))list.forEach((r,k)=>{
      const id=d+(list.length===1?'W':k?'M':'P');
      if(list.length>2)return;
      if(!rows[id]){
        if(d<=lastDay||(+i===6&&!official[id]))return;
        if(!extra.has(d))extra.set(d,new Set());
        extra.get(d).add(id);
        official[id]??=[];
      }
      for(const [c,j] of Object.entries(map))official[id][j]=lookup(r[c],+i);
    });
  }
  for(const d of [...extra.keys()].sort()){
    const ids=extra.get(d);
    if(ids.has(d+'P')){ids.delete(d+'W');delete official[d+'W']}
    for(const id of ids){
      rows[id]={};
      manual[id]=Array(15).fill('');
    }
  }
  // Junior grid: month headers span the columns; a P/M suffix distinguishes shifts.
  let mo=0,yr=year;
  const junior={};
  t[1][1].forEach((label,c)=>{
    const m=month(t[1][0][c]||'');
    if(m){if(mo>m)yr++;mo=m}
    const x=String(label).trim().match(/^(\d{1,2})([PM]?)$/);
    if(!x||!mo)return;
    const id=yr+'-'+pad(mo)+'-'+pad(x[1])+(x[2]||'W');
    if(!rows[id])return;
    const group=junior[id]={};
    for(const r of t[1].slice(2)){
      if(!/^\d+$/.test(r[0])||!r[c])continue;
      const pos=r[c].trim().toUpperCase();
      if(!/^(7[ABC]|[RB]\d*|TG[ABC]?)$/.test(pos))throw Error('Periksa posisi '+pos);
      (group[pos]??=[]).push(lookup(r[1],1));
    }
  });
  for(const i of [2,3,4,5]){
    const j=Object.values(mapping[i][1])[0];
    if(Object.values(official).filter(a=>a[j]).length<Object.keys(rows).length*.8)throw Error('Periksa tanggal dan kolom sumber '+i);
  }
  const label=k=>p[k]?.[0]||k||'–';
  for(const [id,out] of Object.entries(rows)){
    const before=prev.rows?.[id];
    for(let j=0;j<15;j++){
      const key=id+'/'+j, m=manual[id][j], o=official[id][j], last=prev.manual?.[id]?.[j];
      // Dika wins on initial conflicts and on subsequent edits. A tagged exchange stays pinned.
      const pinned=m&&(notes[key]||(!before&&o&&m!==o)||(before&&last!==m)||prev.locks?.[key]);
      if(pinned)locks[key]=true;
      const v=pinned?m:o||m||'';
      if(v.startsWith('?'))throw Error('Cek identitas '+id+' '+positions[j]+' '+v);
      if(before&&before[j]&&!v)warnings.push('Belum ada data '+id+' '+positions[j]);
      out[j]=v;
      if(before&&before[j]!==v)changes.push([id,positions[j],label(before[j]),label(v),notes[key]||'']);
    }
    out.j=junior[id]||{};
    if(Object.values(out.j).flat().some(k=>k.startsWith('?')))throw Error('Cek nama junior '+id);
    if(before)for(const pos of new Set([...Object.keys(before.j),...Object.keys(out.j)])){
      const names=a=>(a[pos]||[]).map(label).sort().join(', ')||'–';
      if(names(before.j)!==names(out.j))changes.push([id,pos,names(before.j),names(out.j),'']);
    }
  }
  if(!Object.keys(rows).length||Object.keys(rows).length<Object.keys(prev.rows||{}).length*.9)throw Error('Rentang jadwal tidak lengkap');
  const day=stamp=>new Date(Date.parse(stamp)+25200000).toISOString().slice(0,10);
  const swaps=changes.filter(c=>c[4]);
  return {rows,manual,locks,notes,checked:now,updated:(changes.length||Object.keys(rows).some(id=>!prev.rows?.[id]))?now:prev.updated||now,
    changes:changes.length?changes:prev.changes||[],day:day(now),swaps:[...(prev.day===day(now)?prev.swaps:[]),...swaps],warnings:[...new Set(warnings)]};
}

const mode=process.argv[2]||'semua';
const data=JSON.parse(fs.readFileSync('data.json','utf8'));
const now=new Date().toISOString();
if(mode!=='jadwal'){
  const directory=contacts(await read(8));
  if(Object.keys(directory).length<Object.keys(data.p).length*.9)throw Error('Daftar kontak tidak lengkap');
  data.p=directory;
  data.contactsAt=now;
}
if(mode!=='kontak'){
  const tables=await Promise.all([0,1,2,3,4,5,6].map(read));
  Object.assign(data,schedule(tables,data.p,config.year,data,now));
}
for(const [id,row] of Object.entries(data.rows)){
  const {j,...senior}=row;
  for(const k of [...Object.values(j).flat(),...Object.values(senior)])
    if(k&&!data.p[k])throw Error('Kontak tidak ditemukan '+id+' '+k);
}
console.log(Object.keys(data.rows).length,'shift',Object.keys(data.p).length,'kontak');
fs.writeFileSync('data.json',JSON.stringify(data));
