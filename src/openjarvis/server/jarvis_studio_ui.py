"""Markup, styles and browser controls for the two personal studios."""

BUILDER = """
<h2>Website studio</h2>
<p>Describe your business, the look you want and any real prices. Jarvis will label sample rates.</p>
<label for="brief">Website brief</label>
<textarea id="brief" rows="5" maxlength="3000" placeholder="A modern golf academy. Putting lessons from $45, private coaching at $95 and a page about our approach."></textarea>
<label for="sitePhotos">Your photos (optional, first one goes on the cover)</label>
<input id="sitePhotos" type="file" accept="image/*" multiple>
<small>Choose up to five photos. Jarvis fills the remaining spaces with stock photography. Photos stay out of the AI prompt.</small>
<button id="buildSite" class="primary">Build website</button>
<p id="buildStatus" role="status">Your private ChatGPT preview lasts 24 hours.</p>
<div id="siteLinks" hidden>
<a id="previewLink" class="openSite" target="_blank" rel="noopener noreferrer">Open website</a>
<div class="actions"><a id="backupLink" target="_blank" rel="noopener noreferrer">Preview in Jarvis</a><a id="downloadLink" download>Download ZIP</a></div>
</div>
<details id="recent"><summary>Recent designs</summary><div id="designs"></div></details>
"""

POST = """
<h2>Post now</h2>
<label for="video">Video · MP4 or MOV up to 45 MB</label>
<input type="file" id="video" accept="video/mp4,video/quicktime,.mp4,.mov">
<video id="clipPreview" playsinline controls preload="metadata" hidden></video>
<label for="episode">Episode number for voice commands (optional)</label>
<input type="number" inputmode="numeric" id="episode" placeholder="3" min="1" max="9999" step="1">
<label for="topic">What happens in the clip?</label>
<input id="topic" maxlength="500" placeholder="Birdie misses a three-foot putt">
<button id="generateCaption">Generate title &amp; caption</button>
<label for="postTitle">Title</label>
<input id="postTitle" maxlength="100" placeholder="Episode 3 · The comeback">
<label for="caption">Instagram caption &amp; YouTube description</label>
<textarea id="caption" rows="4" maxlength="2200" placeholder="Add your caption and hashtags"></textarea>
<div class="actions">
<button id="saveDraft">Export text</button><button id="copyCaption">Copy caption</button>
</div>"""

SAVE = """
<button id="publishDirect" class="primary">Review &amp; post now</button>
<small>Windsor sends the video to your selected accounts after you approve.</small>
<p id="actionStatus" role="status"></p>
<hr>
<h3>Save for later</h3>
<p>Keep the video and caption together. Set a time for automatic posting or leave it blank to post on command.</p>
<label for="sendAt" id="timeZone">Send time</label><input id="sendAt" type="datetime-local">
<fieldset><label><input id="allowVoice" type="checkbox"> Allow voice posting for this episode</label>
<small>While Jarvis is unlocked on a call, a matching voice command can post this approved video immediately without another tap. Leave off for a final review.</small></fieldset>
<button id="savePost">Save to Scheduled</button>
<p id="saveStatus" role="status"></p><small>The queue stores up to 800 MB. Remove old videos from Scheduled to free space.</small>
<hr>
"""

QUEUE = """
<div id="scheduledPane" hidden>
<div class="queueTop"><h2>Scheduled</h2><button id="reloadPosts">Refresh</button></div>
<small id="clockZone"></small>
<p id="queueStatus" role="status"></p>
<div id="postList"></div>
</div>"""

CSS = """
[hidden]{display:none!important}
#dock{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
#dock button{font-size:14px;padding:6px 1px}
#buildPanel label,#v3Panel label,#buildPanel small,#v3Panel small{font-size:14px;color:#b2cedd}
#postPane label,#buildPanel label{margin-top:12px}
#postPane fieldset label{margin-top:6px}
#v3Panel fieldset{min-width:0}
#v3Panel input[type=checkbox]{height:18px;width:18px;vertical-align:middle;accent-color:#87ddf9}
#postPane h3,#scheduledPane h3{margin:0 0 6px}
#v3Panel p,#buildPanel p{font-size:15px;line-height:1.55;color:#c2dce7;overflow-wrap:anywhere}
#v3Panel p:empty{margin:0}
#v3Panel #actionStatus,#v3Panel #saveStatus,#v3Panel #queueStatus,#buildPanel #buildStatus{color:#99ebff}
#v3Panel video{width:100%;max-height:360px;border-radius:12px;background:#020508;margin:.6rem 0}
#v3Panel input,#buildPanel input{max-width:100%;min-width:0}
#v3Panel input[type=datetime-local]{appearance:none}
#v3Panel input[type=file],#buildPanel input[type=file]{font-size:14px}
#v3Panel .actions,#buildPanel .actions{flex-wrap:wrap;gap:12px}
#buildPanel .actions{justify-content:space-between}
#v3Panel .actions button{font-size:14px;min-width:105px}
#buildSite{margin-top:16px}
#buildPanel a{font-size:15px}
#buildPanel .openSite{display:block;text-align:center;text-decoration:none;background:#a0efde;color:#032328;font-weight:700;padding:13px;border-radius:10px}
#scheduledPane .queueTop{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
#scheduledPane .queueTop h2{margin:0}
#reloadPosts{font-size:14px;width:auto;min-height:40px}
#postList article,#designs article{border-top:1px solid #274659;margin-top:16px;padding-top:20px;overflow-wrap:anywhere}
#postList .stage{color:#9decd9;text-transform:uppercase;letter-spacing:.08em;font-size:13px;font-weight:650;margin:0 0 10px}
#postList .warn{color:#ffbf90}
#postList .caption{white-space:pre-wrap}
#postList summary,#recent summary{color:#9ce6fc;cursor:pointer;padding:12px 0}
#postList .remove{border:0;background:none;color:#ffb7ac;min-height:40px;font-size:14px}
#v3Panel :is(input,button,textarea,select):focus-visible,#buildPanel :focus-visible{outline:2px solid #90f5ff;outline-offset:2px}
"""


JS = r"""
let mediaURL='',queueLoad=0,designLoad=0,saveBusy=false;
const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'local time';
$('timeZone').textContent='Send time · '+zone;
$('clockZone').textContent='Times shown in '+zone+'. Automatic posts run on your server.';
const when=stamp=>new Date(stamp*1000).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
const destinations=p=>p.platforms.map(c=>c==='youtube'?'YouTube ('+p.privacy+')':'Instagram Reels (public)').join(' + ');
const api=async(path,data={})=>(await request(path,JSON.stringify(data))).json();
function el(tag,text,cls){
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  if(cls)n.className=cls;
  return n;
}
function clearStudio(){
  queueLoad++;designLoad++;
  for(const id of ['episode','sendAt','sitePhotos','video','postTitle','caption','topic','brief'])$(id).value='';
  for(const id of ['allowVoice','ig','yt','aiGenerated'])$(id).checked=false;
  $('audience').value='';$('privacy').value='private';
  ['postList','designs','actionStatus','saveStatus','queueStatus','buildStatus'].forEach(id=>$(id).replaceChildren());
  $('backupLink').removeAttribute('href');
  previewClip();
}
function previewClip(){
  const file=$('video').files[0],player=$('clipPreview');
  if(mediaURL)URL.revokeObjectURL(mediaURL);
  mediaURL='';player.removeAttribute('src');player.hidden=!file;
  if(file){mediaURL=URL.createObjectURL(file);player.src=mediaURL;}
  player.load();
}
$('video').onchange=previewClip;
$('sendAt').oninput=()=>{$('savePost').textContent=$('sendAt').value?'Review & schedule':'Save to Scheduled';};
async function photoData(file){
  const img=new Image(),url=URL.createObjectURL(file);
  try{
    img.src=url;await img.decode();
    const canvas=document.createElement('canvas');
    for(const max of [1440,1024,800]){
      const s=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*s));canvas.height=Math.max(1,Math.round(img.naturalHeight*s));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      const raw=canvas.toDataURL('image/jpeg',.79).split(',')[1];
      if(raw.length<=720000)return raw;
    }
  }finally{URL.revokeObjectURL(url);}
  throw Error('Choose a smaller photo.');
}
async function loadDesigns(){
  const turn=++designLoad;
  try{
    const list=await api('designs');
    if(turn!==designLoad||$('dock').hidden)return;
    $('designs').replaceChildren();
    if(!list.length)$('designs').textContent='Build your first site to see it here.';
    for(const d of list){
      const item=el('article'),links=el('div',undefined,'actions');
      item.append(el('strong',d.title),el('small','Expires '+when(d.expiry)));
      for(const [label,url] of [['Open website',d.preview],['Backup',d.local],['ZIP',d.download]]){
        const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
      }
      item.append(links);$('designs').append(item);
    }
  }catch(e){$('designs').textContent=e.message;}
}
async function makeSite(brief,includePhotos=false){
  if($('buildSite').disabled)return {error:'Already building a site.'};
  $('brief').value=brief;showTab('build');$('buildSite').disabled=true;
  $('buildStatus').textContent='Designing your pages…';$('siteLinks').hidden=true;
  try{
    const photos=[],files=includePhotos?[...$('sitePhotos').files]:[];
    if(files.length>5)throw Error('Choose a maximum of five photos.');
    for(const f of files)photos.push(await photoData(f));
    const j=await api('build',{brief,photos});
    if($('dock').hidden)return {status:'locked'};
    $('previewLink').href=j.preview;$('backupLink').href=j.local;$('downloadLink').href=j.download;
    $('siteLinks').hidden=false;$('buildStatus').textContent=j.note;
    loadDesigns();return {status:j.status,note:j.note};
  }catch(e){$('buildStatus').textContent=e.message;return {error:e.message};}
  finally{$('buildSite').disabled=false;}
}
$('buildSite').onclick=()=>makeSite($('brief').value.trim(),true);
function confirmPost(p,action){
  const lines=[action,p.title,destinations(p)];
  if(p.episode)lines.push('Episode '+p.episode);
  if(p.platforms.includes('youtube'))lines.push(p.made_for_kids?'Made for kids':'Not made for kids');
  if(p.platforms.includes('instagram'))lines.push(p.ai_generated?'AI label on':'AI label off');
  if(p.voice)lines.push('A matching voice command can post immediately.');
  return confirm(lines.join('\n')+'\n\n'+p.caption);
}
function readDue(input){
  if(!input.value)return null;
  const stamp=new Date(input.value).getTime();
  if(!Number.isFinite(stamp)||stamp<=Date.now())throw Error('Choose a future date and time.');
  return Math.floor(stamp/1000);
}
$('savePost').onclick=async()=>{
  if(saveBusy)return;
  const status=$('saveStatus'),file=$('video').files[0],p={
    title:$('postTitle').value.trim(),caption:$('caption').value,
    episode:$('episode').value?Number($('episode').value):null,
    privacy:$('privacy').value,made_for_kids:$('audience').value==='yes',
    ai_generated:$('aiGenerated').checked,voice:$('allowVoice').checked,
    platforms:[$('ig').checked?'instagram':'',$('yt').checked?'youtube':''].filter(Boolean)
  };
  try{
    if(!file||file.size>45*1024*1024||!p.title||!p.platforms.length)throw Error('Select a video up to 45 MB, a title and at least one destination.');
    if($('yt').checked&&!$('audience').value)throw Error('Choose the YouTube audience.');
    if(p.voice&&!p.episode)throw Error('Enter an episode number for voice posting.');
    p.due=readDue($('sendAt'));
    if(p.due||p.voice){
      if(!confirmPost(p,(p.due?'Automatically post at '+when(p.due)+' '+zone:'Save for immediate posting by voice')+'?'))return;
      p.confirm=true;
    }
    saveBusy=true;$('savePost').disabled=true;$('publishDirect').disabled=true;
    status.textContent='Saving the video and caption to your private queue…';
    const json=new TextEncoder().encode(JSON.stringify(p)),size=new DataView(new ArrayBuffer(4));
    size.setUint32(0,json.length);
    const type=file.type==='video/quicktime'||/\.mov$/i.test(file.name)?'video/quicktime':'video/mp4';
    await request('studio/save',new Blob([size.buffer,json,file]),type);
    if($('dock').hidden)return;
    for(const id of ['video','topic','caption','episode','postTitle','sendAt'])$(id).value='';
    $('allowVoice').checked=false;$('sendAt').oninput();previewClip();
    $('actionStatus').textContent='';status.textContent='';
    showTab('scheduled');$('queueStatus').textContent=p.due?'Scheduled for '+when(p.due)+'.':'Saved. No posting time set.';
  }catch(e){status.textContent=e.message;}
  finally{saveBusy=false;$('publishDirect').disabled=false;$('savePost').disabled=false;}
};
const states={ready:'Ready',scheduled:'Scheduled',sending:'Sending…',submitted:'Accepted by provider',check:'Check your accounts'};
function report(p){
  return Object.entries(p.results||{}).map(([ch,x])=>ch+' · '+(typeof x==='string'?x:x.note)).join('\n');
}
function actionButton(label,fn,cls=''){
  const button=el('button',label,cls);
  button.onclick=async()=>{
    button.disabled=true;
    try{await fn();}catch(e){$('queueStatus').textContent=e.message;await loadQueue();}
    finally{button.disabled=false;}
  };
  return button;
}
async function changePost(p,action,extra={}){
  const result=await api('studio/'+p.id,{action,revision:p.revision,...extra});
  $('queueStatus').textContent=action==='remove'?'Removed from Jarvis.':action==='edit'?'Saved. Schedule and voice approval cleared.':states[result.state]+(result.due?' · '+when(result.due):'');
  await loadQueue();
  return result;
}
async function postSaved(p,voice=false){
  if(!voice&&!confirmPost(p,'Post this saved video now? This replaces any scheduled time.'))return;
  $('queueStatus').textContent='Submitting '+p.title+'…';
  const result=await changePost(p,'post',voice?{voice:true,episode:p.episode,platforms:p.platforms}:{confirm:true});
  return {status:result.state,results:result.results,note:'Only report accepted destinations. Final visibility depends on processing. Do not repeat this action.'};
}
async function voicePost(args,id){
  const items=await api('studio');
  if(id!==generation||$('dock').hidden)return {error:'Call ended.'};
  const p=items.find(x=>x.episode===args.episode&&['ready','scheduled'].includes(x.state));
  if(!p||!Number.isInteger(args.episode))return {error:'No saved episode with that number is ready. No action taken.'};
  if(!Array.isArray(args.platforms)||JSON.stringify([...args.platforms].sort())!==JSON.stringify([...p.platforms].sort()))
    return {error:'The destinations must exactly match the saved episode. No action taken. Ask the user to check Scheduled.'};
  showTab('scheduled');
  if(!p.voice)return {status:'review_required',note:'Voice permission was not enabled. Nothing sent. Tap Post now on this episode in Scheduled.'};
  return await postSaved(p,true);
}
function renderPost(p){
  const item=el('article'),title=(p.episode?'Episode '+p.episode+' · ':'')+p.title;
  item.append(el('p',states[p.state]+(p.due?' · '+when(p.due):''),'stage'+(p.state==='check'?' warn':'')),el('h3',title),
      el('small',destinations(p)),el('small',Math.ceil(p.bytes/1048576)+' MB'+(p.voice&&['ready','scheduled'].includes(p.state)?' · Voice enabled':'')));
  if(p.caption)item.append(el('p',p.caption,'caption'));
  if(report(p))item.append(el('p',report(p),'caption'));
  const preview=el('details'),video=el('video');
  preview.append(el('summary','Preview video'),video);
  video.playsInline=true;video.controls=true;video.preload='none';
  preview.ontoggle=()=>{if(preview.open)video.src='/dashboard/jarvis/studio/'+p.id+'/video';else video.pause();};
  item.append(preview);
  if(['ready','scheduled'].includes(p.state)){
    const row=el('div',undefined,'actions');
    row.append(actionButton('Post now',()=>postSaved(p),'primary'));
    if(p.due)row.append(actionButton('Cancel timer',()=>changePost(p,'cancel')));
    item.append(row);
    const edit=el('details'),time=el('input'),titleField=el('input'),caption=el('textarea');
    time.type='datetime-local';time.setAttribute('aria-label','New local posting time');
    titleField.value=p.title;titleField.maxLength=100;titleField.setAttribute('aria-label','Saved title');
    caption.value=p.caption;caption.rows=4;caption.maxLength=2200;caption.setAttribute('aria-label','Saved caption');
    edit.append(el('summary','Schedule or edit'),el('small','New time · '+zone),time,actionButton('Set time',async()=>{
      const due=readDue(time);
      if(!due)throw Error('Select a date and time.');
      if(titleField.value!==p.title||caption.value!==p.caption)throw Error('Save your text changes before scheduling.');
      if(confirmPost(p,'Automatically post at '+when(due)+' '+zone+'?'))await changePost(p,'schedule',{due,confirm:true});
    }),el('hr'),titleField,caption,actionButton('Save text',async()=>{
      if(confirm('Save the edited text? This clears any scheduled time and voice approval.'))await changePost(p,'edit',{title:titleField.value.trim(),caption:caption.value});
    }));
    if(p.episode){
      const v=actionButton(p.voice?'Disable voice posting':'Enable voice posting',async()=>{
        if(!p.voice&&!confirmPost({...p,voice:true},'Allow immediate posting by voice for this episode?'))return;
        await changePost(p,'voice',{enabled:!p.voice,confirm:true});
      },'quiet');
      edit.append(v);
    }
    item.append(edit);
  }
  if(p.state!=='sending')item.append(actionButton('Remove from Jarvis',async()=>{
    if(confirm('Remove this video and cancel any timer? Existing posts on your channels will stay up.'))await changePost(p,'remove');
  },'remove'));
  return item;
}
let queueVersion='';
async function loadQueue(poll=false){
  const turn=++queueLoad;
  try{
    const list=await api('studio');
    if(turn!==queueLoad||$('dock').hidden)return;
    const version=list.map(x=>x.id+':'+x.revision).join(',');
    if(poll&&version===queueVersion)return;
    if(poll&&$('postList').querySelector('details[open]'))return;
    queueVersion=version;
    $('postList').replaceChildren(...list.map(renderPost));
    if(!list.length){
      $('postList').append(el('p','Your queue is empty. Add a video and caption in Post now, then choose Save to Scheduled.'),
        actionButton('Add a video',()=>showTab('publish'),'primary'));
    }
  }catch(e){$('queueStatus').textContent=e.message;}
}
$('reloadPosts').onclick=()=>{$('queueStatus').textContent='';loadQueue();};
setInterval(()=>{if(!document.hidden&&!$('dock').hidden&&!$('scheduledPane').hidden)loadQueue(true);},15000);
"""
