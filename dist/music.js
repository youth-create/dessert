/* ============================================================
   冬日铃音 · Jingle Bells
   - 旋律为公有领域作品（James Lord Pierpont, 1857）
   - 全部用 WebAudio 实时合成，不引用任何外部音频文件
   - 默认静音待命，需用户点击后才开始（符合浏览器自动播放策略）
   ============================================================ */
(() => {
  const BPM = 152;
  const SPB = 60 / BPM;          // 每拍秒数
  const LOOKAHEAD = 0.25;        // 提前排程窗口（秒）

  const NOTE = { C:0, "C#":1, D:2, "D#":3, E:4, F:5, "F#":6, G:7, "G#":8, A:9, "A#":10, B:11 };
  function freq(name){
    const m = /^([A-G]#?)(-?\d)$/.exec(name);
    if(!m) return 0;
    const midi = (parseInt(m[2], 10) + 1) * 12 + NOTE[m[1]];
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /* 主旋律：[音名, 拍数]，共 64 拍 = 16 小节 */
  const MELODY = [
    ["E4",1],["E4",1],["E4",2],
    ["E4",1],["E4",1],["E4",2],
    ["E4",1],["G4",1],["C4",1],["D4",1],["E4",4],
    ["F4",1],["F4",1],["F4",1],["F4",1],
    ["F4",1],["E4",1],["E4",1],["E4",1],
    ["E4",1],["D4",1],["D4",1],["E4",1],["D4",2],["G4",2],

    ["E4",1],["E4",1],["E4",2],
    ["E4",1],["E4",1],["E4",2],
    ["E4",1],["G4",1],["C4",1],["D4",1],["E4",4],
    ["F4",1],["F4",1],["F4",1],["F4",1],
    ["F4",1],["E4",1],["E4",1],["E4",1],
    ["G4",1],["G4",1],["F4",1],["D4",1],["C4",4]
  ];

  /* 每小节低音根音（16 小节） */
  const BASS = ["C3","C3","C3","C3","F3","C3","G3","G3","C3","C3","C3","C3","F3","C3","G3","C3"];

  let ctx = null, master = null, noiseBuf = null;
  let timer = null, playing = false;
  let idx = 0, beatPos = 0, nextTime = 0;
  let volume = 0.6;

  function ensureAudio(){
    if(ctx) { if(ctx.state === "suspended") ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return null;
    ctx = new AC();

    master = ctx.createGain();
    master.gain.value = 0;

    // 轻微低通，让合成音不那么刺耳
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 7200;
    lp.Q.value = 0.4;

    master.connect(lp);
    lp.connect(ctx.destination);

    // 铃铛噪声缓冲
    const len = Math.floor(ctx.sampleRate * 0.25);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for(let i = 0; i < len; i++){
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return ctx;
  }

  function playNote(name, t, dur){
    const f = freq(name);
    if(!f) return;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    const g2 = ctx.createGain();

    o.type = "triangle";
    o.frequency.value = f;
    o2.type = "sine";
    o2.frequency.value = f * 2;

    const hold = Math.max(dur * 0.86, 0.1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.32, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0008, t + hold);

    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.linearRampToValueAtTime(0.07, t + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.0006, t + Math.min(hold, 0.35));

    o.connect(g); g.connect(master);
    o2.connect(g2); g2.connect(master);

    o.start(t); o.stop(t + hold + 0.05);
    o2.start(t); o2.stop(t + hold + 0.05);
  }

  function playBass(name, t){
    const f = freq(name);
    if(!f) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.42, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.05);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 1.1);
  }

  function playBell(t){
    if(!noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 5400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.13, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    src.connect(hp); hp.connect(g); g.connect(master);
    src.start(t); src.stop(t + 0.25);
  }

  /* 逐拍铺伴奏：每拍一声铃，每小节首拍一个低音 */
  function accomp(start, beat, beats){
    const from = Math.ceil(beat);
    const to = beat + beats;
    for(let b = from; b < to - 1e-6; b++){
      const t = start + (b - beat) * SPB;
      playBell(t);
      if(b % 4 === 0) playBass(BASS[Math.floor(b / 4) % BASS.length], t);
    }
  }

  function scheduler(){
    if(!playing || !ctx) return;
    while(nextTime < ctx.currentTime + LOOKAHEAD){
      const [name, beats] = MELODY[idx];
      const dur = beats * SPB;
      playNote(name, nextTime, dur);
      accomp(nextTime, beatPos, beats);
      nextTime += dur;
      beatPos += beats;
      idx = (idx + 1) % MELODY.length;
      if(idx === 0) beatPos = 0;
    }
  }

  function start(){
    if(playing) return;
    if(!ensureAudio()) return;
    playing = true;
    idx = 0;
    beatPos = 0;
    nextTime = ctx.currentTime + 0.08;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.26 * volume * 2, ctx.currentTime + 0.9);
    scheduler();
    timer = setInterval(scheduler, 40);
    syncUI();
  }

  function stop(){
    if(!playing) return;
    playing = false;
    if(timer){ clearInterval(timer); timer = null; }
    if(ctx && master){
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0.0001, now + 0.5);
    }
    syncUI();
  }

  /* ------------------------- 界面 ------------------------- */
  const ICON_NOTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 17.5V5.2l10-2v10.6"/><circle cx="6.4" cy="17.8" r="2.6"/><circle cx="16.4" cy="15.4" r="2.6"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.2"/></svg>';

  const style = document.createElement("style");
  style.textContent = `
  #jingle-player{
    position:fixed; right:22px; bottom:22px; z-index:80;
    display:flex; align-items:center; gap:10px;
    padding:8px 14px 8px 8px; border-radius:999px;
    background:rgba(255,251,244,.82); border:1px solid rgba(120,96,72,.28);
    box-shadow:0 10px 26px -14px rgba(58,42,28,.55), 0 1px 0 rgba(255,255,255,.7) inset;
    backdrop-filter:blur(10px) saturate(1.05);
    font:500 12.5px/1 "Noto Sans SC",-apple-system,"Segoe UI",sans-serif;
    color:#5c4a37; letter-spacing:.02em; user-select:none;
    transition:box-shadow .35s ease, border-color .35s ease, background .35s ease;
  }
  #jingle-player:hover{ border-color:rgba(120,96,72,.45); }
  #jingle-player.on{
    background:rgba(255,248,236,.94);
    box-shadow:0 12px 30px -12px rgba(160,96,52,.55), 0 1px 0 rgba(255,255,255,.8) inset;
  }
  #jingle-player .jp-btn{
    position:relative; width:34px; height:34px; flex:0 0 34px;
    display:grid; place-items:center; border:none; border-radius:50%;
    background:linear-gradient(150deg,#b9825a,#8d5f42); color:#fff8ee;
    cursor:pointer; padding:0; transition:transform .25s ease, filter .25s ease;
  }
  #jingle-player .jp-btn:hover{ transform:scale(1.06); filter:brightness(1.06); }
  #jingle-player .jp-btn:active{ transform:scale(.96); }
  #jingle-player .jp-btn svg{ width:18px; height:18px; }
  #jingle-player.on .jp-btn::after{
    content:""; position:absolute; inset:-5px; border-radius:50%;
    border:1px solid rgba(163,113,78,.55);
    animation:jp-pulse 2.4s ease-out infinite;
  }
  @keyframes jp-pulse{
    0%{ transform:scale(.92); opacity:.75; }
    70%{ transform:scale(1.18); opacity:0; }
    100%{ opacity:0; }
  }
  #jingle-player .jp-label{ white-space:nowrap; }
  #jingle-player .jp-label b{ font-weight:600; letter-spacing:.04em; }
  #jingle-player .jp-label span{ opacity:.62; margin-left:4px; font-size:11.5px; }
  #jingle-player .jp-vol{
    -webkit-appearance:none; appearance:none; width:0; opacity:0;
    height:3px; border-radius:2px; background:rgba(120,96,72,.28);
    transition:width .3s ease, opacity .3s ease; cursor:pointer;
  }
  #jingle-player:hover .jp-vol, #jingle-player:focus-within .jp-vol, #jingle-player.on .jp-vol{
    width:62px; opacity:1;
  }
  #jingle-player .jp-vol::-webkit-slider-thumb{
    -webkit-appearance:none; width:11px; height:11px; border-radius:50%;
    background:#a3714e; border:2px solid #fff8ee; box-shadow:0 1px 3px rgba(90,64,44,.4);
  }
  @media (max-width:640px){
    #jingle-player{ right:14px; bottom:14px; padding:7px 12px 7px 7px; }
    #jingle-player .jp-vol{ width:52px; opacity:1; }
    #jingle-player .jp-label span{ display:none; }
  }
  @media (prefers-reduced-motion:reduce){
    #jingle-player.on .jp-btn::after{ animation:none; }
  }`;
  document.head.append(style);

  const wrap = document.createElement("div");
  wrap.id = "jingle-player";
  wrap.innerHTML = `
    <button class="jp-btn" type="button" aria-pressed="false" title="播放 Jingle Bells" aria-label="播放 Jingle Bells">${ICON_NOTE}</button>
    <span class="jp-label"><b>Jingle Bells</b><span>冬日铃音</span></span>
    <input class="jp-vol" type="range" min="0" max="100" value="60" aria-label="音量">`;

  const btn = wrap.querySelector(".jp-btn");
  const vol = wrap.querySelector(".jp-vol");

  function syncUI(){
    btn.innerHTML = playing ? ICON_PAUSE : ICON_NOTE;
    btn.setAttribute("aria-pressed", String(playing));
    btn.title = playing ? "暂停 Jingle Bells" : "播放 Jingle Bells";
    btn.setAttribute("aria-label", btn.title);
    wrap.classList.toggle("on", playing);
  }

  btn.addEventListener("click", () => (playing ? stop() : start()));
  vol.addEventListener("input", () => {
    volume = Number(vol.value) / 100;
    if(ctx && master && playing){
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(0.26 * volume * 2, ctx.currentTime);
    }
  });
  // 空格/回车由按钮原生支持；避免与页面快捷键冲突时重复触发
  btn.addEventListener("keydown", e => {
    if(e.key === " " || e.key === "Enter") e.stopPropagation();
  });

  function mount(){
    if(!document.body.contains(wrap)) document.body.append(wrap);
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();

  window.JinglePlayer = { play: start, pause: stop, toggle: () => (playing ? stop() : start()) };
})();