/* The look of the end-of-chapter pages: dusk, the same in light and dark mode. It lives in a shadow root, so it
   can't touch the rest of the app, and the app's own styles can't touch it. */
window.END_CSS = `
:host{position:fixed;inset:0;z-index:15;overflow-y:auto;overflow-x:clip;overscroll-behavior:contain;font:16px/1.5 var(--ff,system-ui),system-ui,sans-serif}
#app{max-width:620px;margin:0 auto;padding:18px 16px 110px}
*{box-sizing:border-box;min-width:0}
button{font:inherit;color:inherit;cursor:pointer}button:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
h1{font-size:32px;line-height:1.1;margin:8px 0 8px}h2{font-size:25px;line-height:1.15;margin:0}p{margin:8px 0}
.mute{color:var(--mute)}.fi{font-weight:700}[hidden]{display:none!important}
.btn{min-height:46px;padding:0 18px;border-radius:999px;border:1px solid var(--line);background:var(--card)}
.btn.pri{background:var(--pri);color:var(--onpri);border-color:var(--pri);font-weight:600}.btn:disabled{opacity:.45;cursor:default}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:14px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
.top{display:flex;align-items:center;gap:12px;margin-bottom:14px}.top button{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--card);font-size:20px;flex:none}
.bar{flex:1;height:8px;border-radius:9px;background:var(--soft);overflow:hidden}.bar i{display:block;height:100%;background:var(--pri);transition:width .3s}
.q{font-size:23px;line-height:1.3;font-weight:600;margin:12px 0}
.note{border-radius:14px;padding:12px 14px;margin-top:14px;background:var(--soft)}.note.ok{background:var(--okbg)}.note.no{background:var(--badbg)}.note b.h{display:block;font-size:17px}.note .fi{font-size:19px}
.slots{min-height:64px;border-bottom:2px solid var(--line);display:flex;flex-wrap:wrap;gap:8px;padding:8px 0;align-content:flex-start}.tiles{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.t{min-height:46px;padding:6px 14px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);font-weight:700;font-size:18px}.t.used{opacity:.25}.t.ok{border-color:var(--ok);background:var(--okbg)}.t.no{border-color:var(--bad);background:var(--badbg)}
@keyframes sh{25%{transform:translateX(-6px)}60%{transform:translateX(6px)}}
:host{color-scheme:dark;--bg:#143442;--card:#1D4454;--ink:#F4F1E6;--mute:#B5C9CC;--line:#3A6473;--pri:#F6B545;--onpri:#1A2A30;--soft:#245164;--ok:#9ADBA4;--okbg:#1F5348;--bad:#FF9DAA;--badbg:#5A2C40;background:#143442;color:#F4F1E6}
h1,h2{letter-spacing:-.01em}.t,.btn{color:#F4F1E6}.btn.pri{color:#1A2A30}
.hero{margin:-18px -16px 0;position:relative;overflow:hidden}.hero svg{display:block;width:100%;height:auto}
.hero::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 58% 34% at 24% 32%,rgba(10,22,40,.78) 35%,rgba(10,22,40,0));pointer-events:none}.hero .ttl,.hero .bk{z-index:1}.hero .ttl{position:absolute;left:20px;top:58px;right:20px}.hero .ttl h1{font-size:38px;margin:0;color:#fff}.hero .ttl p{margin:2px 0 0;color:#FFE3B0;font-size:17px}.hero .bk{position:absolute;left:12px;top:10px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(10,30,40,.55);color:#fff;font-size:20px}
@media(min-width:620px){.hero{border-radius:0 0 22px 22px}}
.lamp{opacity:0;transition:opacity 1s}.lit-c .l-c,.lit-b .l-b,.lit-s .l-s{opacity:1}.aur{opacity:0;transition:opacity 2.5s}.all .aur{opacity:.85}
.leg{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:14px;align-items:center;width:100%;text-align:left;padding:16px;margin-top:12px;border:0;border-radius:20px;background:#1D4454;color:#F4F1E6}
.leg svg{width:56px;height:56px}.leg b{display:block;font-size:20px;line-height:1.2}.leg span{display:block;color:#B5C9CC;font-size:15px}.leg i{font-style:normal;font-weight:600;color:#F6B545;font-size:15px}.leg.done{background:#22584F}.leg.done i{color:#9ADBA4}
.gate{display:block;width:100%;margin-top:18px;padding:18px;border-radius:20px;border:2px dashed #3A6473;background:none;color:#B5C9CC;font-size:17px}.gate.open{border:0;background:#F6B545;color:#1A2A30;font-weight:700;font-size:19px}
.mapw{margin:0 -16px;background:#F3EFD9;overflow:hidden}.mapw svg{display:block;width:100%;height:150px}.mapw.full svg{height:auto;aspect-ratio:360/300}@media(min-width:620px){.mapw{margin:0;border-radius:18px}}
.grid{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;border-radius:16px;overflow:hidden;margin-top:12px}.grid>svg{position:absolute;inset:0;width:100%;height:100%}.grid button{position:relative;min-height:47px;border:0;border-radius:6px;background:#1D4454;color:#F4F1E6;font-weight:700;font-size:15px;padding:2px;transition:opacity .5s,transform .5s}.grid button.gone{opacity:0;transform:scale(.7);pointer-events:none}.grid button.mark{background:#7A3148}.grid button.shk{animation:sh .35s}
.ask{min-height:108px;display:flex;flex-direction:column;justify-content:center;margin-top:10px}.ask .q{margin:0}.ask small{color:#B5C9CC;font-size:14px}
.pic{margin:0 -16px}.pic svg{display:block;width:100%;height:auto}@media(min-width:620px){.pic{margin:0;border-radius:18px;overflow:hidden}}
.ln{display:block;width:100%;text-align:left;border:0;background:none;color:#F4F1E6;padding:9px 0;font-size:20px;line-height:1.35;font-weight:600}.ln.say{background:#245164;border-radius:18px 18px 18px 4px;padding:10px 14px;margin:6px 0;width:auto;max-width:92%}.ln.me{border-radius:18px 18px 4px 18px;margin-left:auto;background:#3F5D2F}.ln em{display:block;font-style:normal;font-weight:400;font-size:16px;color:#FFE3B0}.ln u{display:block;text-decoration:none;font-size:13px;font-weight:600;color:#B5C9CC}
.task{border-top:1px solid #3A6473;margin-top:12px;padding-top:12px}.list .t{display:block;width:100%;text-align:left;margin-top:8px;font-size:17px;min-height:50px}
.board{background:#0C1E26;border-radius:12px;padding:6px 14px;margin-top:10px}.board button{display:flex;justify-content:space-between;width:100%;border:0;border-bottom:1px solid #24414D;background:none;color:#FFD27A;font-weight:700;font-size:20px;min-height:48px;align-items:center}.board button:last-child{border:0}.board .ok{color:#9ADBA4}.board .no{color:#FF9DAA}
.res{display:grid;grid-template-columns:minmax(0,1fr) 84px 44px;gap:6px 10px;align-items:center;margin:12px 0}.res div.b{height:10px;border-radius:9px;background:#245164;overflow:hidden}.res div.b i{display:block;height:100%;background:#9ADBA4}.res div.b i.lo{background:#F6B545}
.storm{transition:opacity 2.5s}.all .storm{opacity:0}
.fw{opacity:0}.all .fw{opacity:.95;animation:fw 2.6s ease-out 3 both}@keyframes fw{0%{opacity:0;transform:scale(.1)}25%{opacity:1}60%{opacity:1;transform:scale(1)}100%{opacity:.95;transform:scale(1)}}
.mapw.two{background:#C9C1AF}.mapw.two svg{height:auto;aspect-ratio:530/150}.mapw.two svg+svg{margin-top:4px}
`;
