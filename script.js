const $=i=>document.getElementById(i);
let qs=[],i=0,left=0,iv=null,state='',stream=null,ac=null,music=true,beat=0,playing=false;
try{qs=JSON.parse(localStorage.getItem('soal'))||[]}catch(e){}
const save=()=>{try{localStorage.setItem('soal',JSON.stringify(qs))}catch(e){}};

function el(tag,props){return Object.assign(document.createElement(tag),props)}
function render(){
 const L=$('list');L.textContent='';
 if(!qs.length)L.append(el('p',{textContent:'Belum ada soal. Buat dengan AI atau tambah manual.'}));
 qs.forEach((q,k)=>{
  const d=el('div',{className:'q'});d.append(el('b',{textContent:'Soal '+(k+1)}));
  for(const [f,h] of [['q','Pertanyaan'],['a','Pilihan A'],['b','Pilihan B']])
   d.append(el('input',{value:q[f],placeholder:h,oninput:e=>{q[f]=e.target.value;save()}}));
  const s=el('select',{onchange:e=>{q.k=e.target.value;save()}});
  s.append(el('option',{value:'A',textContent:'Jawaban benar: A'}),el('option',{value:'B',textContent:'Jawaban benar: B'}));s.value=q.k;
  d.append(s,el('button',{className:'o',textContent:'Hapus soal',onclick:()=>{qs.splice(k,1);save();render()}}));
  L.append(d)});
}
$('add').onclick=()=>{qs.push({q:'',a:'',b:'',k:'A'});save();render()};

const ai=window.claude&&window.claude.use?window.claude.use('sample'):Promise.resolve(null);
$('gen').onclick=async()=>{
 const m=$('topic').value.trim(),say=t=>$('msg').textContent=t;
 if(!m)return say('Isi topik atau materi dulu.');
 $('gen').disabled=true;say('AI sedang membuat soal, tunggu sebentar…');
 try{
  const s=await ai;
  if(!s)return say('AI tidak tersedia di sini. Buka lewat link claude.ai setelah login, atau tambah soal manual.');
  const n=Math.min(30,Math.max(1,+$('n').value||10));
  const r=await s.json(`Buat ${n} soal kuis dua pilihan dalam bahasa Indonesia (atau bahasa mapelnya) untuk jenjang ${$('lv').value}. Soal dan pilihan singkat, fakta harus akurat, posisi jawaban benar diacak. Balas hanya JSON array: [{"q":"soal","a":"pilihan A","b":"pilihan B","k":"A atau B"}]. Materi/topik:\n${m}`);
  const ok=(Array.isArray(r)?r:[]).filter(x=>x&&x.q&&x.a!=null&&x.b!=null).map(x=>({q:String(x.q),a:String(x.a),b:String(x.b),k:x.k==='B'?'B':'A'}));
  if(!ok.length)return say('Soal belum terbentuk. Coba tekan lagi.');
  qs=ok;save();render();say('Selesai. Periksa soal dan kunci jawaban sebelum mulai.');
 }catch(e){say('Gagal membuat soal: '+(e.message||e.code)+'. Coba lagi.')}
 finally{$('gen').disabled=false}
};

function tone(f,d,v,type){
 if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
 o.type=type||'triangle';o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);
 o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d);
}
function audio(){
 if(ac){ac.resume();return}
 ac=new (window.AudioContext||window.webkitAudioContext)();
 const mel=[523,659,784,659,587,698,880,698,494,587,784,587,523,659,1047,784];
 setInterval(()=>{if(!music||!playing)return;tone(mel[beat%16],.22,.07);if(beat%4===0)tone(mel[beat%16]/4,.5,.12,'sine');beat++},250);
}
const toggle=()=>{music=!music;$('mus').textContent='Musik: '+(music?'nyala':'mati');$('mus2').textContent=$('mus').textContent};
$('mus').onclick=$('mus2').onclick=toggle;

async function camera(){
 if(stream&&stream.active)return true;
 $('cm').textContent='Meminta izin kamera…';
 try{stream=await navigator.mediaDevices.getUserMedia({video:true});
  $('cam').srcObject=$('pv').srcObject=stream;$('pv').hidden=false;$('cm').textContent='Kamera aktif.';return true}
 catch(e){$('cm').textContent='Kamera belum aktif ('+e.name+'). Kalau baru saja menekan Izinkan, tekan tombol ini sekali lagi. Pastikan dibuka di Chrome, bukan aplikasi Claude, dan izin kamera di pengaturan Chrome aktif.';return false}
}
$('camon').onclick=camera;
let nx=null;
function show(){
 clearTimeout(nx);
 const q=qs[i];state='ask';left=Math.max(3,+$('t').value||10);
 $('no').textContent=`Soal ${i+1} / ${qs.length}`;$('qt').textContent=q.q;$('oa').textContent='A. '+q.a;$('ob').textContent='B. '+q.b;
 $('tm').textContent=left;$('ans').hidden=true;$('sa').style.background=$('sb').style.background='';
 $('next').textContent='Buka jawaban';clearInterval(iv);
 iv=setInterval(()=>{$('tm').textContent=--left;if(left<=3&&left>0)tone(1200,.15,.2,'square');if(left<=0)reveal()},1000);
}
function reveal(){
 clearInterval(iv);clearTimeout(nx);state='done';const k=qs[i].k,g='#00c85388',r='#ff174488';
 $('sa').style.background=k==='A'?g:r;$('sb').style.background=k==='B'?g:r;
 $('ans').textContent='Jawaban: '+k;$('ans').hidden=false;
 [523,659,784].forEach((f,j)=>setTimeout(()=>tone(f,.4,.25),j*130));
 $('next').textContent=i<qs.length-1?'Soal berikutnya':'Selesai';
 const d=+$('auto').value;if(d>=0)nx=setTimeout(()=>$('next').onclick(),d*1000);
}
$('next').onclick=()=>{
 clearTimeout(nx);
 if(state==='ask')reveal();
 else if(state==='done'&&i<qs.length-1){i++;show()}
 else if(state==='done'){state='end';$('no').textContent='';$('qt').textContent='Selamat untuk yang bertahan!';$('ans').textContent='Juara 🏆';$('oa').hidden=$('ob').hidden=true;$('sa').style.background=$('sb').style.background='';$('next').textContent='Main lagi'}
 else{i=0;$('oa').hidden=$('ob').hidden=false;show()}
};
$('play').onclick=async()=>{
 if(!qs.length||qs.some(q=>!q.q.trim()||!q.a.trim()||!q.b.trim())){$('msg').textContent='Lengkapi semua soal dan pilihan dulu.';$('msg').scrollIntoView();return}
 audio();playing=true;i=0;$('setup').hidden=true;$('game').hidden=false;$('oa').hidden=$('ob').hidden=false;
 try{$('game').requestFullscreen().catch(()=>{})}catch(e){}
 show();
 if(!await camera()&&playing)$('no').textContent+=' (kamera belum aktif)';
};
$('quit').onclick=()=>{playing=false;clearInterval(iv);clearTimeout(nx);
 if(document.fullscreenElement)document.exitFullscreen();$('game').hidden=true;$('setup').hidden=false};
try{$('topic').value=localStorage.getItem('topik')||''}catch(e){}
$('topic').oninput=e=>{try{localStorage.setItem('topik',e.target.value)}catch(_){}};
render();
