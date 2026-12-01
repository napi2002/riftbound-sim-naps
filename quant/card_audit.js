// Per deck: play games, and for every card record seen-in-hand, played, and log lines that mention it beyond the play line.
const RT=require(require('path').join(__dirname,'../src/engine.js'));RT.loadCards(require(require('path').join(__dirname,'../src/cards.json')));
function mb(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const N=+process.argv[2]||16, only=process.argv[3];
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
(async()=>{const out={},errors=[];
for(const d of RT.DECKS){if(only&&d.id!==only)continue;const sp=RT.specOf(d);const names=[...new Set([sp.champion,...sp.list.map(x=>x[1])].map(n=>RT.findCard(n).name))];
 const st={};names.forEach(n=>st[n]={seen:0,played:0,fx:0,ex:{}});const L=RT.findCard(sp.legend).name;let legend=0;const bf={};
 for(let k=0;k<N;k++){const o=RT.DECKS[(RT.DECKS.indexOf(d)+1+k*3)%RT.DECKS.length];if(o.id===d.id)continue;
  let G;try{G=await RT.newGame(d,o,{maxTurns:200,rnd:mb(4000+k*17)});const seen=new Set();
   while(G.winner==null){if(G.active===0){G.players[0].hand.forEach(c=>seen.add(c.iid+'|'+c.c.name));if(G.players[0].champion)seen.add('ch|'+G.players[0].champion.c.name);}await RT.aiTurn(G,G.active);await RT.endTurn(G);}
   seen.forEach(s=>{const n=s.split('|')[1];if(st[n])st[n].seen++;});
   G.bfs.forEach(b=>{bf[b.c.name]=bf[b.c.name]||{games:0,fx:0};bf[b.c.name].games++;});
   for(const l of G.log){const t=l.t;if(l.p===0&&t.includes(L))legend++;
    for(const b in bf)if(t.includes(b)&&!/goes? first|^You move|^AI moves|Combat at|showdown at|conquer|held |holds? |control of|hide|hidden|deployed|plays? .* to /i.test(t))bf[b].fx++;
    if(l.p!==0)continue;
    for(const n of names){if(!t.includes(n))continue;const s=st[n];
     if(new RegExp('^You (play|cast) '+esc(n)+'( to .*)?( \\(ready\\))?\\.$').test(t)||new RegExp('plays? '+esc(n)+' to .* for free').test(t)){s.played++;continue;}
     if(new RegExp('with '+esc(n)+'\\.$').test(t)&&/^You counter/.test(t)){s.played++;s.fx++;continue;}
     if(/^You (move|hide|reveal|discard|mulligan)|^⚔|dies\.$|detach|is equipped to|attaches to|returns? .* to .*hand|hand is|^Scuttle|banishes/.test(t)&&!new RegExp('^'+esc(n)+'[ :(]').test(t))continue;
     s.fx++;const key=t.replace(/\d+/g,'#').slice(0,70);s.ex[key]=(s.ex[key]||0)+1;}}
  }catch(e){errors.push(d.id+' vs '+o.id+' k'+k+': '+(e&&e.stack||e).toString().split('\n').slice(0,3).join(' | '));}}
 out[d.id]={cards:st,legend:{name:L,lines:legend},bf};}
require('fs').writeFileSync((process.argv[4]||require('path').join(__dirname,'data','card_audit.json')),JSON.stringify({out,errors}));
console.log('errors',errors.length,errors.slice(0,5).join('\n'))})();
