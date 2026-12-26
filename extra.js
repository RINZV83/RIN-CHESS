// Langkah "ala manusia": pilih acak dari langkah yang masih bagus
const baseOnEngine = onEngine;
onEngine = line => {
  const m = line.match(/ multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/);
  if(job && job.lines && m){
    job.lines[m[1]-1] = {move:m[4], cp: m[2]==='cp' ? +m[3] : (+m[3]>0?10000:-10000)};
    if(m[1]!=='1') return;
  }
  baseOnEngine(line);
};
function humanMove(done){
  const lines = [];
  search({skill:20, depth:10, multi:4, lines}, best=>{
    const top = lines[0];
    const ok = top && top.cp<10000 ? lines.slice(1).filter(l=>l && winPct(top.cp)-winPct(l.cp)<=7) : [];
    if(!ok.length || Math.random()<0.3) return done(best);
    const u = ok[Math.floor(Math.random()*ok.length)].move;
    done({from:u.slice(0,2), to:u.slice(2,4), promotion:u[4]});
  });
}
actions.human = ()=>{
  if(!engine || ended() || aiTurn()) return;
  $('coach').textContent='Mikir...';
  humanMove(mv=>{ hint=mv; hintLv=3; render(); $('coach').textContent=`Saran ala manusia: ${mv.from} ke ${mv.to}.`; });
};

// Pembukaan: database lichess-org/chess-openings (CC0)
let openings;
async function loadOpenings(){
  if(openings) return openings;
  const base='https://raw.githubusercontent.com/lichess-org/chess-openings/master/';
  const files = await Promise.all([...'abcde'].map(f=>fetch(base+f+'.tsv').then(r=>{ if(!r.ok) throw 0; return r.text(); })));
  return openings = files.flatMap(t=>t.trim().split('\n').slice(1).map(l=>{ const [eco,name,pgn]=l.split('\t'); return {eco,name,pgn}; }));
}
async function showOpenings(){
  const q = $('opq').value.toLowerCase(), list = $('oplist');
  try{
    list.textContent='Memuat...';
    const found = (await loadOpenings()).filter(o=>(o.eco+' '+o.name).toLowerCase().includes(q));
    list.textContent = found.length ? '' : 'Tidak ketemu. Coba nama Inggris, misal Sicilian.';
    found.slice(0,40).forEach(o=>{
      const b=document.createElement('button'); b.textContent=`${o.eco} ${o.name}`;
      b.onclick=()=>openOpening(o); list.append(b);
    });
  }catch(e){ list.textContent='Gagal memuat database. Cek internet.'; }
}
function openOpening(o){
  const g=new Chess(); g.load_pgn(o.pgn);
  $('mode').value='pvp'; cancel(); over=''; resetClock();
  redo=g.history({verbose:true}).reverse(); game=new Chess(); render(); save();
  $('coach').textContent=`${o.name}: ${o.pgn}. Pencet Redo untuk maju, Undo untuk mundur.`;
}
$('opq').oninput=showOpenings;
$('opbox').ontoggle=()=>{ if($('opbox').open) showOpenings(); };
actions.practice = ()=>{
  cancel(); redo=[]; $('mode').value='ai'; $('side').value=game.turn(); save(); render();
  $('coach').textContent='Lanjut lawan komputer dari posisi ini.';
};
