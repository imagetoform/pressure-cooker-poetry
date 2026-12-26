// Shared S.O.F.T. data for the checkpoint mockups (copied from tools/brain-candy-arcade/src/data/soft.ts, "fired" chain).
const RULES={longer:'Make it longer.',latin:'Go Latin.',noun:'Turn the verb into a noun.',agent:'Delete who did it.',benefit:'Make it sound like a benefit.',medical:'Borrow a clinic.'};
const CHAIN=[{t:'fired',r:''},{t:'let go',r:'agent'},{t:'laid off',r:'agent'},{t:'downsized',r:'latin'},{t:'rightsized',r:'benefit'},{t:'a workforce optimization event',r:'noun'}];
const syl=w=>w.toLowerCase().split(/[\s-]+/).filter(Boolean).reduce((n,x)=>n+Math.max(1,(x.replace(/e$/,'').match(/[aeiouy]+/g)||[]).length),0);
let floor=+(new URLSearchParams(location.search).get('floor')??3);
function ride(d){floor=Math.max(0,Math.min(CHAIN.length-1,floor+d));render(floor);}
addEventListener('keydown',e=>{if(e.key==='ArrowUp')ride(1);if(e.key==='ArrowDown')ride(-1);});
addEventListener('DOMContentLoaded',()=>render(floor));
