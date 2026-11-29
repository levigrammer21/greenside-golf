import {
  fairRound,fairSeason,fairEvents,fairCandidates,fairScore,fairTarget,fairDescription,awardColors,
  fairSubjectName,fairChoiceDetail,entryMeasure,fairEndgame,claimableFair,fairStandings,ranksFor,roundEnds,
  MILL_TRACKS,millDone,millAvailable
} from './garden-endgame.mjs?v=4.3.1';
import {CROPS} from './garden-catalog.mjs?v=4.3.1';
import {LIVESTOCK,FISH,homestead,animalTitle,animalGenetics,sexLabel,canFoundLine,familyTree} from './garden-homestead.mjs?v=4.3.1';

export function endgameUI({btn,empty,esc,hint,row,saleLabel,section,tags,timer,token}){
  const links=(...buttons)=>'<div class="bb-small-actions">'+buttons.join('')+'</div>';
  const hero=(title,sub,style='fair')=>'<div class="bb-season-hero '+style+'"><h2>'+esc(title)+'</h2><p>'+esc(sub)+'</p></div>';
  const fairImg=event=>{
    const spec=({crop:CROPS,animal:LIVESTOCK,fish:FISH})[event.kind][event.species];
    return token(spec.icon,spec.color);
  };
  function fair(g,now,{board,viewSeason,uid,shared}){
    const round=fairRound(now), season=fairSeason(round), local=fairEndgame(g);
    const currentRound=viewSeason===season&&board?.season===viewSeason?board.weeks?.[round%4]:null;
    const activeNote='Week '+(round%4+1)+' of 4 · Season '+(season+1);
    const seasons=[...new Set([season,...Object.keys(local.fair).map(key=>fairSeason(Number(key)))])].sort((a,b)=>b-a);
    const weeks=board?.season===viewSeason?board.weeks:null;
    const standings=weeks?fairStandings(weeks):[];
    return hero('County Fair',activeNote)+links(btn('Trophy Shelf','tab','trophies'),btn('Creek Mill','tab','mill'))+
      section('This Week',fairEvents(round).map(event=>{
        const entry=local.fair[round]?.[event.kind], target=fairTarget(event);
        const listing=shared&&currentRound?ranksFor(currentRound,event.kind).slice(0,4):[];
        const pick=fairCandidates(g,event,now).some(a=>!entry||fairScore(event,a)>entry.score);
        return '<section class="bb-season-event">'+row({art:fairImg(event),title:esc(event.name),
          sub:esc(fairDescription(event)),actions:btn(entry?'Improve':'Enter','seasonPick',event.kind,'primary',pick?'':'disabled')})+
          '<div class="bb-season-target"><span>Ribbon target · '+esc(entryMeasure(event,target))+'</span>'+
          (entry?tags('Your entry · '+entryMeasure(event,entry.score),entry.score>=target?'heritable':''):'')+'</div>'+
          (listing.length?'<ol class="bb-season-ranks">'+listing.map(r=>'<li><b>'+r.place+'. '+esc(r.name)+'</b><span>'+
            esc(entryMeasure(event,r.entry.score))+' · '+r.points+' pts</span></li>').join('')+'</ol>':'')+'</section>';
      }).join(''),timer(roundEnds(round),'New week'))+
      section(shared?'Season Standings':'Practice Season',
        hint(shared?'Earn points in each event. Your best three weekly totals count.':'Enter events to earn personal ribbons and a finisher award. Sign in for club standings.')+
        (seasons.length>1?'<label for="bb-fair-history">Season</label><select id="bb-fair-history">'+
          seasons.map(s=>'<option value="'+s+'" '+(s===viewSeason?'selected':'')+'>Season '+(s+1)+'</option>').join('')+'</select>':'')+
        (board?.error?empty(board.error):!weeks?hint('Loading results…'):standings.length?
          '<ol class="bb-season-ranks">'+standings.map(r=>'<li><b>'+(shared?r.rank+'. ':'')+esc(r.name)+(r.owner===uid?' · You':'')+
            '</b><span>'+r.total+' pts</span></li>').join('')+'</ol>':empty('Enter an event to post the first score.'))+
        claimableFair(g,now).map(s=>btn('Claim Season '+(s+1)+' Award','seasonClaim',s,'primary')).join(''),
        btn('Refresh','seasonRefresh','','quiet'));
  }
  function entryPicker(g,kind,now){
    const round=fairRound(now), event=fairEvents(round).find(e=>e.kind===kind);
    const existing=fairEndgame(g).fair[round]?.[kind];
    return event?{
      title:event.name,
      body:hint(fairDescription(event)+'. Entering records your score. The entry stays in your inventory.')+
        (fairCandidates(g,event,now).map(a=>row({art:fairImg(event),title:esc(fairSubjectName(event,a)),
          sub:esc(fairChoiceDetail(event,a)),actions:btn('Enter','seasonEnter',a.id,'primary',
            'data-kind="'+kind+'" data-round="'+round+'" '+(existing?.score>=fairScore(event,a)?'disabled':''))})).join('')||
          empty('There are no eligible entries in your farm yet.'))
    }:null;
  }
  function trophies(g){
    const e=fairEndgame(g), list=Object.entries(e.awards).reverse();
    return hero('Trophy Shelf',e.shelf.length+' of 3 display spots used','trophies')+links(btn('County Fair','tab','fairSeason'))+
      section('Your Awards',list.map(([id,a])=>row({art:token(a.tone==='ribbon'?'🎗':'🏆',awardColors[a.tone]),
        title:esc(a.title),sub:e.shelf.includes(id)?'On display at your farm':'Ready to display',
        actions:btn(e.shelf.includes(id)?'Take down':'Display','fairDisplay',id,'',!e.shelf.includes(id)&&e.shelf.length>=3?'disabled':'')})).join('')||
        empty('Meet a fair target to earn your first ribbon.'));
  }
  function mill(g,totals,shared,error){
    const restored=millDone(totals);
    const mine=fairEndgame(g).mill;
    return hero('Creek Mill',restored?'Restored by The Rec Club': 'A town restoration project','mill')+
      (restored?hint('The wheel is turning again. Visit the restored mill down by the creek.'):
        hint('Pitch in coins and goods to reopen the old mill. Everyone in the club shares the finished landmark.'))+
      links(btn('Visit the mill','farmNav','mill'),btn('County Fair','tab','fairSeason'),...(shared?[btn('Refresh','millRefresh','','quiet')]:[]))+
      (!shared?empty('Sign in with a synced Rec Club garden to contribute.'):error?empty(error):!totals?hint('Loading the town project…'):
        section('Restoration progress',Object.entries(MILL_TRACKS).map(([id,track])=>{
          const progress=totals[id], left=track.target-progress;
          const owned=millAvailable(g,id);
          const amount=Math.min(owned,left,track.batch);
          return '<div class="bb-mill-track">'+row({art:token(track.icon),title:esc(track.title),sub:
            saleLabel(progress)+' / '+saleLabel(track.target)+(mine[id]?' · You gave '+saleLabel(mine[id]):''),
            actions:!left?tags('Complete','heritable'):btn(id==='crops'?'Choose crop':'Donate '+saleLabel(amount||Math.min(left,track.batch)),
              'millAsk',id,'primary','data-amount="'+amount+'" '+(!amount?'disabled':''))})+
            '<progress aria-label="'+esc(track.title)+'" value="'+progress+'" max="'+track.target+'"></progress></div>';
        }).join('')));
  }
  function treeCard(a,role){
    const spec=LIVESTOCK[a.species];
    return row({art:token(spec.icon,spec.color),title:esc(a.name||sexLabel(a))+(a.shiny?' '+tags('✦ Shiny','shiny'):''),
      sub:role+' · Gen '+a.generation+' · '+a.genes.quality+' quality · '+animalGenetics(a)+' overall'});
  }
  function tree(line){
    const champion=line.champion;
    return section(line.name,treeCard(line.founder,'Founder')+
      (champion.id!==line.founder.id?treeCard(champion,'Top descendant'):'')+
      champion.parents.map(parent=>'<div class="bb-line-branch">'+treeCard(parent,'Parent')+
        parent.parents?.map(grandparent=>'<div class="bb-line-branch">'+treeCard(grandparent,'Grandparent')+'</div>').join('')+'</div>').join('')+
      (!champion.parents.length?hint('Earlier ancestors aren’t in the farm records. New offspring will have a recorded family tree.'):''),
      tags(line.descendants+' descendants'));
  }
  function lines(g,now){
    const h=homestead(g);
    return hero('Breeding Book','Name a line for a generation 3+ animal with 90+ quality.','lines')+
      links(btn('Barnyard','farmNav','barnyard'),btn('Manage herd','herdOpen'))+
      section('Named Lines',(h.lines??[]).map(line=>tree(line)+
        btn(h.featuredLine===line.id?'Take down':'Feature on farm','displayLine',line.id,'quiet')).join('')||
          empty('Your first breeding line will appear here.'))+
      section('Ready to Name',h.animals.filter(canFoundLine).map(a=>row({
        art:token(LIVESTOCK[a.species].icon,LIVESTOCK[a.species].color),title:esc(animalTitle(a,now)),
        sub:'Gen '+a.generation+' · '+a.genes.quality+' quality',actions:btn('Name line','lineName',a.id,'primary')
      })).join('')||hint('Breed the animals with the best quality until one of their descendants qualifies.'));
  }
  function lineName(h,a){
    return treeCard(familyTree(h,a),'Founder')+
      '<form class="bb-form" data-form="lineName" data-item="'+esc(a.id)+'">'+
      '<label>Line name <input name="line" maxlength="24" required autocomplete="off"></label>'+
      '<button class="bb-button primary" type="submit">Found breeding line</button></form>';
  }
  return {fair,entryPicker,trophies,mill,lines,tree,lineName};
}
