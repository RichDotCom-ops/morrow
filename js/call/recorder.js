// Small meeting recorder: audio only (voices of everyone in the call), Opus at 24 kbps (~11 MB an hour).
// Saved in this browser (IndexedDB); signed-in people also get it in their account (cloudrec.js).
import {audioCtx} from './wsaudio.js';
const DB='marrow-rec',ST='recs',MAX_MS=2*3600e3;
function db(){return new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{r.result.createObjectStore(ST,{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
export async function saveRec(rec){const d=await db();return new Promise((res,rej)=>{const t=d.transaction(ST,'readwrite');t.objectStore(ST).put(rec);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}
export function createRecorder(){
  let mr=null,dest=null,chunks=[],srcs=[],startedAt=0,stopT=0;
  const c=()=>audioCtx();
  function add(stream){
    if(!dest||!stream||!stream.getAudioTracks||!stream.getAudioTracks().length)return;
    try{const s=c().createMediaStreamSource(stream);s.connect(dest);srcs.push(s)}catch{}
  }
  function addNode(node){if(!dest||!node)return;try{node.connect(dest);srcs.push({disconnect:()=>{try{node.disconnect(dest)}catch{}}})}catch{}}
  return {
    on:()=>!!mr,
    supported:()=>!!(window.MediaRecorder&&c()&&c().createMediaStreamDestination&&window.indexedDB),
    start(streams,nodes){
      if(mr)return true;
      const ac=c();if(!ac)return false;try{ac.resume&&ac.resume()}catch{}
      dest=ac.createMediaStreamDestination();chunks=[];srcs=[];
      (streams||[]).forEach(add);(nodes||[]).forEach(addNode);
      const types=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4','audio/webm'];
      const type=types.find(t=>{try{return MediaRecorder.isTypeSupported(t)}catch{return false}})||'';
      try{mr=new MediaRecorder(dest.stream,type?{mimeType:type,audioBitsPerSecond:24000}:{audioBitsPerSecond:24000})}catch{mr=null;return false}
      mr.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
      mr.start(5000);startedAt=Date.now();stopT=setTimeout(()=>{},MAX_MS);
      return true;
    },
    add,addNode,
    // stop and save; returns the saved record (or null)
    stop(title,id,room,priv){
      return new Promise(res=>{
        if(!mr){res(null);return}
        const m=mr;mr=null;clearTimeout(stopT);
        m.onstop=async()=>{
          srcs.forEach(s=>{try{s.disconnect()}catch{}});srcs=[];dest=null;
          const type=(m.mimeType||'audio/webm').split(';')[0];
          const blob=new Blob(chunks,{type});chunks=[];
          const dur=Math.round((Date.now()-startedAt)/1000);
          if(dur<2||!blob.size){res(null);return}
          const rec={id:id||(Date.now().toString(36)+Math.random().toString(36).slice(2,6)),at:startedAt,title:String(title||'Meeting').slice(0,80),room:room||'',private:!!priv,dur,size:blob.size,type,blob};
          try{await saveRec(rec);res(rec)}catch{res(null)}
        };
        try{m.stop()}catch{res(null)}
      });
    },
    maxMs:MAX_MS,
  };
}
