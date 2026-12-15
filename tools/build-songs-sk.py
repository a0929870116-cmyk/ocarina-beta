# 深耕教材簡譜資料（tools/songs-sk/*.json，每冊一檔，格式同後台「匯入簡譜資料檔」）→ songs-sk.js（內建曲目）
# 用法：python3 tools/build-songs-sk.py
import json,glob,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
order=['s1u','s2u','s3u','s4u','s5u','s6u','s1d','s2d','s3d','s4d','s5d','s6d']
songs=[]
for f in sorted(glob.glob(os.path.join(R,'tools','songs-sk','*.json')),key=lambda p:order.index(os.path.basename(p)[:3]) if os.path.basename(p)[:3] in order else 99):
    for s in json.load(open(f,encoding='utf-8'))['songs']:
        songs.append({k:s[k] for k in ['id','title','book','no','tsNum','tsDen','tempo','bars','levels','note'] if k in s})
js='''/* 陶笛失落地圖｜深耕教材（S1–S6 上下冊）內建曲目（songs-sk.js）— 由 tools/build-songs-sk.py 從 tools/songs-sk/*.json 產生，請勿手改。
   來源：Drive「★深耕教材115年」PDF，Claude 讀簡譜（對照五線譜）轉成；簡譜 1=C 固定唱名，反覆／結尾／D.S. 照印刷小節順序不展開。
   載入順序：songs.js → songs-sk.js → songdb.js（老師在後台上傳同代號的歌會蓋過這裡）。 */
(function(g){
'use strict';
var S=g.OLM_SONGS;if(!S)return;
var D='''+json.dumps(songs,ensure_ascii=False,separators=(',',':'))+''';
D.forEach(function(d){
  if(S.SONGS[d.id])return;
  S.SONGS[d.id]={id:d.id,title:d.title,book:d.book,no:d.no,ts:[d.tsNum,d.tsDen],barBeats:d.tsNum*4/d.tsDen,tempo:d.tempo,bars:d.bars,note:d.note||'',sk:true,
    presets:(d.levels||[]).map(function(l){return [l.name,l.from,l.to];})};
});
})(typeof window!=='undefined'?window:globalThis);
'''
open(os.path.join(R,'songs-sk.js'),'w',encoding='utf-8').write(js)
print(len(songs),'songs')
