// Tata letak satu layar + panah coretan
(()=>{
const q=s=>document.querySelector(s), el=(h)=>{ const t=document.createElement('template'); t.innerHTML=h; return t.content.firstChild; };
const aside=q('aside'), rows=[...aside.querySelectorAll(':scope>.row')];
const byA=a=>aside.querySelector(`[data-a="${a}"]`);
const bar=el('<nav id="tools"></nav>');
['hint','undo','redo','flip'].forEach(a=>bar.append(byA(a)));
const draw=el('<button id="drawbtn" aria-pressed="false">Panah</button>'); bar.append(draw);
q('section').append(bar);

const names=['Main','Belajar','Tantangan','Catatan'], tabs=el('<div id="tabs" role="tablist"></div>'), panes=names.map(()=>el('<div class="pane"></div>'));
const open=i=>{ panes.forEach((p,k)=>p.hidden=k!==i); [...tabs.children].forEach((b,k)=>b.setAttribute('aria-selected',k===i)); };
names.forEach((n,i)=>{ const b=el(`<button role="tab">${n}</button>`); b.onclick=()=>open(i); tabs.append(b); });
const row=(...a)=>{ const d=el('<div class="row"></div>'); d.append(...a.map(byA)); return d; };
const main=row('draw','resign'), coachRow=row('best','auto','human'), pract=row('practice'), an=row('review'), io=row('load','fen','pgn');
const setup=el('<div id="setup"></div>'); setup.append($('mode'),$('side'),$('level'),$('time'));
panes[0].append(setup,main,$('moves'));
panes[1].append(coachRow,$('opbox'),pract);
panes[2].append($('fmenu'),$('fx'));
panes[3].append(an,$('report'),$('io'),io);
rows.forEach(r=>{ if(!r.children.length) r.remove(); });
aside.append(tabs,...panes); open(0);

// Panah: klik kanan seret di desktop, tombol Panah di HP
const area=$('area'), svg=el('<svg xmlns="http://www.w3.org/2000/svg" id="ann" viewBox="0 0 8 8"></svg>'); area.append(svg);
let marks=new Set(), from=null, drawing=false, fen=game.fen();
const square=e=>{ const r=$('board').getBoundingClientRect(); let x=Math.floor((e.clientX-r.left)/r.width*8), y=Math.floor((e.clientY-r.top)/r.height*8);
  if(x<0||x>7||y<0||y>7) return null; if(flip){ x=7-x; y=7-y; } return 'abcdefgh'[x]+(8-y); };
function paint(){
  let h='';
  for(const k of marks){ const [a,b]=k.split('-'), [x,y]=xy(a).map(v=>v+.5);
    if(a===b){ h+=`<circle cx="${x}" cy="${y}" r=".44" fill="none" stroke="#e08a2e" stroke-width=".09"/>`; continue; }
    const [u,v]=xy(b).map(v=>v+.5), t=Math.atan2(v-y,u-x), c=Math.cos(t), s=Math.sin(t), bx=u-.42*c, by=v-.42*s;
    h+=`<g fill="#e08a2e" opacity=".85"><line x1="${x+.2*c}" y1="${y+.2*s}" x2="${bx}" y2="${by}" stroke="#e08a2e" stroke-width=".17"/><polygon points="${u},${v} ${bx-.24*s},${by+.24*c} ${bx+.24*s},${by-.24*c}"/></g>`;
  }
  svg.innerHTML=h;
}
area.addEventListener('contextmenu',e=>e.preventDefault());
area.addEventListener('pointerdown',e=>{
  if(e.button===2||drawing){ from=square(e); e.preventDefault(); }
  else if(marks.size){ marks.clear(); paint(); }
});
window.addEventListener('pointerup',e=>{
  if(!from) return; const to=square(e);
  if(to){ const k=from+'-'+to; marks.delete(k)||marks.add(k); paint(); } from=null;
});
window.addEventListener('pointercancel',()=>from=null);
$('board').addEventListener('click',e=>{ if(drawing) e.stopPropagation(); },true);
draw.onclick=()=>{ drawing=!drawing; draw.setAttribute('aria-pressed',drawing); area.classList.toggle('drawing',drawing); if(!drawing){ marks.clear(); paint(); } };
const prev=render;
render=()=>{ if(game.fen()!==fen){ fen=game.fen(); marks.clear(); } prev(); paint(); };
render();
})();
