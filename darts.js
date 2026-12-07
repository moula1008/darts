const $=s=>document.querySelector(s);
let S={mode:'cu',start:501,dout:true,n:2,names:['プレイヤー1','プレイヤー2','プレイヤー3','プレイヤー4'],log:[],on:false,mult:1};
try{const j=localStorage.getItem('darts');if(j)S=Object.assign(S,JSON.parse(j))}catch(e){}
const save=()=>{try{localStorage.setItem('darts',JSON.stringify(S))}catch(e){}};

function seg(el,items,cur,fn){el.innerHTML='';items.forEach(([v,t])=>{const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-pressed',String(v===cur));b.onclick=()=>{fn(v);renderSetup()};el.appendChild(b)})}
function renderSetup(){
  document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.mode===S.mode)));
  $('#o01').classList.toggle('hide',S.mode!=='01');$('#cuNote').classList.toggle('hide',S.mode!=='cu');
  seg($('#startSeg'),[301,501,701,901].map(v=>[v,v]),S.start,v=>S.start=v);
  seg($('#doutSeg'),[[true,'ダブルアウト'],[false,'オープン']],S.dout,v=>S.dout=v);
  seg($('#nSeg'),[1,2,3,4].map(v=>[v,v+'人']),S.n,v=>S.n=v);
  $('#names').innerHTML='';
  for(let i=0;i<S.n;i++){const inp=document.createElement('input');inp.type='text';inp.value=S.names[i];inp.maxLength=10;inp.setAttribute('aria-label','プレイヤー'+(i+1)+'の名前');inp.oninput=()=>{S.names[i]=inp.value;save()};$('#names').appendChild(inp)}
  save();renderRank();
}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{S.mode=b.dataset.mode;renderSetup()});
$('#go').onclick=()=>{S.log=[];S.mult=1;S.on=true;S.gid=Date.now();S.saved=null;save();show()};
let armT;
$('#reset').onclick=()=>{const b=$('#reset');if(S.log.length&&!replay().over&&!b.dataset.arm){b.dataset.arm=1;b.textContent='もう一度押すと終了';clearTimeout(armT);armT=setTimeout(()=>{delete b.dataset.arm;b.textContent='設定に戻る'},3000);return}clearTimeout(armT);delete b.dataset.arm;b.textContent='設定に戻る';S.on=false;S.log=[];save();show()};
$('#undo').onclick=()=>{S.log.pop();save();render()};

function replay(){
  const n=S.n,T=[],rem=Array(n).fill(S.start);let over=false,winner=-1;
  for(const d of S.log){
    let t=T[T.length-1];
    if(!t||t.done){const p=T.length%n;t={p,darts:[],done:false,bust:false,start:rem[p]};T.push(t)}
    t.darts.push(d);
    if(S.mode==='cu'){if(t.darts.length===3)t.done=true}
    else{
      const r=t.start-t.darts.reduce((a,x)=>a+x.s,0);
      if(r<0||(S.dout&&r===1)||(r===0&&S.dout&&!d.dbl)){t.bust=true;t.done=true}
      else if(r===0){t.done=true;t.win=true;winner=t.p;over=true}
      else if(t.darts.length===3)t.done=true;
      if(t.done&&!t.bust)rem[t.p]=r;
    }
  }
  const last=T[T.length-1];
  if(S.mode==='cu')over=T.length===8*n&&last&&last.done;
  const cur=(last&&!last.done)?last.p:T.length%n;
  return{T,rem,over,winner,cur,open:last&&!last.done?last:null};
}
const tsum=t=>t.bust?0:t.darts.reduce((a,x)=>a+x.s,0);

function addDart(base){
  const m=S.mult;let s,l,dbl=false;
  if(base===0){s=0;l='ミス'}
  else if(base===25){s=m===2?50:25;l=m===2?'D-BULL':'BULL';dbl=m===2}
  else{s=base*m;l=(m===1?'':m===2?'D':'T')+base;dbl=m===2}
  S.log.push({s,l,dbl});S.mult=1;save();render();
}

function buildPad(){
  $('#mult').innerHTML='';
  [[1,'シングル'],[2,'ダブル'],[3,'トリプル']].forEach(([v,t])=>{const b=document.createElement('button');b.textContent=t;b.dataset.m=v;b.onclick=()=>{S.mult=v;render()};$('#mult').appendChild(b)});
  const g=$('#grid');g.innerHTML='';
  for(let i=1;i<=20;i++){const b=document.createElement('button');b.textContent=i;b.onclick=()=>addDart(i);g.appendChild(b)}
  const bl=document.createElement('button');bl.className='wide';bl.id='bull';bl.textContent='ブル';bl.onclick=()=>addDart(25);g.appendChild(bl);
  const ms=document.createElement('button');ms.className='wide';ms.textContent='ミス（0点）';ms.onclick=()=>{S.mult=1;addDart(0)};g.appendChild(ms);
}

function render(){
  const R=replay(),n=S.n,P=$('#players');P.innerHTML='';
  const tot=Array(n).fill(0),cnt=Array(n).fill(0);
  R.T.forEach(t=>{if(t.done){tot[t.p]+=tsum(t);cnt[t.p]++}});
  for(let p=0;p<n;p++){
    const on=!R.over&&R.cur===p;
    const d=document.createElement('div');d.className='pl'+(on?' on':'');
    const mine=R.T.filter(t=>t.p===p);
    let big,sub;
    if(S.mode==='cu'){big=tot[p]+(on&&R.open?R.open.darts.reduce((a,x)=>a+x.s,0):0);sub=`ラウンド ${Math.min(mine.length||1,8)} / 8`+(cnt[p]?`・平均 ${(tot[p]/cnt[p]).toFixed(1)}`:'')}
    else{big=R.rem[p];const avg=cnt[p]?((S.start-R.rem[p])/cnt[p]).toFixed(1):'-';sub=`3投平均 ${avg}`}
    let chips='';
    mine.slice(-(on?1:2)).forEach(t=>{
      if(on&&!t.done)return;
      chips+=t.bust?'<span class="chip bust">バースト</span>':`<span class="chip">${tsum(t)}</span>`;
    });
    if(on&&R.open){chips=R.open.darts.map(x=>`<span class="chip">${x.l}</span>`).join('')+'<span class="chip now">'+(R.open.darts.length<3?'…':'')+'</span>'}
    else if(on){chips='<span class="chip now">投げてください</span>'}
    d.innerHTML=`<div class="nm">${esc(S.names[p]||'P'+(p+1))}</div><div class="big">${big}</div><div class="sub">${sub}</div><div class="chips">${chips}</div>`;
    P.appendChild(d);
  }
  const rk=S.mode==='cu'?syncRank(R,tot):[];renderHits(R);
  // banner
  const B=$('#banner');B.innerHTML='';
  if(R.over){
    let msg;
    if(S.mode==='cu'){const max=Math.max(...tot);const w=tot.map((v,i)=>v===max?i:-1).filter(i=>i>=0);msg=n===1?`終了！ 合計 ${tot[0]} 点`:(w.length>1?'引き分け ':'')+w.map(i=>S.names[i]).join('・')+(w.length>1?'':` の勝ち（${max}点）`)}
    else msg=`${S.names[R.winner]} の勝ち！`;
    if(rk.length)msg+='　🏆 '+rk.join('、');
    B.innerHTML=`<div class="banner" role="status">${esc(msg)}</div>`;
  }else if(R.T.length&&R.T[R.T.length-1].bust&&R.T[R.T.length-1].done){B.innerHTML='<div class="banner" style="background:var(--red)" role="status">バースト。得点は無効です</div>'}
  // pad state
  document.querySelectorAll('#mult button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.m===S.mult)));
  document.querySelectorAll('#grid button').forEach(b=>b.disabled=R.over);
  $('#bull').disabled=R.over||S.mult===3;
  $('#undo').disabled=!S.log.length;
  // table
  const tb=$('#tbl');
  if(S.mode==='cu'){
    let h='<table><tr><th>R</th>'+S.names.slice(0,n).map(x=>`<th>${esc(x)}</th>`).join('')+'</tr>';
    for(let r=0;r<8;r++){
      const curR=!R.over&&Math.floor(R.T.filter(t=>t.p===R.cur).length-(R.open?1:0))===r;
      h+=`<tr${curR?' class="cur"':''}><td>${r+1}</td>`;
      for(let p=0;p<n;p++){const t=R.T.filter(x=>x.p===p)[r];h+=`<td>${t&&t.done?tsum(t):'・'}</td>`}
      h+='</tr>';
    }
    h+='<tr><td>計</td>'+tot.map(v=>`<td>${v}</td>`).join('')+'</tr></table>';
    tb.innerHTML=h;tb.classList.remove('hide');
  }else{
    const hist=R.T.filter(t=>t.done);
    if(!hist.length){tb.classList.add('hide')}else{
      tb.classList.remove('hide');
      tb.innerHTML='<table><tr><th>投</th><th>名前</th><th>内訳</th><th>得点</th></tr>'+hist.slice(-8).reverse().map((t,i)=>`<tr><td>${hist.length-i}</td><td>${esc(S.names[t.p])}</td><td>${t.darts.map(x=>x.l).join(' ')}</td><td>${t.bust?'バースト':tsum(t)}</td></tr>`).join('')+'</table>';
    }
  }
}
const RK='dartsTop5';let openRank=-1,armC=false,hp=0;
function getRank(){try{return JSON.parse(localStorage.getItem(RK))||[]}catch(e){return[]}}
function putRank(a){try{localStorage.setItem(RK,JSON.stringify(a))}catch(e){}}
function info(d){const l=d.l;if(l==='ミス')return{b:0,m:1};if(l==='BULL')return{b:25,m:1};if(l==='D-BULL')return{b:25,m:2};const m=l[0]==='T'?3:l[0]==='D'?2:1;return{b:parseInt(m>1?l.slice(1):l),m}}
function hitsOf(R,p){const h={};R.T.forEach(t=>{if(t.p===p)t.darts.forEach(d=>{const i=info(d);(h[i.b]=h[i.b]||[0,0,0])[i.m-1]++})});return h}
function hitsHtml(h){
  const keys=[...Array(20).keys()].map(i=>i+1).concat([25,0]);
  const tot=k=>(h[k]||[0,0,0]).reduce((a,x)=>a+x,0);
  const max=Math.max(1,...keys.map(tot));
  return '<div class="hg">'+keys.map(k=>{const c=h[k]||[0,0,0],t=tot(k);
    const nm=k===25?'BULL':k===0?'ミス':k;
    const sub=k===0?'':k===25?`25:${c[0]} 50:${c[1]}`:`S${c[0]} D${c[1]} T${c[2]}`;
    return `<div class="hc" style="--a:${Math.round(t/max*55)}%"><span class="hn">${nm}</span><span class="hv">${t}</span><span class="hs">${sub}</span></div>`}).join('')+'</div>';
}
function renderHits(R){
  if(hp>=S.n)hp=0;
  const el=$('#hits');
  let h='<div class="rh"><b>命中カウント</b></div>';
  if(S.n>1)h+='<div class="seg" id="hpSeg">'+S.names.slice(0,S.n).map((x,i)=>`<button data-p="${i}" aria-pressed="${i===hp}">${esc(x)}</button>`).join('')+'</div>';
  h+=hitsHtml(hitsOf(R,hp));
  el.innerHTML=h;
  el.querySelectorAll('#hpSeg button').forEach(b=>b.onclick=()=>{hp=+b.dataset.p;render()});
}
function syncRank(R,tot){
  if(!S.gid){S.gid=Date.now();S.saved=null}
  let a=getRank();const msgs=[];
  if(!R.over&&S.saved===S.gid){a=a.filter(x=>x.gid!==S.gid);putRank(a);S.saved=null;save()}
  if(R.over&&S.saved!==S.gid){
    const d=new Date(),ds=`${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`;
    for(let p=0;p<S.n;p++)a.push({gid:S.gid,name:S.names[p]||'P'+(p+1),score:tot[p],date:ds,hits:hitsOf(R,p)});
    a.sort((x,y)=>y.score-x.score);a=a.slice(0,30);putRank(a);S.saved=S.gid;save();
  }
  if(R.over)a.slice(0,5).forEach((x,i)=>{if(x.gid===S.gid)msgs.push(`${x.name} ${i+1}位`)});
  renderRank();
  return msgs;
}
function renderRank(){
  const p=$('#rankp');p.classList.toggle('hide',S.mode!=='cu');
  const a=getRank().slice(0,5);
  let h=`<div class="rh"><b>カウントアップ ベスト5</b><button id="rclr" class="small">${armC?'もう一度押すと消去':'消去'}</button></div>`;
  if(!a.length)h+='<p class="mut">まだ記録がありません</p>';
  else h+='<ol class="rank">'+a.map((x,i)=>`<li><button data-i="${i}" aria-expanded="${openRank===i}"><span class="rn">${i+1}</span><span class="rs">${x.score}</span><span class="rm">${esc(x.name)}・${x.date}　${openRank===i?'▲':'▼ 命中'}</span></button>${openRank===i?hitsHtml(x.hits||{}):''}</li>`).join('')+'</ol>';
  p.innerHTML=h;
  p.querySelectorAll('li>button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;openRank=openRank===i?-1:i;renderRank()});
  const c=$('#rclr');c.disabled=!a.length;
  c.onclick=()=>{if(!armC){armC=true;renderRank();setTimeout(()=>{armC=false;renderRank()},3000);return}putRank([]);armC=false;openRank=-1;renderRank()};
}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function show(){$('#setup').classList.toggle('hide',S.on);$('#game').classList.toggle('hide',!S.on);if(S.on)render();else renderSetup()}
buildPad();show();
