"use strict";
/* ---------- fun profile icons (default = your first letter) ---------- */
var MW_ICONS={"rocket": "🚀", "cat": "🐱", "dog": "🐶", "fox": "🦊", "panda": "🐼", "koala": "🐨", "tiger": "🐯", "lion": "🦁", "bear": "🐻", "bunny": "🐰", "frog": "🐸", "monkey": "🐵", "penguin": "🐧", "owl": "🦉", "chick": "🐥", "unicorn": "🦄", "dragon": "🐲", "octopus": "🐙", "shark": "🦈", "whale": "🐳", "dolphin": "🐬", "turtle": "🐢", "bee": "🐝", "ladybug": "🐞", "butterfly": "🦋", "snail": "🐌", "crab": "🦀", "sloth": "🦥", "otter": "🦦", "hedgehog": "🦔", "alien": "👽", "robot": "🤖", "ghost": "👻", "ninja": "🥷", "astronaut": "🧑‍🚀", "wizard": "🧙", "pirate": "🏴‍☠️", "clown": "🤡", "cool": "😎", "nerd": "🤓", "fire": "🔥", "bolt": "⚡", "star": "⭐", "sparkles": "✨", "rainbow": "🌈", "planet": "🪐", "comet": "☄️", "sun": "🌞", "moon": "🌙", "earth": "🌍", "wave": "🌊", "snowflake": "❄️", "volcano": "🌋", "mountain": "🏔️", "cactus": "🌵", "palm": "🌴", "sunflower": "🌻", "tulip": "🌷", "mushroom": "🍄", "clover": "🍀", "pizza": "🍕", "taco": "🌮", "burger": "🍔", "fries": "🍟", "sushi": "🍣", "donut": "🍩", "cookie": "🍪", "cake": "🍰", "icecream": "🍦", "avocado": "🥑", "pineapple": "🍍", "cherry": "🍒", "peach": "🍑", "lemon": "🍋", "coffee": "☕", "boba": "🧋", "popcorn": "🍿", "game": "🎮", "dice": "🎲", "music": "🎧", "guitar": "🎸", "drum": "🥁", "art": "🎨", "camera": "📷", "basketball": "🏀", "soccer": "⚽", "football": "🏈", "trophy": "🏆", "medal": "🥇", "target": "🎯", "crown": "👑", "diamond": "💎", "gem": "🔮", "key": "🗝️", "lightbulb": "💡", "compass": "🧭", "anchor": "⚓", "car": "🏎️", "plane": "✈️", "ufo": "🛸"};
window.MW_ICONS=MW_ICONS;
if(window.AQ)AQ.myIcon=function(){return me&&me.icon||''};
function iconOf(k){k=toStr(k);return Object.prototype.hasOwnProperty.call(MW_ICONS,k)?MW_ICONS[k]:''}
window.mwIconOf=iconOf;
var pickedIcon=null; // chosen in settings, saved on "Save changes"
function paintAv(){var av=$('#s-av');if(!av||!me)return;var k=pickedIcon!==null?pickedIcon:(me.icon||'');var e=iconOf(k);av.textContent=e||(me.name||'M').charAt(0).toUpperCase();av.classList.toggle('emo',!!e);
  document.querySelectorAll('#s-icons .ico-o').forEach(function(b){var on=(b.dataset.k||'')===k;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')})}
function buildPicker(){var box=$('#s-icons');if(!box||box.dataset.built)return;box.dataset.built='1';
  var d=document.createElement('button');d.type='button';d.className='ico-o def';d.dataset.k='';d.title='Default: your first letter';d.setAttribute('aria-label','Default icon');d.innerHTML='<span class="ico-l"></span>';box.appendChild(d);
  Object.keys(MW_ICONS).forEach(function(k){var b=document.createElement('button');b.type='button';b.className='ico-o';b.dataset.k=k;b.title=k;b.setAttribute('aria-label',k+' icon');b.textContent=MW_ICONS[k];box.appendChild(b)});
  box.addEventListener('click',function(e){var b=e.target.closest('.ico-o');if(!b)return;pickedIcon=b.dataset.k||'';paintAv()})}
(function(){
  var g0=go;go=function(v,a){g0(v,a);if(v==='set'&&me){buildPicker();pickedIcon=null;var l=document.querySelector('#s-icons .ico-l');if(l)l.textContent=(me.name||'M').charAt(0).toUpperCase();paintAv()}};
  var s=$('#s-save');if(s){var old=s.onclick;s.onclick=async function(){
    var k=pickedIcon;
    if(k!==null&&me&&k!==(me.icon||'')){if(sb){var r=await sb.auth.updateUser({data:{icon:k}});if(r.error){toast(r.error.message);return}}me.icon=k;if(window.AQ&&AQ.hooks&&AQ.hooks.iconChanged)AQ.hooks.iconChanged(k)}
    pickedIcon=null;if(old)await old.call(this);paintAv()}}
})();
