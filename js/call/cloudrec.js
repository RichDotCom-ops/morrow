// Meeting recordings in the cloud: the person who records uploads the file once (Supabase Storage, private),
// and every signed-in person who was in the meeting gets it in their own account. Guests keep the copy in their browser only.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const newRecId=()=>{try{if(crypto.randomUUID)return crypto.randomUUID()}catch{}const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)};
export const isRecId=id=>typeof id==='string'&&UUID.test(id);
export function signedIn(AQ){try{return !!(AQ.state().me&&AQ.sb())}catch{return false}}
export function roomOf(AQ){try{const s=AQ.hooks.liveApi&&AQ.hooks.liveApi.session();return s&&s.room||''}catch{return ''}}
// add me to a recording of this meeting (so it shows up in my account)
export async function joinRec(AQ,id,room){
  if(!isRecId(id)||!room||!signedIn(AQ))return false;
  try{const sb=AQ.sb();await sb.rpc('morrow_join_room',{p_room:room,p_name:(AQ.hooks.liveMe&&AQ.hooks.liveMe().name)||''});const {error}=await sb.rpc('morrow_rec_join',{p_rec:id,p_room:room});return !error}catch{return false}
}
// upload the finished recording; returns true when it is saved in the cloud
export async function uploadRec(AQ,rec,room){
  if(!rec||!isRecId(rec.id)||!room||!signedIn(AQ))return false;
  const sb=AQ.sb(),path=room+'/'+rec.id;
  try{
    await joinRec(AQ,rec.id,room);
    const up=await sb.storage.from('recordings').upload(path,rec.blob,{contentType:rec.type,upsert:false});
    if(up.error)return false;
    const ins=await sb.from('morrow_recordings').insert({id:rec.id,room,title:rec.title,at:new Date(rec.at).toISOString(),dur:rec.dur,size:rec.size,mime:rec.type,path,private:!!rec.private});
    if(ins.error){try{await sb.storage.from('recordings').remove([path])}catch{}return false}
    return true;
  }catch{return false}
}
// switch a recording between only-me and shared with the meeting (only the person who recorded it can)
export async function setRecPrivate(AQ,id,priv){
  if(!isRecId(id)||!signedIn(AQ))return false;
  try{const {data,error}=await AQ.sb().rpc('morrow_rec_set_private',{p_rec:id,p_private:!!priv});return !error&&data===true}catch{return false}
}
