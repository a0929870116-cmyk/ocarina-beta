/* 陶笛失落地圖｜開放版共用的凱爾特繩結（player-ui.js，全域 OLM_KNOT）
   用在：player-home.js（首頁的小路線）、today.html（學習地圖、選陶笛的步驟）。只回傳 SVG 字串，不碰存檔。 */
(function(g){
'use strict';
const INK='#3A2A1A',GREEN='#2E5B46',GOLD='#E8BC58',PALE='#CDB98C',VEL='#F9F0D6';
/* 沿著 at(t)（t：0～n，整數＝一站）編兩股繩；done＝走到哪一站，之後的路畫淡色 */
function rope(at,n,done,o){
  o=Object.assign({amp:6,turns:3,w:4},o);
  const M=n*o.turns*16,A=[],B=[];
  for(let i=0;i<=M;i++){
    const t=i/M*n,p=at(t),q=at(Math.min(n,t+.01)),r=at(Math.max(0,t-.01)),dx=q[0]-r[0],dy=q[1]-r[1],l=Math.hypot(dx,dy)||1,d=Math.sin(t*o.turns*Math.PI)*o.amp;
    A.push([p[0]-dy/l*d,p[1]+dx/l*d]);B.push([p[0]+dy/l*d,p[1]-dx/l*d]);
  }
  const line=(a,i,j)=>'M'+a.slice(i,j+1).map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L');
  const st=(d,c)=>'<path d="'+d+'" stroke="'+(o.solid&&(c===PALE||c===VEL)?'#A78F66':INK)+'" stroke-width="'+(o.w+2.6)+'"/><path d="'+d+'" stroke="'+c+'" stroke-width="'+o.w+'"/>';
  const seg=(i,j,on)=>{
    if(j<=i)return '';
    const dim=on?'':o.solid?'':' opacity=".38"';let s='<g'+dim+'>'+st(line(A,i,j),on?GREEN:PALE)+st(line(B,i,j),on?GOLD:VEL);
    for(let k=1;k<n*o.turns;k+=2){const c=k*16;if(c-5>=i&&c+5<=j)s+=st(line(A,c-5,c+5),on?GREEN:PALE);}   /* 每隔一個交叉，換綠繩在上 */
    return s+'</g>';
  };
  const m=Math.round(M*Math.max(0,Math.min(n,done))/n);
  return '<g fill="none" stroke-linecap="round" stroke-linejoin="round">'+seg(m,M,false)+seg(0,m,true)+'</g>';
}
const ARM='<path d="M0,1 C-1,-5 4,-9 9,-6 C14,-3 12,4 6,5 C3,5.500 1.500,3.500 2.500,1.500"/>';
/* 三旋紋 */
function tri(x,y,k,c,w){return '<g transform="translate('+x+' '+y+') scale('+k+')" fill="none" stroke="'+c+'" stroke-width="'+(w||2.4)+'" stroke-linecap="round">'+[0,120,240].map(a=>'<g transform="rotate('+a+')">'+ARM+'</g>').join('')+'</g>';}
/* 一站的圓牌。st：done 走過、now 現在、next 還沒到、soon 準備中、end 終點 */
function medal(x,y,r,st,label){
  const on=st==='done'||st==='now'||st==='end',f=st==='done'?GOLD:st==='now'?GREEN:st==='end'?GOLD:'#EFE1BF',c=st==='now'?'#F6E7B4':INK;
  return (st==='now'?'<circle class="kn-now" cx="'+x+'" cy="'+y+'" r="'+(r+6)+'" fill="none" stroke="#C8963A" stroke-width="3"/>':'')
    +'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+(st==='soon'?'#A78F66':INK)+'" stroke-width="2.6"'+(st==='soon'?' stroke-dasharray="4 4"':'')+'/>'
    +(on||st==='next'?'<circle cx="'+x+'" cy="'+y+'" r="'+(r-4.5)+'" fill="none" stroke="'+(st==='done'||st==='end'?'#9A6F22':'#C8963A')+'" stroke-width="1.4"/>':'')
    +(st==='end'?tri(x,y,r/19,INK,2):st==='done'?'<path d="M'+(x-r*.38)+' '+y+'l'+r*.28+' '+r*.3+' '+r*.5+' '+(-r*.6)+'" fill="none" stroke="'+INK+'" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>'
      :label?'<text x="'+x+'" y="'+(y+r*.36)+'" text-anchor="middle" font-size="'+r+'" font-family="Iansui,sans-serif" fill="'+(st==='soon'?'#6E5337':c)+'">'+label+'</text>':'');
}
g.OLM_KNOT={rope,tri,medal};
})(window);
