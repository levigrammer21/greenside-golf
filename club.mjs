import {STARTERS,BUILT_INS,STYLES,distance,holeProblem} from './courses.mjs?v=1.2.0';
import {newRound,relative,summarize,SKILLS,level,BAG} from './golf.mjs?v=1.2.0';
import {overview} from './render.mjs?v=1.2.0';
import {handicapFor,humanError,VERSION,defaultOutfit,layoutId,boardId} from './store.mjs?v=1.2.0';
import {$,$$,btn,esc,heading,icon,htmlTable,modal,working,toast,listen,stats,scoreCard,formatDate,yd,pct,avg} from './ui.mjs?v=1.2.0';

export const hero=(head,copy,buttons='',tag='Greenside Golf')=>'<section class="hero"><img class="art" src="./img/lakeside-hero.webp" alt="">'+
 '<div class="hero-copy"><span class="eyebrow">'+esc(tag)+'</span><h1>'+head+'</h1>'+(copy?'<p>'+esc(copy)+'</p>':'')+
 (buttons?'<div class="actions">'+buttons+'</div>':'')+'</div><div class="hero-caption">'+icon('pin')+' Lakeside Country Club</div></section>';
const tile=(c)=>'<button type="button" class="course-tile" data-course="'+esc(c.id)+'">'+
  (c.starter?'<img class="tile-art" src="./img/'+c.id+'.webp" alt="">':'<div class="tile-art placeholder-map" style="background:linear-gradient(145deg,'+STYLES[c.theme].dark+','+STYLES[c.theme].fair+');display:grid;place-items:center;color:#fff4d3">'+icon('flag',true)+'</div>')+
  '<div class="tile-body"><span class="eyebrow">'+esc(STYLES[c.theme].label)+'</span><h3>'+esc(c.name)+'</h3>'+
  '<span class="tiny">'+(Array.isArray(c.holes)?c.holes.length:c.holes)+' holes · Par '+(c.par||c.holes.reduce((s,h)=>s+h.par,0))+'</span></div></button>';
const link=(text,route,graphic,style='')=>'<button class="button '+style+'" data-go="'+route+'">'+(graphic?icon(graphic):'')+esc(text)+'</button>';
const jump=(iconName,title,body,route)=>'<button class="jump" data-go="'+route+'"><span class="tile-icon">'+icon(iconName)+'</span><span><h3>'+esc(title)+'</h3><p>'+esc(body)+'</p></span></button>';
const panel=(title,body)=>'<section class="panel stack"><h3>'+esc(title)+'</h3>'+body+'</section>';
const courseRoute=id=>'course/'+id;
const palettes={
  shirt:['#edc478','#f2ebe0','#a44b45','#537b66','#52658b','#a790ae'],
  bottom:['#30483e','#a99573','#ebe3c5','#384152','#754f45','#5f5e58'],
  skin:['#f2c6a0','#d9a17c','#b97d57','#966247','#774c38','#512f27'],
  hat:['#eee5d2','#314d43','#bf745b','#70805a','#3d495a','#d2a153'],
  shoes:['#eee5d2','#373530','#997e65','#6a775d','#654c51','#b4bbe3'],
  bag:['#9e4d4d','#344e48','#d3a758','#5f4c68','#3f526d','#c1ad87']
};
const vanity=(o)=>'<svg viewBox="0 0 170 150" width="170" height="150" role="img" aria-label="Your golfer’s outfit"><ellipse cx="84" cy="137" rx="58" ry="9" fill="#dce4d1"/>'+
 '<path d="M113 71Q122 66 128 74L141 126Q140 136 128 135l-16-45Z" fill="'+esc(o.bag)+'"/><path d="m121 75 20-38m-6 12 9 3m-18 27 18-19" stroke="#647668" stroke-width="3"/>'+
 (o.bottomStyle==='shorts'?'<path d="M72 107v19m25-19v19" stroke="'+esc(o.skin)+'" stroke-width="10" stroke-linecap="round"/>'+
 '<path d="M72 92v17m25-17v17" stroke="'+esc(o.bottom)+'" stroke-width="14" stroke-linecap="round"/>':
 '<path d="M72 92v34m25-34v34" stroke="'+esc(o.bottom)+'" stroke-width="14" stroke-linecap="round"/>')+
 '<path d="M65 132h15m12 0h14" stroke="'+esc(o.shoes)+'" stroke-width="8" stroke-linecap="round"/>'+
 '<path d="M66 49q17-11 36 0l10 20-12 4-2 22H70l-2-22-13-6z" fill="'+esc(o.shirt)+'"/>'+
 '<path d="M60 68 52 90m54-20 10 18" stroke="'+esc(o.skin)+'" stroke-width="8" stroke-linecap="round"/>'+
 '<circle cx="84" cy="32" r="17" fill="'+esc(o.skin)+'"/>'+
 (o.hatStyle==='visor'?'<path d="M67 27H103L115 32H66Z" fill="'+esc(o.hat)+'"/>':o.hatStyle==='none'?'':'<path d="M66 31c2-23 36-23 37-1l11 3H65z" fill="'+esc(o.hat)+'"/>')+'</svg>';

export function setupClub(ctx){
  const {host,go,store,openGame,openEditor}=ctx;
  const uid=()=>store.identity.uid;
  const bindTiles=()=>$$('[data-course]',host).forEach(b=>b.onclick=()=>go(courseRoute(b.dataset.course)));
  function hub(){
    host.innerHTML='<div class="flow">'+hero('The Rec Club','Choose a game and head out to play.','','The Rec Club')+
      '<section><div class="section-head"><div><h2>Games</h2></div></div><div class="course-grid club-game-grid">'+
      '<button class="course-tile" data-go="home"><img src="./img/lakeside.webp" alt="" class="tile-art"><div class="tile-body"><h3>Greenside Golf</h3><span class="tiny">Play 3 courses, build your own, and compete</span></div></button>'+
      '<button class="course-tile bb-tile" data-go="garden"><img src="./img/backyard-golden-carrot.webp" alt="" class="tile-art"><div class="tile-body"><h3>Backyard Bounty</h3><span class="tiny">Grow unusual crops, breed seeds, and hatch pets</span></div></button>'+
      '<button class="course-tile" data-go="rtl"><img src="./img/rtl-stadium.webp" alt="" class="tile-art"><div class="tile-body"><h3>Road to the League</h3><span class="tiny">Build a football franchise and climb five competitive leagues</span></div></button>'+
      '<button class="course-tile" data-go="critterforge"><img src="./critterforge/tile.webp" alt="" class="tile-art"><div class="tile-body"><h3>Critterforge</h3><span class="tiny">Recruit creatures, explore dungeons, and discover fusions</span></div></button>'+
      '</div></section></div>';
  }
  async function home(){
    const rounds=await store.rounds(false);
    if(!ctx.is('home'))return;
    const resume=rounds.find(r=>r.mode!=='practice'&&!r.complete&&!r.dismissed);
    host.innerHTML='<div class="flow">'+hero('Lakeside<br>Country Club','Eighteen holes from the clubhouse through the pine ridges and back along the lake.',
      link('Play golf','play','flag','gold')+(resume?btn('Resume round','resume-home',{style:'ghost',icon:'clock'}):link('My courses','workshop','brush','ghost')))+
      '<section><div class="section-head"><div><h2>Greenside courses</h2></div>'+link('Explore','explore','right','mini')+'</div><div class="course-grid starter-courses">'+STARTERS.map(tile).join('')+'</div></section>'+
      '<section><div class="section-head"><div><h2>The clubhouse</h2></div></div><div class="three-col">'+
      jump('cup','Pro Career','Season calendar and majors','career')+jump('people','Multiplayer','A shared tour with friends','multi')+
      jump('flag','Leagues','Run your own season','leagues')+jump('person','My Golfer','Skills and outfits','golfer')+
      jump('book','Record Book','Scores and lifetime stats','records')+jump('people','Friends','Find your playing group','friends')+jump('brush','My Courses','Open the course workshop','workshop')+'</div></section></div>';
    bindTiles();
    listen('#resume-home','click',e=>working(e.currentTarget,()=>resumeRound(resume)));
  }
  async function resumeRound(r){
    if(r.competition){go('competition/'+r.competition.id);return;}
    const c=r.mode==='practice'?await store.practiceCourse(r.courseId)||await store.club(r.courseId,r.version):await store.club(r.courseId,r.version);
    openGame(c,r,{back:r.mode==='practice'?'workshop':'play'});
  }
  async function play(){
    const r=await store.rounds(false);
    if(!ctx.is('play'))return;
    const open=r.filter(r=>!r.complete&&!r.dismissed&&r.mode!=='scramble');
    host.innerHTML=heading('Play Golf','Choose a course for an exhibition round or return to a saved scorecard.')+
      '<div class="flow">'+(open.length?panel('Saved rounds',open.map(x=>'<div class="list-row"><div><b>'+esc(x.courseName)+'</b><div class="tiny muted">'+esc(x.mode)+' · Hole '+(x.index+1)+' of '+x.order.length+'</div></div>'+
      '<div class="group"><button class="button mini" data-resume="'+esc(x.id)+'">Resume</button><button class="button mini danger" data-dismiss="'+esc(x.id)+'">Retire</button></div></div>').join('')):'')+
      '<section><div class="section-head"><div><h2>Greenside courses</h2></div>'+link('Find a course','explore','map','mini')+'</div><div class="course-grid starter-courses">'+STARTERS.map(tile).join('')+'</div></section></div>';
    bindTiles();
    $$('[data-resume]').forEach(b=>b.onclick=()=>working(b,()=>resumeRound(open.find(x=>x.id===b.dataset.resume))));
    $$('[data-dismiss]').forEach(b=>b.onclick=()=>{
      const round=open.find(x=>x.id===b.dataset.dismiss);
      const d=modal('Retire this round?','<p>Your completed holes remain in your practice history. You can start another round at any time.</p>'+btn('Retire round','confirm-retire',{style:'danger'}));
      $('#confirm-retire').onclick=e=>working(e.currentTarget,async()=>{await store.dismissRound(round.id);d.close();play();});
    });
  }
  async function explore(){
    const route='explore';
    host.innerHTML=heading('Explore Courses','Browse Greenside’s courses or find a friend’s property.')+
      '<div class="flow"><div class="group">'+link('My Courses','workshop','brush','primary')+'</div><section class="panel stack"><h3>Find a friend’s course</h3><form id="find-course" class="inline-form"><label>Course code<input name="code" required placeholder="Enter course code" maxlength="28" autocapitalize="characters"></label><button class="button primary">Find course</button></form></section>'+
      '<section><div class="section-head"><div><h2>Greenside courses</h2></div></div><div class="course-grid starter-courses">'+STARTERS.map(tile).join('')+'</div></section>'+
      '<section id="favorites"></section><section id="featured"></section></div>';
    $('#find-course').onsubmit=e=>{
      e.preventDefault();const form=e.currentTarget,key=String(new FormData(form).get('code')).trim();
      working(form.querySelector('button'),async()=>{
        const starter=BUILT_INS.find(x=>x.id===key.toLowerCase());
        const c=await store.club(starter?.id||key.toUpperCase());go(courseRoute(c.id));
      });
    };
    bindTiles();
    const [fav,featured]=await Promise.all([
      Promise.allSettled((store.user.favorites||[]).map(id=>BUILT_INS.find(c=>c.id===id)||store.listing(id))),
      store.featured().catch(()=>[])
    ]);
    if(!ctx.is(route))return;
    const list=fav.filter(x=>x.status==='fulfilled'&&x.value&&(x.value.starter||x.value.visible)).map(x=>x.value);
    $('#favorites').innerHTML='<div class="section-head"><div><h2>Favorites</h2></div></div>'+
      (list.length?'<div class="course-grid">'+list.map(tile).join('')+'</div>':'<p class="muted small">Save a course from its overview to find it here.</p>');
    $('#featured').innerHTML='<div class="section-head"><div><h2>Featured tour courses</h2></div></div>'+
      (featured.length?'<div class="course-grid">'+featured.map(tile).join('')+'</div>':'<p class="muted small">'+(store.offline?'Sign in to see community courses.':'The community tour has no featured courses yet.')+'</p>');
    bindTiles();
  }
  async function coursePage(id,version){
    const route=courseRoute(id)+(version?'/'+version:'');
    const c=await store.club(id,version);
    if(!ctx.is(route))return;
    const par=c.holes.reduce((s,h)=>s+h.par,0);
    const yardage=c.holes.reduce((s,h)=>s+Math.round(distance(h.tee,h.cup)),0);
    const favor=(store.user.favorites||[]).includes(id);
    host.innerHTML=heading(c.name,c.description,STYLES[c.theme].label)+
      '<div class="flow"><div class="group">'+btn('Play 9 holes','start-nine',{style:'primary',icon:'flag'})+
      (c.holes.length===18?btn('Play 18 holes','start-full',{style:'primary',icon:'flag'})+btn('Back nine','start-back',{style:'mini'}):'')+
      btn(favor?'Favorited':'Favorite','favorite-course',{style:favor?'selected':'',icon:'star'})+
      (!c.starter?btn('Copy code','share-course',{icon:'right'}):'')+'</div>'+
      '<div class="'+(STARTERS.includes(c)?'flow':'two-col')+'"><section class="panel map-panel"><canvas class="course-map'+(STARTERS.includes(c)?' lakeside-map':'')+'" id="course-preview" aria-label="Course map"></canvas>'+
      '<div class="stack map-controls"><div class="spread"><b id="course-spot">Property overview</b>'+btn('Overview','overview-course',{style:'mini',icon:'map'})+'</div>'+
      '<div class="hole-pills">'+c.holes.map((h,i)=>'<button aria-label="Preview hole '+(i+1)+'" data-hole="'+i+'">'+(i+1)+'</button>').join('')+'</div></div></section>'+
      '<section class="panel stack"><div class="spread"><h3>Course scorecard</h3><span class="pill">'+esc(c.starter?'Starter layout':'Code '+id)+'</span></div>'+
      stats([['Holes',c.holes.length],['Par',par],['Yardage',yardage.toLocaleString()]])+htmlTable(['Hole','Name','Par','Yards'],c.holes.map((h,i)=>[i+1,esc(h.name||'—'),h.par,Math.round(distance(h.tee,h.cup))]))+'</section></div>'+
      '<section class="panel stack"><div class="spread"><h3>Course records</h3><select id="board-length" aria-label="Record round length" style="width:auto">'+(c.holes.length===18?'<option value="18">18 holes</option>':'')+'<option value="9">'+(c.holes.length===18?'Front nine':'9 holes')+'</option>'+(c.holes.length===18?'<option value="back">Back nine</option>':'')+'</select></div>'+
      '<div id="board-content"><p class="muted small">Loading record book…</p></div></section>'+
      (c.starter?'':'<div class="two-col"><section id="rating" class="panel stack"><h3>Club rating</h3><p class="muted small">Loading ratings…</p></section><section id="versions" class="panel stack"><h3>Published layouts</h3></section></div>')+
      '</div>';
    const cv=$('#course-preview');
    function showMap(h,i){
      overview(cv,c,h);
      $('#course-spot').textContent=h?'Hole '+(i+1)+' · '+(h.name||'')+' · '+yd(distance(h.tee,h.cup)):'Property overview';
      $$('[data-hole]').forEach(b=>b.setAttribute('aria-current',b.dataset.hole===String(i)));
    }
    showMap();
    $('#overview-course').onclick=()=>showMap();
    $$('[data-hole]').forEach(b=>b.onclick=()=>showMap(c.holes[Number(b.dataset.hole)],Number(b.dataset.hole)));
    async function start(n,back=false){
      const holes=c.holes.slice(back?9:0,back?18:n);
      const r=newRound(c,{order:holes.map(h=>h.id),mode:store.offline?'practice':'exhibition'});
      r.layout=layoutId(c,r.order);
      if(store.offline)await store.setPracticeCourse(c);
      await store.saveRound(r);openGame(c,r,{back:route});
    }
    listen('#start-nine','click',e=>working(e.currentTarget,()=>start(9)));
    listen('#start-full','click',e=>working(e.currentTarget,()=>start(18)));
    listen('#start-back','click',e=>working(e.currentTarget,()=>start(9,true)));
    $('#favorite-course').onclick=e=>working(e.currentTarget,async()=>{
      const current=(store.user.favorites||[]);
      const next=current.includes(id)?current.filter(x=>x!==id):[...current,id];
      await store.changeProfile({favorites:next});
      const b=$('#favorite-course');
      if(ctx.is(route)&&b){b.innerHTML=icon('star')+(next.includes(id)?'Favorited':'Favorite');b.classList.toggle('selected',next.includes(id));}
    });
    listen('#share-course','click',e=>working(e.currentTarget,async()=>{
      if(navigator.clipboard)try{await navigator.clipboard.writeText(id);toast('Copied '+id);return;}catch{}
      modal('Course code','<label>Share this code<input readonly value="'+esc(id)+'" onclick="this.select()"></label>');
    }));
    const load=()=>drawBoard(c,$('#board-length').value,route);
    $('#board-length').onchange=load;load();
    if(!c.starter){
      const values=await Promise.allSettled([store.rating(id),store.versions(id)]);
      if(!ctx.is(route))return;
      const ratings=values[0].status==='fulfilled'?values[0].value:[];
      $('#rating').innerHTML='<h3>Club rating</h3><p class="muted small">'+(ratings.length?avg(ratings.reduce((s,x)=>s+x,0),ratings.length)+' / 5 · '+ratings.length+' ratings':'No ratings yet.')+'</p>'+
        '<div class="group">'+[1,2,3,4,5].map(x=>'<button class="button mini" data-rate="'+x+'" aria-label="Rate '+x+' stars">'+x+' '+icon('star')+'</button>').join('')+'</div>';
      $$('[data-rate]').forEach(b=>b.onclick=()=>working(b,async()=>{await store.rating(id,Number(b.dataset.rate));toast('Rating saved');coursePage(id,version);}));
      const versions=values[1].status==='fulfilled'?values[1].value:[];
      $('#versions').innerHTML='<h3>Published layouts</h3>'+versions.map(v=>'<div class="list-row"><span>'+esc(formatDate(v.updated))+' · '+v.holes+' holes</span>'+
        link(v.version===c.version?'Viewing':'Open',courseRoute(id)+'/'+v.version,'map','mini')+'</div>').join('');
    }
  }
  async function drawBoard(c,selection,route){
    const n=selection==='back'?9:Number(selection);
    const target=$('#board-content');
    if(!target)return;
    if(store.offline){target.innerHTML='<p class="muted small">Sign in to see official player records.</p>';return;}
    try{
      const board=await store.board(c,n,selection==='back'?'back':'');
      if(!ctx.is(route)||!target.isConnected||$('#board-length').value!==selection)return;
      const personal=board.players.find(p=>p.owner===uid());
      const holeTops=new Map();
      const people=board.players.map(p=>p.personal).sort((a,b)=>a.strokes-b.strokes||a.completed-b.completed);
      for(const p of board.players){
        for(const h of Object.values(p.holeBests||{})){
          const current=holeTops.get(h.id);
          if(!current||h.strokes<current.strokes)holeTops.set(h.id,{...h,names:[p.name]});
          else if(h.strokes===current.strokes)current.names.push(p.name);
        }
      }
      const all=board.players.reduce((s,x)=>s+x.rounds,0),long=Math.max(0,...board.players.map(p=>p.longDrive||0));
      target.innerHTML='<div class="stack">'+stats([['Course record',board.best?.strokes||'—'],['Your best',personal?.personal?.strokes||'—'],['Player rounds',all],['Longest drive',long?yd(long):'—']])+
        htmlTable(['Position','Golfer','Strokes','To par','Scorecard'],people.slice(0,40).map((r,i,a)=>{
          const rank=a.findIndex(x=>x.strokes===r.strokes)+1;
          return [rank,esc(r.name),r.strokes,relative(r.strokes-r.par),'<button class="button mini" data-board="'+i+'">View</button>'];
        }))+
        '<details><summary>Hole records</summary>'+htmlTable(['Hole','Player','Strokes'],[...holeTops.values()].sort((a,b)=>a.number-b.number).map(h=>[esc(h.name||h.number),esc(h.names.join(', ')),h.strokes]))+'</details>'+
        '<details><summary>Scoring averages</summary>'+htmlTable(['Golfer','Rounds','Average'],board.players.sort((a,b)=>a.strokes/a.rounds-b.strokes/b.rounds).map(p=>[esc(p.name),p.rounds,avg(p.strokes,p.rounds)]))+'</details>'+
        '<details><summary>Recent scorecards and aces</summary>'+htmlTable(['Date','Golfer','Strokes','Aces','Scorecard'],board.recent.map((r,i)=>[
          formatDate(r.completed),esc(r.name),r.strokes,r.aces,'<button class="button mini" data-recent="'+i+'">View</button>'
        ]))+'</details><details><summary>Hole-in-one history</summary>'+htmlTable(['Date','Golfer','Holes'],board.aces.map(r=>[
          formatDate(r.completed),esc(r.name),r.score.filter(h=>h.strokes===1).map(h=>h.number).join(', ')
        ]))+'</details></div>';
      $$('[data-board]').forEach(b=>b.onclick=()=>{const r=people[Number(b.dataset.board)];modal(r.name,scoreCard(c.name,r.score));});
      $$('[data-recent]').forEach(b=>b.onclick=()=>{const r=board.recent[Number(b.dataset.recent)];modal(r.name,scoreCard(c.name,r.score));});
    }catch(e){if(target.isConnected)target.innerHTML='<p class="error">'+esc(humanError(e))+'</p>';}
  }
  async function workshop(){
    const drafts=await store.drafts();
    if(!ctx.is('workshop'))return;
    const cards=await Promise.all(drafts.map(async d=>({draft:d,live:await store.listing(d.id).catch(()=>null)})));
    if(!ctx.is('workshop'))return;
    host.innerHTML=heading('My Courses','Landscape a connected property, route your holes, and share the published layout.')+
      '<div class="group">'+btn('Create a property','create-course',{style:'primary',icon:'plus',disabled:drafts.length>=3})+
      '<span class="pill">'+drafts.length+' of 3 properties</span></div><div class="flow spaced">'+
      (drafts.length?'<div class="three-col">'+cards.map(({draft:d,live},i)=>{
        const n=d.holes.filter(h=>!holeProblem(d,h)).length;
        return '<section class="panel stack"><canvas class="course-map" data-draft-preview="'+i+'" style="height:133px"></canvas>'+
          '<div><p class="eyebrow">'+esc(STYLES[d.theme].label)+'</p><h3>'+esc(d.name)+'</h3></div>'+
          '<p class="muted tiny">'+n+' valid holes · '+(live?.visible?live.holes+' published · '+d.id:'Draft')+'</p>'+
          '<div class="group"><button class="button primary mini" data-edit-draft="'+i+'">Edit property</button>'+
          (live?.visible?link('Visit',courseRoute(d.id),'flag','mini'):'')+
          (live&&live.visible&&live.holes===18?'<button class="button mini" data-feature="'+i+'">'+(store.user.featured===d.id?'Unfeature':'Feature')+'</button>':'')+
          (live?'<button class="button mini" data-visible="'+i+'">'+(live.visible?'Close course':'Reopen')+'</button>':'')+'</div></section>';
      }).join('')+'</div>':'<div class="panel stack"><h3>Your first property</h3><p class="muted small">Create a property, paint a fairway and green, then place a tee and cup. Nine valid holes are enough to publish.</p></div>')+'</div>';
    $$('[data-draft-preview]').forEach(cv=>overview(cv,cards[Number(cv.dataset.draftPreview)].draft));
    $$('[data-edit-draft]').forEach(b=>b.onclick=()=>openEditor(cards[Number(b.dataset.editDraft)].draft));
    $$('[data-feature]').forEach(b=>b.onclick=()=>working(b,async()=>{
      const d=cards[Number(b.dataset.feature)].draft;
      await store.feature(store.user.featured===d.id?'':d.id);toast('Tour selection updated');workshop();
    }));
    $$('[data-visible]').forEach(b=>b.onclick=()=>working(b,async()=>{
      const c=cards[Number(b.dataset.visible)];await store.setVisible(c.draft.id,!c.live.visible);workshop();
    }));
    $('#create-course').onclick=()=>{
      const d=modal('Create a property','<form id="new-property" class="stack"><label>Course name<input name="name" required maxlength="56"></label>'+
        '<label>Landscape<select name="theme">'+Object.entries(STYLES).map(([id,s])=>'<option value="'+id+'">'+s.label+'</option>').join('')+'</select></label>'+
        '<button class="button primary">Open workshop</button></form>');
      $('#new-property').onsubmit=e=>{
        e.preventDefault();const form=e.currentTarget,f=new FormData(form);
        working(form.querySelector('button'),async()=>{const course=await store.makeDraft(String(f.get('name')),String(f.get('theme')));d.close();openEditor(course);});
      };
    };
  }
  async function golfer(){
    const progress=await store.progression();
    if(!ctx.is('golfer'))return;
    const outfit={...defaultOutfit,...store.user.outfit};
    host.innerHTML=heading('My Golfer','Every completed hole develops the skills you used. All clubs and outfits are available from day one.')+
      '<div class="flow"><div class="two-col">'+panel(store.user.name,'<div style="text-align:center" id="vanity">'+vanity(outfit)+'</div>'+
        '<div class="two-col"><label>Bottom style<select id="bottom-style"><option value="trousers">Trousers</option><option value="shorts">Shorts</option></select></label>'+
        '<label>Headwear<select id="hat-style"><option value="cap">Cap</option><option value="visor">Visor</option><option value="none">No hat</option></select></label></div>'+
        Object.entries(palettes).map(([key,colors])=>'<div class="stack"><b class="small">'+({bottom:'Pants & shorts',skin:'Appearance'}[key]||key[0].toUpperCase()+key.slice(1))+'</b><div class="swatch-row">'+
          colors.map((color,i)=>'<button class="swatch" style="background:'+color+'" data-outfit="'+key+'" data-color="'+color+'" aria-label="'+key+' shade '+(i+1)+'" aria-pressed="'+(outfit[key]===color)+'"></button>').join('')+'</div></div>').join(''))+
      panel('Golfer skills',SKILLS.map(key=>'<div class="stack" style="gap:4px"><div class="spread small"><b>'+key+'</b><span>'+Math.round(level(progress.xp[key]))+'</span></div><div class="progress"><span style="width:'+level(progress.xp[key])+'%"></span></div></div>').join(''))+'</div>'+
      panel('Golf bag',htmlTable(['Club','Carry rating','Loft'],BAG.map(c=>[esc(c.name),yd(c.yd),c.loft+'°'])))+'</div>';
    const saveOutfit=()=>store.changeProfile({outfit:{...outfit}}).catch(e=>toast(humanError(e)));
    for(const [id,key,val] of [['#bottom-style','bottomStyle','trousers'],['#hat-style','hatStyle','cap']]){
      $(id).value=outfit[key]||val;
      $(id).onchange=e=>{outfit[key]=e.currentTarget.value;$('#vanity').innerHTML=vanity(outfit);saveOutfit();};
    }
    $$('[data-outfit]').forEach(b=>b.onclick=async()=>{
      const key=b.dataset.outfit;outfit[key]=b.dataset.color;
      $('#vanity').innerHTML=vanity(outfit);
      $$('[data-outfit="'+key+'"]').forEach(x=>x.setAttribute('aria-pressed',x===b));
      await saveOutfit();
    });
  }
  async function records(){
    const rounds=await store.rounds();
    if(!ctx.is('records'))return;
    const complete=rounds.filter(r=>r.complete&&r.mode!=='practice'&&r.mode!=='scramble');
    const all=summarize(complete.flatMap(r=>r.cards));
    const best=n=>complete.filter(r=>r.order.length===n&&!r.cards.some(h=>h.picked)).map(x=>summarize(x.cards).strokes).sort((a,b)=>a-b)[0]||'—';
    const tables=[
      ['Driving',[['Avg tee drive',avg(all.driveYds,all.drives,' yd')],['Longest drive',all.longDrive?yd(all.longDrive):'—'],['Fairways',pct(all.fairways,all.fairwaysAtt)],['Greens in regulation',pct(all.gir,all.holes)]]],
      ['Short game',[['Approach proximity',avg(all.proximity,all.approaches,' yd')],['Sand saves',pct(all.sandSave,all.sand)],['Scrambling',pct(all.scrambleSave,all.scramble)],['Penalties',all.penalties]]],
      ['Putting',[['Putts / round',avg(all.putts,complete.length)],['Putts / hole',avg(all.putts,all.holes)],['One-putt holes',pct(all.ones,all.holes)],['Three-putt holes',pct(all.threes,all.holes)],['Longest putt',all.longPutt?(all.longPutt*3).toFixed(1)+' ft':'—']]],
      ['Scoring',[['Albatrosses',all.albatross],['Eagles',all.eagles],['Birdies',all.birdies],['Pars',all.pars],['Bogeys',all.bogeys],['Double bogey or worse',all.doubles],['Holes in one',all.aces]]]
    ];
    const bestByCourse=new Map();
    for(const r of complete.filter(r=>!r.cards.some(c=>c.picked))){
      const key=boardId(r.courseId,r.category,r.cards.length,r.layout);
      const s=summarize(r.cards);
      if(!bestByCourse.has(key)||s.strokes<bestByCourse.get(key).strokes)bestByCourse.set(key,{name:r.courseName,len:r.cards.length,...s});
    }
    host.innerHTML=heading('Record Book','Review your completed rounds, personal bests and playing trends.')+
      '<div class="flow">'+panel('Lifetime scoring',stats([['Rounds',complete.length],['Holes',all.holes],['Strokes',all.strokes],['Scoring avg / 18',avg(all.strokes*18,all.holes)],['Lowest 9',best(9)],['Lowest 18',best(18)],['Handicap-style index',complete.length<3?'—':handicapFor(complete)],['Courses played',new Set(complete.map(r=>r.courseId)).size]])+
      '<p class="muted tiny">The handicap-style index uses the best 40% of your last 20 eligible rounds, scaled to 18 holes. It appears after three rounds.</p>')+
      '<div class="two-col">'+tables.map(([t,v])=>panel(t,stats(v))).join('')+'</div>'+
      '<div class="two-col">'+panel('Club performance',htmlTable(['Club','Shots','Avg yards','Greens','Penalties'],Object.entries(all.clubs).map(([k,v])=>[esc(k),v.shots,avg(v.yd,v.shots),v.green,v.penalties])))+
      panel('Putts by distance',htmlTable(['Range','Attempts','Made','Rate'],Object.entries(all.puttBands).map(([k,v])=>[esc(k),v.attempts,v.made,pct(v.made,v.attempts)])))+'</div>'+
      panel('Course personal bests',htmlTable(['Course','Holes','Strokes','To par'],[...bestByCourse.values()].map(t=>[esc(t.name),t.len,t.strokes,relative(t.strokes-t.par)])))+
      (store.offline?'':panel('Course records held','<div id="record-holders"><button class="button mini" id="load-record-holders">Check my course records</button></div>'))+
      panel('Round history','<div class="group"><label>Mode<select id="score-filter"><option value="">All modes</option><option value="exhibition">Exhibition</option><option value="career">Career</option><option value="league">League</option><option value="practice">Practice</option></select></label>'+
        '<label>Layout<select id="round-filter"><option value="">Any length</option><option value="9">9 holes</option><option value="18">18 holes</option><option value="1">Playtest</option></select></label></div><div id="score-history"></div>')+'</div>';
    listen('#load-record-holders','click',e=>working(e.currentTarget,async()=>{
      const venues=new Map(complete.filter(r=>!r.cards.some(c=>c.picked))
        .map(r=>[boardId(r.courseId,r.category,r.cards.length,r.layout),r]));
      const outcomes=await Promise.allSettled([...venues].map(async ([key,round])=>{
        const result=await store.f.getDoc(store.doc('boards/'+key+'/players/'+uid()));
        const best=await store.f.getDoc(store.doc('boards/'+key+'/best/current'));
        const local=result.data()?.personal,top=best.data();
        return top&&local?.strokes===top.strokes?{...top,layout:round.layout,tied:top.owner!==uid()}:null;
      }));
      const history=(await store.inbox().catch(()=>[])).filter(n=>n.kind==='record');
      if(!ctx.is('records'))return;
      const held=outcomes.filter(x=>x.status==='fulfilled'&&x.value).map(x=>x.value);
      $('#record-holders').innerHTML='<h3>Current records</h3>'+
        htmlTable(['Course','Layout','Strokes','Status'],held.map(r=>[esc(r.courseName),r.layout==='back'?'Back nine':r.score.length+' holes',r.strokes,r.tied?'Shared':'Held']))+
        '<h3 class="spaced">Previous records</h3>'+htmlTable(['Course','Holes','Current challenger','Date'],history.map(r=>[esc(r.courseName),r.holes,esc(r.name),formatDate(r.at)]));
    }));
    const filter=()=>{
      const type=$('#score-filter').value,len=$('#round-filter').value;
      const results=rounds.filter(r=>r.complete&&(!type||r.mode===type)&&(!len||r.cards.length===Number(len))).slice(0,150);
      $('#score-history').innerHTML=htmlTable(['Date','Course','Mode','Holes','Strokes','Scorecard'],results.map((r,i)=>[
        formatDate(r.completed),esc(r.courseName),esc(r.mode),r.cards.length,summarize(r.cards).strokes,'<button class="button mini" data-score="'+i+'">View</button>'
      ]));
      $$('[data-score]').forEach(b=>b.onclick=()=>{const r=results[Number(b.dataset.score)];modal('Scorecard',scoreCard(r.courseName,r.cards));});
    };
    $('#score-filter').onchange=filter;$('#round-filter').onchange=filter;filter();
  }
  async function friends(){
    if(store.offline){host.innerHTML=heading('Friends','Sign in to find friends and play shared competitions.');return;}
    const list=await store.friends();
    if(!ctx.is('friends'))return;
    host.innerHTML=heading('Friends','Find another golfer by their Rec Club username.')+
      '<div class="flow"><section class="panel stack"><form id="friend-add" class="inline-form"><label>Golfer username<input required name="username" maxlength="20"></label><button class="button primary">Send request</button></form></section>'+
      panel('Connections',list.length?list.map(f=>{
        const target=f.ids.find(i=>i!==uid()),name=f.names[target];
        return '<div class="list-row"><div><b>'+esc(name)+'</b><p class="muted tiny">'+(f.accepted?'Friend':f.to===uid()?'Incoming request':'Requested')+'</p></div><div class="group">'+
          (!f.accepted&&f.to===uid()?'<button class="button mini primary" data-friend-accept="'+esc(f.key)+'">Accept</button>':'')+
          '<button class="button mini danger" data-friend-remove="'+esc(f.key)+'">'+(f.accepted?'Remove':f.to===uid()?'Decline':'Cancel')+'</button></div></div>';
      }).join(''):'<p class="muted small">No friends yet.</p>')+'</div>';
    $('#friend-add').onsubmit=e=>{e.preventDefault();const form=e.currentTarget;working(form.querySelector('button'),async()=>{
      await store.friendRequest(String(new FormData(form).get('username')).trim());toast('Friend request sent');friends();
    });};
    $$('[data-friend-accept]').forEach(b=>b.onclick=()=>working(b,async()=>{await store.changeFriend(b.dataset.friendAccept,true);friends();}));
    $$('[data-friend-remove]').forEach(b=>b.onclick=()=>working(b,async()=>{await store.changeFriend(b.dataset.friendRemove,false);friends();}));
  }
  async function notifications(){
    host.innerHTML=heading('Notifications','Course milestones and competition updates appear here.')+'<div class="panel stack" id="notes"><p class="muted small">Checking updates…</p></div>';
    const local=await store.rounds(false), localItems=[];
    for(const r of local.filter(x=>x.complete&&x.mode!=='practice')){
      const s=summarize(r.cards);
      if(s.aces)localItems.push({id:r.id+'ace',at:r.completed,text:'You recorded '+(s.aces===1?'a hole in one':s.aces+' holes in one')+' at '+r.courseName+'.'});
      const older=local.filter(x=>x.complete&&x.completed<r.completed&&x.courseId===r.courseId&&x.category===r.category&&x.layout===r.layout&&x.cards.length===r.cards.length&&!x.cards.some(c=>c.picked));
      if(older.length&&!r.cards.some(c=>c.picked)&&older.every(x=>summarize(x.cards).strokes>s.strokes))
        localItems.push({id:r.id+'pb',at:r.completed,text:'New personal best at '+r.courseName+' · '+s.strokes+' strokes.'});
    }
    const [connections,comps]=store.offline?[[],[]]:await Promise.all([store.friends().catch(()=>[]),store.competitions().catch(()=>[])]);
    connections.filter(f=>f.to===uid()&&!f.accepted).forEach(f=>localItems.push({id:f.key,at:f.updated,text:'Friend request from '+f.names[f.from]+'.',route:'friends'}));
    const shared=comps.filter(c=>c.type!=='solo'&&c.status!=='lobby'&&!c.members[uid()]?.removed);
    shared.forEach(c=>localItems.push({id:c.id+'-'+c.season+'-'+c.eventIndex+'-'+c.round+'-'+c.status,at:c.updated,text:c.name+' · '+(c.status==='playing'?'Round '+(c.round+1)+' is open.':c.status==='eventEnd'?'Event results are in.':c.status==='seasonEnd'?'Season results are in.':'An event is ready.'),route:'competition/'+c.id}));
    if(!store.offline){
      const signals=await store.inbox().catch(()=>[]);
      for(const note of signals){
        const text=note.kind==='record'?note.name+' broke your '+note.holes+'-hole record at '+note.courseName+'.':
          note.kind==='ace'?note.name+' made a hole in one at '+note.courseName+'.':
          note.event+' finished at '+note.courseName+'.';
        localItems.push({id:note.id,at:note.at,text,route:courseRoute(note.courseId)});
      }
    }
    if(!ctx.is('notifications'))return;
    const unique=[...new Map(localItems.map(x=>[x.id,x])).values()].sort((a,b)=>b.at-a.at).slice(0,60);
    const since=store.user.seen?.all||0;
    ctx.setUnread(unique.some(x=>x.at>since));
    $('#notes').innerHTML=unique.length?'<div class="spread"><h3>Recent activity</h3>'+btn('Mark all read','mark-notes',{style:'mini'})+'</div>'+
      unique.map(n=>'<div class="list-row"><div><b>'+esc(n.text)+'</b><p class="muted tiny">'+formatDate(n.at)+(n.at>since?' · New':'')+'</p></div>'+
      (n.route?link('Open',n.route,'right','mini'):'')+'</div>').join(''):'<p class="muted small">You’re all caught up.</p>';
    listen('#mark-notes','click',e=>working(e.currentTarget,async()=>{await store.changeProfile({seen:{all:Date.now()}});ctx.setUnread(false);notifications();}));
  }
  function settings(){
    host.innerHTML=heading('Settings','Manage your Rec Club account and game preferences.')+
      '<div class="flow">'+panel('Account','<div class="list-row"><div><b>'+esc(store.user.name)+'</b><p class="muted tiny">'+
      esc(store.identity.email|| (store.offline?'Local practice profile':'Signed-in golfer'))+'</p></div>'+
      btn(store.offline?'Return to sign-in':'Sign out','signout',{style:'mini'})+'</div>')+
      panel('Game','<div class="list-row"><div><b>Sound effects</b><div class="muted tiny">Club strikes, hazards and the cup</div></div><label class="row"><input id="sound-toggle" type="checkbox" '+(store.user.sound?'checked':'')+'> On</label></div>'+
      '<div class="list-row"><b>Version</b><span class="pill">'+VERSION+'</span></div>'+
      '<div class="list-row"><b>Saved data</b><span id="settings-sync" class="muted small">'+esc(ctx.status())+'</span></div>'+
      '<div class="group">'+(!store.offline?btn('Sync now','sync-now',{style:'mini'}):'')+link('Sports hub','hub','grid','mini')+'</div>')+'</div>';
    $('#signout').onclick=e=>working(e.currentTarget,async()=>{await store.logout();go('auth');});
    $('#sound-toggle').onchange=e=>store.changeProfile({sound:e.currentTarget.checked}).catch(err=>toast(humanError(err)));
    listen('#sync-now','click',e=>working(e.currentTarget,async()=>{await store.sync();await store.retryCompetition();toast('Sync checked');}));
  }
  return {hub,home,play,explore,coursePage,workshop,golfer,records,friends,notifications,settings};
}
