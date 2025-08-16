(() => {
  const $=(id)=>document.getElementById(id);
  const hide=(id)=>document.getElementById(id).classList.add('hidden');
  const show=(id)=>document.getElementById(id).classList.remove('hidden');

  // Page navigation
  $('btnColor').addEventListener('click', ()=>startGame('color'));
  $('btnMascot').addEventListener('click', ()=>startGame('mascot'));
  $('btnShop').addEventListener('click', ()=>{ hide('home'); show('shop'); });
  $('btnSettings').addEventListener('click', ()=>{ hide('home'); show('settings'); });
  $('btnLeaderboard').addEventListener('click', showLeaderboard);
  $('backFromSettings').addEventListener('click', ()=>{ hide('settings'); show('home'); });
  $('backFromShop').addEventListener('click', ()=>{ hide('shop'); show('home'); });

  // Animated BG
  const canvas=document.getElementById('bgCanvas'),ctx=canvas.getContext('2d');let W=canvas.width=innerWidth,H=canvas.height=innerHeight;
  const circles=Array.from({length:12},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*120+40,dx:(Math.random()-0.5)*0.3,dy:(Math.random()-0.5)*0.3,c:`hsla(${Math.floor(Math.random()*360)},80%,60%,.06)`}));
  addEventListener('resize',()=>{W=canvas.width=innerWidth;H=canvas.height=innerHeight;});
  (function draw(){ctx.clearRect(0,0,W,H);for(const c of circles){ctx.beginPath();ctx.fillStyle=c.c;ctx.arc(c.x,c.y,c.r,0,Math.PI*2);ctx.fill();c.x+=c.dx;c.y+=c.dy;if(c.x<-200)c.x=W+200;if(c.x>W+200)c.x=-200;if(c.y<-200)c.y=H+200;if(c.y>H+200)c.y=-200;}requestAnimationFrame(draw);})();

  // Audio
  let audioCtx=null, muted=false;
  const ensureAudio=()=>{ if(!audioCtx) audioCtx=new (window.AudioContext||window.webkitAudioContext)(); };
  const buffers = {};
  async function loadBuffer(url){ const res=await fetch(url); const arr=await res.arrayBuffer(); ensureAudio(); return await audioCtx.decodeAudioData(arr); }
  async function initAudio(){
    buffers.click = await loadBuffer('audio/click.wav');
    buffers.start = await loadBuffer('audio/start.wav');
    buffers.pause = await loadBuffer('audio/pause.wav');
    buffers.restart = await loadBuffer('audio/restart.wav');
    buffers.menu = await loadBuffer('audio/menu.wav');
    buffers.yay = await loadBuffer('audio/yay.wav');
    buffers.coin = await loadBuffer('audio/coin.wav');
    buffers.switch = await loadBuffer('audio/switch.wav');
    buffers.bg = await loadBuffer('audio/bg_loop.wav');
    buffers.bgGame = await loadBuffer('audio/bg_game.wav');
  }
  function playBuf(name, vol=0.7, loop=false){
    if(muted || !buffers[name]) return;
    ensureAudio();
    const src = audioCtx.createBufferSource(); src.buffer=buffers[name]; src.loop=!!loop;
    const g = audioCtx.createGain(); g.gain.value=vol * (name==='bg'||name==='bgGame' ? musicVol : sfxVol);
    src.connect(g).connect(audioCtx.destination); src.start();
    return {src, g};
  }
  document.body.addEventListener('click', ()=>{ ensureAudio(); initAudio().then(()=>{ if(!musicMenu) musicMenu=playBuf('bg', musicVol, true); }); }, {once:true});
  function fadeGain(node, to=0, ms=400){ if(!node||!node.g) return; const now=audioCtx.currentTime; node.g.gain.cancelScheduledValues(now); node.g.gain.setValueAtTime(node.g.gain.value, now); node.g.gain.linearRampToValueAtTime(Math.max(0,to), now+ms/1000); }
  function stopNode(node){ if(node && node.src){ try{ node.src.stop(); }catch(_){ } } }
  let musicMenu=null, musicGame=null;

  // Volume + mute
  let musicVol=Number(localStorage.getItem('cm_music')||0.18), sfxVol=Number(localStorage.getItem('cm_sfx')||0.5);
  $('volMusic').value=musicVol; $('volSfx').value=sfxVol;
  $('volMusic').addEventListener('input', e=>{ musicVol=Number(e.target.value); localStorage.setItem('cm_music', musicVol); });
  $('volSfx').addEventListener('input', e=>{ sfxVol=Number(e.target.value); localStorage.setItem('cm_sfx', sfxVol); });
  $('btnMute').addEventListener('click', ()=>{ muted=!muted; $('btnMute').textContent=muted?'🔇':'🔊'; });

  // Settings
  const selDuration=$('duration'), selDiff=$('difficulty'), selTheme=$('theme'), selVoice=$('voice'), selMascot=$('mascot');
  function setThemeBase(v){ document.body.classList.remove('theme-blue','theme-purple','theme-teal'); document.body.classList.add('theme-'+v); }
  function setKidsTheme(v){ document.body.classList.remove('kids-candy','kids-rainbow','kids-space'); if(v==='candy')document.body.classList.add('kids-candy'); if(v==='rainbow')document.body.classList.add('kids-rainbow'); if(v==='space')document.body.classList.add('kids-space'); }
  const savedTheme=localStorage.getItem('cm_theme'); if(savedTheme){ selTheme.value=savedTheme; }
  setThemeBase(selTheme.value); setKidsTheme(selTheme.value);
  selTheme.addEventListener('change', e=>{ localStorage.setItem('cm_theme', e.target.value); setThemeBase(e.target.value); setKidsTheme(e.target.value); playBuf('switch',0.5,false); });
  selVoice.value = localStorage.getItem('cm_voice') || selVoice.value;
  selVoice.addEventListener('change', e=>localStorage.setItem('cm_voice', e.target.value));
  selMascot.addEventListener('change', e=>{ localStorage.setItem('cm_mascot', e.target.value); if(document.getElementById('mascotTxt')) document.getElementById('mascotTxt').textContent=e.target.value; });

  // Shop
  const coinsEl=$('coins'); const shopGrid=$('shopGrid');
  let coins=Number(localStorage.getItem('cm_coins')||0); coinsEl.textContent=coins;
  function saveCoins(){ localStorage.setItem('cm_coins', coins); coinsEl.textContent=coins; }
  const SHOP_ITEMS=[
    {id:'theme_rainbow',name:'Rainbow',emoji:'🌈',type:'theme',value:'rainbow',price:20},
    {id:'theme_candy',name:'Candy',emoji:'🍭',type:'theme',value:'candy',price:15},
    {id:'theme_space',name:'Space',emoji:'🌌',type:'theme',value:'space',price:15},
    {id:'m_cat',name:'Cat',emoji:'🐱',type:'mascot',value:'🐱',price:10},
    {id:'m_dog',name:'Dog',emoji:'🐶',type:'mascot',value:'🐶',price:10},
    {id:'m_panda',name:'Panda',emoji:'🐼',type:'mascot',value:'🐼',price:12},
    {id:'m_owl',name:'Owl',emoji:'🦉',type:'mascot',value:'🦉',price:12},
    {id:'m_penguin',name:'Penguin',emoji:'🐧',type:'mascot',value:'🐧',price:12},
    {id:'m_lion',name:'Lion',emoji:'🦁',type:'mascot',value:'🦁',price:14},
    {id:'m_monkey',name:'Monkey',emoji:'🐵',type:'mascot',value:'🐵',price:14}
  ];
  const unlocked = JSON.parse(localStorage.getItem('cm_unlocked')||'{}');
  function renderShop(){
    shopGrid.innerHTML='';
    SHOP_ITEMS.forEach(it=>{
      const el=document.createElement('div'); el.className='shop-item'+(unlocked[it.id]?' unlocked':'');
      el.innerHTML=`<div class="emoji">${it.emoji}</div><b>${it.name}</b><div class="price">🪙 ${it.price}</div><button class="btn">${unlocked[it.id]?'Use':'Unlock'}</button>`;
      el.querySelector('button').addEventListener('click',()=>{
        if(unlocked[it.id]){
          if(it.type==='theme'){ selTheme.value=it.value; selTheme.dispatchEvent(new Event('change')); toast('Theme set: '+it.name); }
          if(it.type==='mascot'){ localStorage.setItem('cm_mascot', it.value); toast('Mascot set: '+it.name); }
        } else {
          if(coins>=it.price){ coins-=it.price; saveCoins(); unlocked[it.id]=true; localStorage.setItem('cm_unlocked', JSON.stringify(unlocked)); renderShop(); toast('Unlocked: '+it.name+' ✅'); }
          else { toast('Not enough coins'); }
        }
      });
      shopGrid.appendChild(el);
    });
  }
  function toast(t){ const x=document.createElement('div'); x.className='toast'; x.textContent=t; document.getElementById('toasts').appendChild(x); setTimeout(()=>x.remove(),3000); }
  renderShop();

  // Data
  const COLORS=[
    {en:'Red',hex:'#ef4444'},{en:'Green',hex:'#22c55e'},{en:'Blue',hex:'#3b82f6'},{en:'Yellow',hex:'#facc15'},
    {en:'Purple',hex:'#a855f7'},{en:'Orange',hex:'#f97316'},{en:'Pink',hex:'#fb7185'},{en:'Cyan',hex:'#06b6d4'},
    {en:'Lime',hex:'#84cc16'},{en:'Teal',hex:'#14b8a6'},{en:'Brown',hex:'#92400e'},{en:'Gray',hex:'#9ca3af'},
    {en:'White',hex:'#ffffff'},{en:'Black',hex:'#111827'}
  ];
  const MASCOTS=[
    {en:'Lion',emoji:'🦁'},{en:'Monkey',emoji:'🐵'},{en:'Cat',emoji:'🐱'},{en:'Dog',emoji:'🐶'},{en:'Panda',emoji:'🐼'},
    {en:'Owl',emoji:'🦉'},{en:'Penguin',emoji:'🐧'},{en:'Bunny',emoji:'🐇'},{en:'Bear',emoji:'🐻'},{en:'Robot',emoji:'🤖'}
  ];

  // Game state
  let mode='color', baseDuration=60, difficulty='normal', time=0, level=1, score=0, combo=0, streak=0, paused=true, timerId=null;
  let currentPair=null; let best=Number(localStorage.getItem('cm_best_en')||0);
  const scoreEl=$('score'), bestEl=$('best'), levelEl=$('level'), timeEl=$('time'), streakEl=$('streak');
  const scoreM=$('scoreM'), levelM=$('levelM'), timeM=$('timeM'), streakM=$('streakM');
  function levelSpeed(){ return 1+(level-1)*({easy:0.04,normal:0.07,hard:0.1}[difficulty]); }

  function nextRound(){
    if(mode==='color'){
      const w=COLORS[Math.floor(Math.random()*COLORS.length)];
      const matchChance={easy:0.65,normal:0.55,hard:0.45}[difficulty];
      const c=(Math.random()<matchChance)?w:COLORS[Math.floor(Math.random()*COLORS.length)];
      currentPair={word:w,color:c};
      document.getElementById('promptWord').textContent=w.en.toUpperCase();
      document.getElementById('promptWord').style.color=COLORS[Math.floor(Math.random()*COLORS.length)].hex;
      document.getElementById('colorBox').style.background=c.hex;
      // Optional speech (English default)
      if((localStorage.getItem('cm_voice')||'en')==='en' && 'speechSynthesis' in window){
        const u=new SpeechSynthesisUtterance(c.en||c.word); u.lang='en-US'; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
      }
    } else {
      const w=MASCOTS[Math.floor(Math.random()*MASCOTS.length)];
      const matchChance={easy:0.65,normal:0.55,hard:0.45}[difficulty];
      const c=(Math.random()<matchChance)?w:MASCOTS[Math.floor(Math.random()*MASCOTS.length)];
      currentPair={word:w,mascot=c};
      document.getElementById('promptMascot').textContent=w.en.toUpperCase();
      document.getElementById('emojiBox').textContent=c.emoji;
    }
  }

  function addScore(p){ score+=p; if(mode==='color'){ scoreEl.textContent=score; if(score>best){best=score; localStorage.setItem('cm_best_en',best); bestEl.textContent=best;} } else { scoreM.textContent=score; } }
  function tick(){
    if(paused) return;
    time-=levelSpeed(); if(time<0) time=0;
    (mode==='color'?timeEl:timeM).textContent=Math.ceil(time);
    if(time<=0){ clearInterval(timerId); paused=true; toast('Time up! Total: '+score); hide('gameColor'); hide('gameMascot'); show('home'); }
  }

  function answer(isMatch){
    if(paused||time<=0) return;
    let correct=false;
    if(mode==='color'){ correct=(currentPair.word.en===currentPair.color.en); }
    else { correct=(currentPair.word.emoji===currentPair.mascot.emoji); }
    if(isMatch===correct){
      combo+=1; streak+=1; (mode==='color'?streakEl:streakM).textContent=streak;
      const bonus=1+Math.floor(combo/3); addScore(bonus); time+=0.6;
      let coins=Number(localStorage.getItem('cm_coins')||0)+1; localStorage.setItem('cm_coins', coins); $('coins').textContent=coins;
    } else {
      combo=0; streak=0; (mode==='color'?streakEl:streakM).textContent=streak; time=Math.max(0,time-1.2); addScore(-1);
    }
    nextRound();
  }

  // Buttons in games
  $('btnYes').addEventListener('click', ()=>answer(true));
  $('btnNo').addEventListener('click', ()=>answer(false));
  $('btnPause').addEventListener('click', ()=>{ paused=!paused; $('btnPause').textContent=paused?'▶️ Resume':'⏸️ Pause'; });
  $('btnRestart').addEventListener('click', ()=>startGame('color'));
  $('btnMenu').addEventListener('click', ()=>{ hide('gameColor'); show('home'); });

  $('btnYesM').addEventListener('click', ()=>answer(true));
  $('btnNoM').addEventListener('click', ()=>answer(false));
  $('btnPauseM').addEventListener('click', ()=>{ paused=!paused; $('btnPauseM').textContent=paused?'▶️ Resume':'⏸️ Pause'; });
  $('btnRestartM').addEventListener('click', ()=>startGame('mascot'));
  $('btnMenuM').addEventListener('click', ()=>{ hide('gameMascot'); show('home'); });

  window.addEventListener('keydown', e=>{ if(e.code==='ArrowRight'||e.code==='Enter') answer(true); if(e.code==='ArrowLeft') answer(false); if(e.code==='Space'){ paused=!paused; } });

  function startGame(which){
    mode=which; baseDuration=Number(selDuration.value||60); difficulty=selDiff.value; level=1; score=0; combo=0; streak=0; time=baseDuration; paused=false;
    if(which==='color'){ hide('home'); hide('settings'); hide('shop'); show('gameColor'); $('level').textContent=1; $('score').textContent=0; $('streak').textContent=0; $('time').textContent=time; }
    else { hide('home'); hide('settings'); hide('shop'); show('gameMascot'); $('levelM').textContent=1; $('scoreM').textContent=0; $('streakM').textContent=0; $('timeM').textContent=time; }
    if(timerId) clearInterval(timerId); timerId=setInterval(tick,1000);
    nextRound();
  }

  function showLeaderboard(){
    const lb = JSON.parse(localStorage.getItem('cm_lb')||'[]');
    const list = lb.map((e,i)=>`${i+1}. [${e.mode}] Score: ${e.score} — Level: ${e.level}`).join('\\n') || 'No scores yet.';
    alert('🏆 Leaderboard:\\n'+list);
  }
})();