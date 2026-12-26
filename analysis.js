// Analisis pertandingan: nilai tiap posisi dengan Stockfish
const winPct = cp => 100/(1+Math.exp(-0.00368*cp));
function evaluate(fen){
  const g = new Chess(fen);
  if(g.in_checkmate()) return Promise.resolve({cp: g.turn()==='w' ? -10000 : 10000});
  if(g.in_draw() || g.in_stalemate()) return Promise.resolve({cp:0});
  return new Promise(res => search({fen, skill:20, depth:12}, best => res({cp:evalW, best})));
}
async function review(){
  const g = new Chess();
  if(!engine || !game.history().length || !g.load_pgn(game.pgn())){ $('coach').textContent='Mainkan beberapa langkah dulu.'; return; }
  const moves = g.history({verbose:true}), fens = [g.fen()];
  while(g.undo()) fens.unshift(g.fen());
  cancel();
  const run = token, evals = [];
  // Tombol lain membatalkan analisis
  for(let i=0;i<fens.length;i++){
    $('report').textContent = `Menganalisis ${i+1}/${fens.length}...`;
    const timer = setInterval(()=>{ if(token!==run){ clearInterval(timer); $('report').textContent='Analisis dibatalkan.'; } },300);
    evals.push(await evaluate(fens[i])); clearInterval(timer);
    if(token!==run) return;
  }
  const sum = {w:{acc:0,n:0,Blunder:0,Mistake:0,Inaccuracy:0}, b:{acc:0,n:0,Blunder:0,Mistake:0,Inaccuracy:0}};
  const rows = moves.map((m,i)=>{
    const sign = m.color==='w'?1:-1, best = evals[i].best;
    const same = best && best.from===m.from && best.to===m.to && (best.promotion||'')===(m.promotion||'');
    const loss = same ? 0 : Math.max(0, winPct(sign*evals[i].cp)-winPct(sign*evals[i+1].cp));
    const tag = same?'Terbaik': loss>=30?'Blunder': loss>=20?'Mistake': loss>=10?'Inaccuracy': loss>=5?'Good':'Excellent';
    const s = sum[m.color]; s.n++; if(tag in s) s[tag]++;
    s.acc += Math.max(0,Math.min(100,103.17*Math.exp(-0.04354*loss)-3.17));
    const tip = !same && loss>=10 && best ? `, lebih baik ${best.from}-${best.to}` : '';
    return `<li>${m.color==='w'?'Putih':'Hitam'} ${m.san}: ${tag} (${(evals[i+1].cp/100).toFixed(1)})${tip}</li>`;
  });
  const head = ['w','b'].map(c=>{ const s=sum[c]; return s.n ? `<p>${c==='w'?'Putih':'Hitam'}: akurasi ${(s.acc/s.n).toFixed(0)}%, blunder ${s.Blunder}, mistake ${s.Mistake}, inaccuracy ${s.Inaccuracy}</p>` : ''; }).join('');
  $('report').innerHTML = head+'<ol>'+rows.join('')+'</ol>';
  maybeAI();
}
actions.review = review;
