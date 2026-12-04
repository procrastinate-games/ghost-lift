
'use strict';
const catalog={
en:{title:'Ghost Lift',hotel:'★ The Midnight Hotel ★',time:'Time',score:'Score',desk:'Lift operator’s desk',instructions:'Each guest shows a destination. Deliver them for one point. Ember and Frost clash: both flee at the next stop. Pick them up one at a time.',down:'↓ Down',up:'↑ Up',dawn:'Daybreak!',restart:'New shift',floors:['Basement','Lobby','Gallery','Lounge','Attic'],mist:'Wisp',fire:'Ember',ice:'Frost',empty:'Empty',hotelLabel:'Hotel floors',ready:'Wisp is heading to the Gallery. Press ↑ to start your shift.',fled:'A frightful fuss! Ember and Frost fled onto this floor.',delivered:'Delivered: +{count}!',goal:'A guest reached their destination: +1.',boarded:'{type} is aboard.',conflict:'Sparks and shivers! Both will flee at the next stop.',open:'Doors open. Choose the next floor.',result:'Guests delivered this shift: {count}.'},
ru:{title:'Лифт для призраков',hotel:'★ Отель «Полночь» ★',time:'Время',score:'Очки',desk:'Пульт лифтёра',instructions:'У каждого гостя указан этаж назначения. Довезите его за одно очко. Огонёк и Иней не ладят: на следующей остановке оба сбегут. Заберите их по одному.',down:'↓ Вниз',up:'↑ Вверх',dawn:'Рассвет!',restart:'Новая смена',floors:['Подвал','Вестибюль','Галерея','Салон','Чердак'],mist:'Дымка',fire:'Огонёк',ice:'Иней',empty:'Свободно',hotelLabel:'Этажи отеля',ready:'Дымка едет в Галерею. Нажмите ↑, чтобы начать смену.',fled:'Переполох! Огонёк и Иней сбежали на этаж.',delivered:'Доставлено: +{count}!',goal:'Гость добрался до цели: +1.',boarded:'{type} теперь в кабине.',conflict:'Искры и иней! На следующем этаже оба сбегут.',open:'Двери открыты. Выберите следующий этаж.',result:'Гостей доставлено за смену: {count}.'}
};
let locale='en',notices=[];
try{const saved=localStorage.getItem('pg:ghost-lift:locale');if(Object.hasOwn(catalog,saved))locale=saved}catch{}
function t(key,params={}){return catalog[locale][key].replace(/\{(\w+)\}/g,(_,key)=>key==='type'?catalog[locale][params[key]]:params[key])}
const names=()=>catalog[locale].floors;
function localize(){document.documentElement.lang=locale;document.title=t('title');document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));$('hotel').setAttribute('aria-label',t('hotelLabel'));$('current-language').textContent=locale==='en'?'English':'Русский';document.querySelectorAll('[data-locale]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.locale===locale));$('notice').textContent=notices.map(([key,params])=>t(key,params)).join(' ');$('result').textContent=t('result',{count:s.score});$('version').hidden=s.mode!=='ready';$('version').textContent='v'+BUILD.version}
const BUILD=__BUILD_METADATA__;


const types={mist:['mist','#b6e6d0',''],fire:['fire','#ffae7f','<path d="m11 9 3-8 3 8" fill="#ffcf72"/>'],ice:['ice','#a8ddff','<path d="m10 8-2-6 5 3 3-5 2 5 5-2-2 6" fill="#ceefff"/>']};
const $=id=>document.getElementById(id);
function ghost(type){const [,color,crest]=types[type];const name=t(type);return '<svg class="ghost" viewBox="0 0 32 34" role="img" aria-label="'+name+'"><path d="M3 30Q5 25 5 17C5 2 27 2 27 17Q27 25 30 30Q27 34 23 29Q19 35 15 29Q11 34 8 29Q5 33 3 30Z" fill="'+color+'" stroke="#292431" stroke-width="1.4"/>'+crest+'<ellipse cx="12" cy="17" rx="2" ry="3" fill="#282332"/><ellipse cx="21" cy="17" rx="2" ry="3" fill="#282332"/><path d="M15 22q2 2 4-1" stroke="#514253" fill="none"/></svg>'}
const hotel=$('hotel');
function createHotel(){hotel.innerHTML='';for(let f=4;f>=0;f--){hotel.insertAdjacentHTML('beforeend','<div class="row"><div class="room"><strong><span>'+String(f).padStart(2,'0')+'</span> '+names()[f]+'</strong><div class="floorQ" id="q'+f+'"></div></div><div class="shaft"></div></div>')}hotel.insertAdjacentHTML('beforeend','<div id="cab"></div>')}
let s,travel;
const passenger=(type,dest)=>({type,dest});
function reset(){
 clearTimeout(travel);s={mode:'ready',floor:1,riders:[passenger('mist',2)],queues:[[passenger('mist',4)],[],[passenger('fire',0)],[passenger('ice',1)],[]],score:0,seconds:90,deadline:0,trips:0,busy:false};
 notices=[['ready']];render();
}
function clock(){if(s.mode!=='playing')return;s.seconds=Math.max(0,Math.ceil((s.deadline-Date.now())/1000));if(!s.seconds){clearTimeout(travel);s.mode='ended';s.busy=false;$('end').showModal();render()}else timer()}
function timer(){$('time').textContent=Math.floor(s.seconds/60)+':'+String(s.seconds%60).padStart(2,'0')}
function position(f){$('cab').style.top=((4-f)*20+.3)+'%'}
function render(){
 position(s.floor);localize();$('floor').textContent=names()[s.floor];$('score').textContent=s.score;timer();
 $('cab').innerHTML=s.riders.map(g=>ghost(g.type)).join('');
 $('seats').innerHTML=[0,1].map(i=>{const g=s.riders[i];return '<div class="seat">'+(g?ghost(g.type)+'<strong>'+t(g.type)+'</strong>→ '+names()[g.dest]:t('empty'))+'</div>'}).join('');
 s.queues.forEach((queue,i)=>{$('q'+i).innerHTML=queue.map(g=>'<span class="tag" title="'+t(g.type)+'">'+ghost(g.type)+'→ '+names()[g.dest]+'</span>').join('')});
 for(const [id,bound] of [['up',4],['down',0]])$(id).disabled=s.busy||s.mode==='ended'||s.floor===bound;
}
function move(dir){
 if(s.busy||s.mode==='ended'||s.floor+dir<0||s.floor+dir>4)return;
 if(s.mode==='ready'){s.mode='playing';s.deadline=Date.now()+90000}
 clock();if(s.mode==='ended')return;
 s.busy=true;render();position(s.floor+dir);
 travel=setTimeout(()=>{clock();if(s.mode==='ended')return;s.floor+=dir;s.trips++;arrival();s.busy=false;render()},320)
}
function arrival(){
 const queue=s.queues[s.floor],messages=[];
 const conflict=s.riders.some(g=>g.type==='fire')&&s.riders.some(g=>g.type==='ice');
 if(conflict){
   s.riders.forEach((g,i)=>{g.ready=s.trips+1+i*2;queue.push(g)});s.riders=[];messages.push(['fled'])
 }else{
   const delivered=s.riders.filter(g=>g.dest===s.floor);s.score+=delivered.length;
   s.riders=s.riders.filter(g=>g.dest!==s.floor);
   if(delivered.length)messages.push(['delivered',{count:delivered.length}])
 }
 for(let i=0;i<queue.length&&s.riders.length<2;){const g=queue[i];if((g.ready||0)>s.trips){i++;continue}
   queue.splice(i,1);if(g.dest===s.floor){s.score++;messages.push(['goal'])}else{s.riders.push(g);messages.push(['boarded',{type:g.type}])}
 }
 if(s.riders.some(g=>g.type==='ice')&&s.riders.some(g=>g.type==='fire'))messages.push(['conflict']);
 if(s.trips%3===0){const f=(s.trips*3+2)%5;if(s.queues[f].length<2&&f!==s.floor)s.queues[f].push(passenger(['mist','ice','fire'][Math.floor(s.trips/3)%3],(f+1+(s.trips%4))%5))}
 notices=messages.length?messages:[['open']];
}
$('up').onclick=()=>move(1);$('down').onclick=()=>move(-1);$('restart').onclick=()=>{$('end').close();reset()};
$('end').addEventListener('cancel',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();if(!e.repeat)move(e.key==='ArrowUp'?1:-1)}});
window.render_game_to_text=()=>JSON.stringify(s);
createHotel();setInterval(clock,100);reset();

$('language').onclick=()=>{const menu=$('languages');menu.hidden=!menu.hidden;$('language').setAttribute('aria-expanded',!menu.hidden)};
document.querySelectorAll('[data-locale]').forEach(button=>button.onclick=()=>{locale=button.dataset.locale;try{localStorage.setItem('pg:ghost-lift:locale',locale)}catch{}createHotel();render();$('languages').hidden=true;$('language').setAttribute('aria-expanded','false');$('language').focus()});
addEventListener('keydown',event=>{if(event.key==='Escape'){$('languages').hidden=true;$('language').setAttribute('aria-expanded','false')}});
