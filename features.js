// Turnamen, puzzle, blindfold, achievement
let F = {s:{}, tier:0, t:null, rec:{}, got:[], ph:[], bh:[], pr:800, streak:0};
try{ Object.assign(F, JSON.parse(localStorage.rin_f||'{}')); }catch(e){}
const keep=()=>{ try{ localStorage.rin_f=JSON.stringify(F); }catch(e){} };
const inc1=k=>F.s[k]=(F.s[k]||0)+1;
let ctx=null;

// [nama, avatar, gelar, rating simulasi, skill, depth, gaya]
const TIERS=[
 ['Beginner',[['Budi','🐣','-',600,0,1,'balanced'],['Sari','🐰','-',700,0,2,'agresif'],['Tono','🐢','-',750,1,2,'defensif']]],
 ['Amateur',[['Dimas','🦊','-',900,2,3,'taktis'],['Rina','🐼','-',1000,2,3,'positional'],['Agus','🐯','-',1100,3,4,'agresif']]],
 ['Club Player',[['Bayu','🦁','-',1300,5,5,'balanced'],['Maya','🦉','-',1400,6,5,'positional'],['Eko','🐺','-',1500,6,6,'taktis']]],
 ['Advanced Player',[['Fajar','🦅','-',1700,8,7,'agresif'],['Lina','🐬','-',1800,9,7,'defensif'],['Yoga','🐘','-',1900,9,8,'balanced']]],
 ['Candidate Master',[['Arif','⚔️','CM',2050,11,8,'taktis'],['Nadia','🛡️','CM',2100,11,9,'defensif'],['Rizky','🔥','CM',2150,12,9,'agresif']]],
 ['FIDE Master',[['Hendra','🎯','FM',2250,13,10,'positional'],['Putri','💎','FM',2300,13,10,'balanced'],['Galih','⚡','FM',2350,14,10,'taktis']]],
 ['International Master',[['Surya','🌞','IM',2420,15,11,'agresif'],['Dewi','🌙','IM',2450,15,11,'positional'],['Bagas','🌊','IM',2480,16,12,'defensif']]],
 ['Grandmaster',[['Judit Polgar','👑','GM',2650,17,12,'agresif'],['Viswanathan Anand','🐅','GM',2700,17,13,'balanced'],['Ding Liren','🐉','GM',2710,17,13,'positional'],['Ian Nepomniachtchi','🎲','GM',2720,18,13,'taktis'],['Alireza Firouzja','🚀','GM',2730,18,13,'agresif'],['Gukesh Dommaraju','🧠','GM',2750,18,14,'taktis']]],
 ['Super Grandmaster',[['Fabiano Caruana','📚','GM',2800,19,14,'positional'],['Hikaru Nakamura','⏱️','GM',2810,19,14,'taktis'],['Bobby Fischer','🗽','GM',2820,20,15,'balanced'],['Garry Kasparov','🦈','GM',2830,20,15,'agresif'],['Magnus Carlsen','🏔️','GM',2850,20,16,'positional']]]
];
const byName=n=>TIERS.flatMap(t=>t[1]).find(p=>p[0]===n);
function styled(p,done){
  const lines=[];
  search({skill:p[4],depth:p[5],multi:p[6]==='balanced'?1:4,lines},best=>{
    const top=lines[0];
    if(p[6]==='balanced'||!top||top.cp>=10000) return done(best);
    const ok=lines.filter(l=>l&&winPct(top.cp)-winPct(l.cp)<=4).map(l=>{
      const m={from:l.move.slice(0,2),to:l.move.slice(2,4),promotion:l.move[4]};
      const san=new Chess(game.fen()).move(m).san, sharp=/[x+]/.test(san);
      const like={agresif:sharp,taktis:sharp,defensif:/^(O-O|K|R)/.test(san),positional:!sharp}[p[6]];
      return {m,like};
    });
    done((ok.find(o=>o.like)||{m:best}).m);
  });
}
const baseAI=maybeAI;
maybeAI=()=>{
  if(!ctx||ctx.type!=='tour') return baseAI();
  if(engine&&!ended()&&aiTurn()) styled(byName(ctx.opp),m=>setTimeout(()=>{ if(!ended()&&aiTurn()) play(m); },300));
};

function setup(mode,time){
  cancel(); $('mode').value=mode; $('time').value=time; game=new Chess(); redo=[]; over=''; resetClock();
  flip=$('side').value==='b'; lock(true); render();
}
function lock(v){ ['mode','side','level','time'].forEach(i=>$(i).disabled=v); }
function quit(){ ctx=null; lock(false); $('board').classList.remove('blind'); $('fx').textContent=''; }
const winner=()=>game.in_checkmate()?(game.turn()==='w'?'b':'w'):/menang/.test(over)?(/Putih menang/.test(over)?'w':'b'):/menyerah/.test(over)?(/Putih/.test(over)?'b':'w'):null;
function btn(label,fn){ const b=document.createElement('button'); b.textContent=label; b.onclick=fn; $('fx').append(b); return b; }
function text(t){ const p=document.createElement('p'); p.textContent=t; $('fx').append(p); }

// Turnamen (4 peserta: kamu + 3 lawan)
function tourMenu(){
  quit();
  if(F.t) return bracket();
  text('Menang satu tingkat untuk membuka tingkat berikutnya.');
  TIERS.forEach(([name,pool],i)=>{
    if(i>F.tier) return text('🔒 '+name);
    text(`${name}: `+pool.map(p=>{ const r=F.rec[p[0]]||[0,0,0]; return `${p[1]} ${p[2]} ${p[0]} (${p[3]}, ${p[6]}, M${r[0]} K${r[1]} R${r[2]})`; }).join('; '));
    for(const [type,label] of [['ko','Knockout'],['rr','Round robin']]) btn(label,()=>{
      const opp=[...pool].sort(()=>Math.random()-.5).slice(0,3).map(p=>p[0]);
      F.t={tier:i,type,opp,round:0,pts:{Kamu:0,[opp[0]]:0,[opp[1]]:0,[opp[2]]:0},log:[]}; keep(); bracket();
    });
  });
}
function bracket(){
  $('fx').textContent=''; const t=F.t, o=t.opp;
  text(`${TIERS[t.tier][0]}, ${t.type==='ko'?'knockout':'round robin'}`);
  if(t.type==='ko') text(`Semifinal: Kamu vs ${o[0]} | ${o[1]} vs ${o[2]}`+(t.final?` | Final: Kamu vs ${t.final}`:''));
  else text(Object.entries(t.pts).sort((a,b)=>b[1]-a[1]).map(([n,p],i)=>`${i+1}. ${n}: ${p}`).join(' | '));
  t.log.forEach(text);
  const opp=t.type==='ko'?(t.final||o[0]):o[t.round];
  btn(`Main lawan ${opp}`,()=>{ setup('ai',$('time').value); ctx={type:'tour',opp}; $('fx').textContent=''; text(`Turnamen: lawan ${byName(opp)[1]} ${opp}`); btn('Keluar (ulang partai nanti)',()=>{ tourMenu(); newGame(); }); maybeAI(); });
  btn('Batalkan turnamen',()=>{ F.t=null; keep(); tourMenu(); });
}
// Partai komputer vs komputer dimainkan sungguhan (maks 120 setengah langkah)
function aiGame(a,b){
  return new Promise(res=>{
    const g=new Chess(), p=[byName(a),byName(b)];
    const step=()=>{
      if(g.in_checkmate()) return res(g.turn()==='w'?b:a);
      if(g.in_draw()||g.in_stalemate()||g.in_threefold_repetition()) return res(null);
      const n=g.history().length, me=p[n%2];
      if(n>=120) return res(evalW>200?a:evalW<-200?b:null);
      if(n%10===0) $('coach').textContent=`${a} vs ${b}: langkah ${n/2+1}`;
      search({fen:g.fen(),skill:me[4],depth:Math.min(me[5],8)},m=>{ g.move(m); step(); });
    };
    step();
  });
}
async function tourResult(res){
  const t=F.t, o=t.opp, opp=ctx.opp, r=F.rec[opp]||=[0,0,0];
  r[res==='win'?0:res==='loss'?1:2]++; t.log.push(`Kamu vs ${opp}: ${{win:'menang',loss:'kalah',draw:'remis'}[res]}`);
  ctx.type='wait'; $('fx').textContent=''; text('Menunggu partai lain selesai...');
  const give=(w,a,b)=>{ if(w) t.pts[w]++; else { t.pts[a]+=.5; t.pts[b]+=.5; } };
  let champion;
  if(t.type==='ko'){
    if(res==='draw'){ t.log.push('Remis di knockout: tanding ulang.'); }
    else if(res==='loss') champion=opp;
    else if(t.final) champion='Kamu';
    else { let w; do{ w=await aiGame(o[1],o[2]); if(!w) w=evalW>0?o[1]:o[2]; }while(!w); t.final=w; t.log.push(`${w} lolos ke final.`); }
  } else {
    give(res==='win'?'Kamu':res==='loss'?opp:null,'Kamu',opp);
    const [a,b]=[[1,2],[0,2],[0,1]][t.round].map(i=>o[i]);
    give(await aiGame(a,b),a,b);
    if(++t.round===3){ const top=Math.max(...Object.values(t.pts)); champion=t.pts.Kamu===top?'Kamu':Object.keys(t.pts).find(n=>t.pts[n]===top); }
  }
  keep(); $('coach').textContent='';
  if(!champion){ ctx=null; return bracket(); }
  if(champion==='Kamu'){ inc1('trophy'); F.s['t'+t.tier]=1; F.tier=Math.max(F.tier,Math.min(8,t.tier+1)); }
  const msg=champion==='Kamu'?`🏆 Juara ${TIERS[t.tier][0]}!`:`Juaranya ${champion}. Coba lagi.`;
  F.t=null; keep(); ctx=null; tourMenu(); $('coach').textContent=msg; badges();
}

// Puzzle: [tema, rating, FEN, garis solusi (SAN), hint]
const PZ=[
 ['Mate in 1',600,'6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1',['Ra8#'],'Baris belakang hitam lemah.'],
 ['Mate in 1',700,'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',['Qxf7#'],'Serang f7.'],
 ['Mate in 2',1000,'2r3k1/5ppp/8/8/8/8/4RPPP/4R1K1 w - - 0 1',['Re8+','Rxe8','Rxe8#'],'Dua benteng menumpuk.'],
 ['Mate in 2',1200,'4r2k/6pp/7N/3Q4/8/8/8/6K1 w - - 0 1',['Qg8+','Rxg8','Nf7#'],'Korbankan menteri.'],
 ['Mate in 3',1500,'4r1k1/5Npp/8/3Q4/8/8/8/6K1 w - - 0 1',['Nh6+','Kh8','Qg8+','Rxg8','Nf7#'],'Mulai dari skak ganda.'],
 ['Fork',800,'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',['Nc7+'],'Kuda menyerang dua sekaligus.'],
 ['Pin',900,'4k3/8/8/4q3/8/8/3K4/7R w - - 0 1',['Re1'],'Menteri sejajar dengan raja.'],
 ['Skewer',900,'8/8/8/1q3k2/8/8/8/K6R w - - 0 1',['Rh5+'],'Skak raja, ambil yang di belakang.'],
 ['Tactical Puzzle',1100,'4k3/8/8/3q4/8/3B4/8/3R2K1 w - - 0 1',['Bg6+'],'Serangan terbuka.'],
 ['Endgame Puzzle',1000,'4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',['Kd6|Kf6'],'Raja harus di depan pion.']
];
function puzzleMenu(){
  quit(); text(`Rating puzzle ${F.pr}, streak ${F.streak}`);
  btn('Daily Puzzle',()=>openPuzzle(Math.floor(Date.now()/864e5)%PZ.length));
  PZ.forEach((p,i)=>btn(`${p[0]} (${p[1]})`,()=>openPuzzle(i)));
  text('Riwayat: '+(F.ph.slice(-8).join(', ')||'kosong'));
}
function openPuzzle(i){
  $('side').value='w'; setup('pvp','0,0'); ctx={type:'pz',i,ply:0,clean:true,done:false};
  game.load(PZ[i][2]); render(); $('fx').textContent=''; text(`${PZ[i][0]}: putih jalan.`);
  btn('Hint',()=>{ ctx.clean=false; $('coach').textContent=PZ[i][4]; });
  btn('Lihat solusi',()=>{ ctx.clean=false; $('coach').textContent='Solusi: '+PZ[i][3].join(' ').replace('|',' atau '); });
  btn('Ulangi',()=>openPuzzle(i)); btn('Daftar puzzle',puzzleMenu);
}
function score(ok){
  const r=PZ[ctx.i][1], d=Math.round(32*((ok?1:0)-1/(1+10**((r-F.pr)/400))));
  F.pr+=d; F.streak=ok?F.streak+1:0; F.ph.push(`${PZ[ctx.i][0]} ${ok?'✔':'✘'}`); if(ok) inc1('pz'); keep(); ctx.scored=true; badges();
}
const basePlay=play;
play=mv=>{
  if(!ctx||ctx.type!=='pz') return basePlay(mv);
  if(ctx.done) return;
  const line=PZ[ctx.i][3], m=game.move(mv); if(!m) return;
  sel=null;
  if(!line[ctx.ply].split('|').includes(m.san)){ game.undo(); ctx.clean=false; if(!ctx.scored) score(false); render(); $('coach').textContent='Belum tepat, coba lagi.'; return; }
  if(++ctx.ply>=line.length){ ctx.done=true; if(!ctx.scored) score(ctx.clean); $('coach').textContent='Benar! Puzzle selesai.'; }
  else { game.move(line[ctx.ply++]); $('coach').textContent='Benar, lanjut.'; }
  render();
};

// Blindfold
function blindMenu(){
  quit(); text('Atur level, warna, dan waktu di atas, lalu mulai.');
  btn('Mulai blindfold',()=>{
    setup('ai',$('time').value); ctx={type:'blind',peek:0}; $('board').classList.add('blind'); $('fx').textContent='';
    const inp=document.createElement('input'); inp.placeholder='Langkah, misal e4, Nf3, e2e4'; $('fx').append(inp);
    const go=()=>{
      if(ended()||aiTurn()) return;
      const g=new Chess(game.fen()), v=inp.value.trim(), c=v.match(/^([a-h][1-8])([a-h][1-8])([qrbn])?$/);
      const m=c?g.move({from:c[1],to:c[2],promotion:c[3]||'q'}):g.move(v,{sloppy:true});
      if(!m){ $('coach').textContent='Langkah tidak legal.'; return; }
      inp.value=''; play({from:m.from,to:m.to,promotion:m.promotion});
    };
    inp.onkeydown=e=>{ if(e.key==='Enter') go(); }; btn('Jalankan',go);
    btn('Intip 5 detik (-50)',()=>{ ctx.peek++; $('board').classList.remove('blind'); setTimeout(()=>{ if(ctx&&ctx.type==='blind') $('board').classList.add('blind'); },5000); });
    btn('Keluar',()=>{ blindMenu(); newGame(); }); maybeAI();
  });
  text('Riwayat: '+(F.bh.slice(-6).join(' | ')||'kosong'));
}

// Achievement: [nama, badge, statistik, target]
const ACH=[['Langkah pertama','🥉','games',1],['Kemenangan pertama','🥇','wins',1],['Pejuang','⚔️','games',10],['Penakluk','🏅','wins',10],['Pemecah puzzle','🧩','pz',5],['Ahli taktik','🎯','pz',25],['Trophy pertama','🏆','trophy',1],['Kolektor trophy','💎','trophy',5],['Mata batin','🙈','bwin',1],['Grandmaster slayer','👑','t7',1],['Puncak dunia','🏔️','t8',1]];
function badges(){
  ACH.forEach(([n,i,k,g])=>{ if((F.s[k]||0)>=g&&!F.got.includes(n)){ F.got.push(n); const d=document.createElement('div'); d.className='toast'; d.textContent=`${i} Achievement: ${n}`; document.body.append(d); setTimeout(()=>d.remove(),3500); } });
  keep();
}
function achMenu(){
  quit(); text(`Terbuka ${F.got.length}/${ACH.length}. Level ${1+Math.floor(((F.s.games||0)+(F.s.pz||0))/5)}`);
  ACH.forEach(([n,i,k,g])=>text(`${F.got.includes(n)?i:'🔒'} ${n}: ${Math.min(F.s[k]||0,g)}/${g}`));
}

// Deteksi akhir partai
let counted=false;
const baseRender=render;
render=()=>{
  baseRender();
  if(ctx&&ctx.type==='pz') return;
  if(!ended()){ counted=false; return; }
  if(counted||(!game.history().length&&!over)||$('mode').value!=='ai') return;
  counted=true;
  const w=winner(), res=!w?'draw':w===$('side').value?'win':'loss';
  inc1('games'); if(res==='win') inc1('wins');
  if(ctx&&ctx.type==='blind'){
    const pts=Math.max(0,Math.round({win:1000,draw:500,loss:100}[res]*(1+$('level').selectedIndex/5))-50*ctx.peek);
    if(res==='win') inc1('bwin');
    F.bh.push(`${res} ${pts} poin`); $('coach').textContent=`Skor blindfold: ${pts}`; $('board').classList.remove('blind');
  }
  badges(); if(ctx&&ctx.type==='tour') tourResult(res);
};
counted=ended();

// Tombol lama yang tidak boleh dipakai saat tantangan
for(const a of ['hint','best','auto','undo','redo','human','review','load','practice']){ const f=actions[a]; actions[a]=()=>{ if(ctx) $('coach').textContent='Tidak bisa dipakai di mode ini.'; else f(); }; }
const baseNew=actions.new; actions.new=()=>{ quit(); baseNew(); };
document.querySelector('aside').insertAdjacentHTML('afterbegin','<div class="row" id="fmenu"></div><div id="fx"></div>');
for(const [l,f] of [['Turnamen',tourMenu],['Puzzle',puzzleMenu],['Blindfold',blindMenu],['Achievement',achMenu]]){ const b=document.createElement('button'); b.textContent=l; b.onclick=()=>{ cancel(); f(); }; $('fmenu').append(b); }
$('opbox').addEventListener('click',e=>{ if(e.target.closest('#oplist')&&ctx) quit(); },true);
