const masks=[
  'M54 29 72 18 98 30 84 34 97 42 76 46 67 63 60 50 44 52 53 40 43 38Z',
  'M43 26 59 36 70 23 81 36 97 26 90 51 82 58 71 69 58 58 49 50Z',
  'M69 18 92 33 88 56 70 70 52 56 48 33Z M69 30 58 38 61 49 70 56 79 49 82 38Z',
  'M42 44 63 24 76 25 97 47 83 47 71 36 57 49 48 50 M66 53 86 38 91 48 71 64 53 58Z',
  'M49 54 54 34 66 38 73 25 90 29 94 44 83 50 83 64 71 57 61 65Z',
  'M44 62 57 35 67 49 78 23 97 63 84 63 77 45 70 61 61 53 55 63Z',
  'M46 33 69 46 96 30 87 49 75 53 70 67 62 53 52 51Z',
  'M54 23 90 23 75 36 94 40 58 68 68 49 46 44Z',
  'M47 57 58 31 72 21 81 34 94 36 87 54 70 64Z M67 55 80 45 70 43 60 50Z',
  'M45 37 62 28 69 17 77 27 96 37 91 57 70 70 49 57Z M58 42 61 56 70 61 80 55 83 41Z',
  'M44 51 58 27 74 35 86 25 96 53 84 66 74 55 63 66Z',
  'M47 29 65 36 72 25 83 36 95 29 90 46 83 52 85 62 72 69 59 62 61 52 52 46Z'
];
const shapes=['M70 5 123 24 117 76Q108 103 70 118 32 103 23 76L17 24Z','M70 7 118 21 124 57 106 99 70 116 34 99 16 57 22 21Z'];
export const logoNames=['Outrider','Direwolf','Vault','Ridge','Grizzly','Highlands','Raptor','Bolt','Ironclad','Citadel','Grit','Longhorn','Outrider crest','Direwolf crest','Vault crest','Ridge crest','Grizzly crest','Highlands crest','Raptor crest','Bolt crest','Ironclad crest','Citadel crest','Grit crest','Longhorn crest'];
export function emblem(index=0,colors=['#285761','#e0f877']){
  const primary=/^#[a-f0-9]{6}$/i.test(colors[0])?colors[0]:'#285761';
  const secondary=/^#[a-f0-9]{6}$/i.test(colors[1])?colors[1]:'#e0f877';
  const outer=shapes[Math.floor(index/12)%2]||shapes[0],mask=masks[index%12]||masks[0];
  return `<svg class="rtl-emblem" aria-hidden="true" viewBox="0 0 140 124"><path d="${outer}" fill="${primary}" stroke="${secondary}" stroke-width="3"/><path d="M70 13 110 30 106 72Q96 95 70 105 44 95 34 72L30 30Z" fill="none" stroke="${secondary}" opacity=".22"/><path d="${mask}" transform="translate(-22 -3) scale(1.32)" fill="${secondary}" fill-rule="evenodd"/><path d="M58 91h24m-17 6h10" stroke="${secondary}" stroke-width="2" opacity=".55"/></svg>`;
}
const skin=['#dca784','#b98460','#976446','#69412d','#4a2f27','#e1bfa4','#774631','#b06245'];
const helmet=['M38 77Q31 54 41 37 52 18 77 19 99 20 108 37L114 55 108 75 98 82 98 56 83 51 71 70 61 73 58 91 45 91Z','M36 77Q32 49 47 30 70 10 94 25 113 35 112 63L102 76 98 56 85 53 72 62 65 77 58 94 48 93Z','M39 79Q26 54 47 31 65 14 88 21 108 27 114 49L109 77 98 84 95 54 80 57 68 69 60 91 49 92Z','M38 76Q28 47 49 29 73 13 99 29 117 42 112 62L103 77 97 56 86 54 74 65 63 76 59 93 47 91Z','M37 76Q28 49 49 29 75 12 99 29 117 44 109 68L101 78 97 57 83 53 72 69 61 75 57 93 47 90Z'];
export function portrait(player,colors=['#27435e','#cfe866']){
  const p=player.portrait,body=7*p.body,uid='rtlPortrait'+player.id;
  return `<svg class="rtl-portrait" aria-hidden="true" viewBox="0 0 150 146" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="${uid}" x2=".85" y2="1"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="#080d17"/></linearGradient></defs>
  <path d="M${28-body} 114 44 100 60 97h32l18 5 ${14+body} 13 13 31H15Z" fill="${colors[0]}"/>
  <path d="M39 105 58 99l16 22 18-22 16 6 11 41H25Z" fill="url(#${uid})"/>
  <path d="M34 111 45 109l-6 37H27m83-35-12-2 6 37h12" fill="${colors[1]}" opacity=".85"/>
  <path d="M62 75h35l-7 28-15 13-14-15Z" fill="${skin[p.skin]}"/>
  <path d="M63 42 92 37l14 13-2 33-9 12-16 4-20-14Z" fill="${skin[p.skin]}"/>
  <path d="M81 51 105 53 101 66 80 70 70 62Z" fill="${p.visor?'#1b2637':'#49392f'}" opacity=".88"/>
  <path d="${helmet[p.helmet]}" fill="${colors[0]}" stroke="#bdc8d6" stroke-width="1.8"/>
  <path d="M42 48Q54 23 80 23 102 25 111 43" fill="none" stroke="${colors[1]}" stroke-width="${2+p.stripe%4}" opacity=".8"/>
  <path d="m69 68 39-10 6 8-5 18-24 15-22-8m4-10 41-10m-26-6 5 30${p.mask%2?'m11-33 3 26':''}" fill="none" stroke="#a4b4c6" stroke-width="3.3" stroke-linejoin="round"/>
  <path d="M52 58q-7 12-4 21m13 42 14 7 14-8" fill="none" stroke="#e5eef8" stroke-width="1.4" opacity=".67"/>
  <path d="M31 136h22m47 0h23" stroke="${colors[1]}" opacity=".54" stroke-width="2"/></svg>`;
}
