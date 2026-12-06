"use strict";
/* ---------- meeting summaries in the notes: update the existing one instead of adding a second copy ---------- */
(function(){
  var HEAD=/^\s*(meeting (notes|summary|recap)|call summary)\b.*$/i;
  var PART=/^\s*([-•*▸]|\d+[.)]\s|(people|summary|decisions|action items|actions|still open|open questions|blockers|what we talked about|key points|next steps|in detail)\b)/i;
  // find [start,end) of every summary block: a summary heading line, then its lines until a blank line that is followed by ordinary text
  function blocks(lines){
    var out=[],i=0;
    while(i<lines.length){
      if(!HEAD.test(lines[i])){i++;continue}
      var s=i,j=i+1;
      while(j<lines.length){
        if(HEAD.test(lines[j]))break;
        if(!lines[j].trim()){var k=j+1;while(k<lines.length&&!lines[k].trim())k++;if(k>=lines.length||!PART.test(lines[k])){break}}
        j++;
      }
      out.push([s,j]);i=j;
    }
    return out;
  }
  // put text into the notes: replace the first summary block (and drop any extra copies), or add it at the end
  window.mwPutSummary=function(text){
    var ta=$('#notes');if(!ta)return false;
    var v0=(ta.value||'').replace(/([^\n])((meeting (notes|summary|recap)|call summary) · )/gi,'$1\n\n$2'); // copies glued onto the end of a line
    var lines=v0.split('\n'),bl=blocks(lines),nt=String(text||'').trim().split('\n');
    if(bl.length){
      for(var b=bl.length-1;b>=1;b--){var x=bl[b];var e=x[1];while(e<lines.length&&!lines[e].trim())e++;lines.splice(x[0],e-x[0])}
      var f=bl[0];lines.splice(f[0],f[1]-f[0],...nt);
    }else{
      var cur=ta.value||'';ta.value=cur+(cur.trim()?(/\n$/.test(cur)?'\n':'\n\n'):'')+nt.join('\n');
      ta.dispatchEvent(new Event('input',{bubbles:true}));return 'added';
    }
    ta.value=lines.join('\n').replace(/\n{3,}/g,'\n\n');ta.dispatchEvent(new Event('input',{bubbles:true}));return 'updated';
  };
  window.mwLooksLikeSummary=function(text){return HEAD.test(String(text||'').split('\n')[0]||'')||/^\s*summary\b/i.test(String(text||'').split('\n')[0]||'')};
})();
