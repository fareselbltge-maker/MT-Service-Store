const grid=document.getElementById("deliveriesGrid");
const count=document.getElementById("deliveryCount");
const updated=document.getElementById("deliveriesUpdated");
const escapeHTML=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function formatDate(value){return new Date(value).toLocaleString("ar-EG",{dateStyle:"medium",timeStyle:"short"});}
function renderDeliveries(items){
  count.textContent=items.length;
  if(!items.length){grid.innerHTML='<div class="deliveries-state">لسه مفيش تسليمات منشورة في القناة.</div>';return;}
  grid.innerHTML=items.map(item=>{
    const avatar=item.author.avatar?'<img class="delivery-avatar" src="'+escapeHTML(item.author.avatar)+'" alt="">':'<span class="delivery-avatar">MT</span>';
    const content=item.content?'<div class="delivery-content">'+escapeHTML(item.content)+'</div>':'';
    const images=item.images?.length?'<div class="delivery-images '+(item.images.length===1?'one':'')+'">'+item.images.map(url=>'<a href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer"><img src="'+escapeHTML(url)+'" alt="صورة التسليم" loading="lazy"></a>').join('')+'</div>':'';
    const files=item.attachments?.filter(file=>!file.contentType.startsWith("image/")).map(file=>'<a href="'+escapeHTML(file.url)+'" target="_blank" rel="noopener noreferrer">📎 '+escapeHTML(file.name)+'</a>').join('')||'';
    return '<article class="delivery-card"><div class="delivery-head">'+avatar+'<div class="delivery-author"><b>'+escapeHTML(item.author.name)+'</b><small>'+escapeHTML(formatDate(item.timestamp))+'</small></div><span class="delivery-badge">تم النشر</span></div>'+content+images+(files?'<div class="delivery-files">'+files+'</div>':'')+'<div class="delivery-footer"><span>'+(item.edited?'تم التعديل':'تسليم من Discord')+'</span><a href="'+escapeHTML(item.url)+'" target="_blank" rel="noopener noreferrer">عرض الرسالة ↗</a></div></article>';
  }).join('');
}
async function loadDeliveries(){
  const button=document.getElementById("refreshDeliveries");
  if(button)button.disabled=true;
  try{
    const response=await fetch("/api/deliveries");
    if(!response.ok)throw new Error("Discord feed unavailable");
    const data=await response.json();
    renderDeliveries(Array.isArray(data.deliveries)?data.deliveries:[]);
    updated.textContent="متصل بـ Discord · آخر تحديث "+new Date(data.fetchedAt||Date.now()).toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"});
  }catch(error){
    grid.innerHTML='<div class="deliveries-state">تعذر تحميل التسليمات. تأكد أن بوت Discord يقدر يشوف القناة ويقرأ سجل الرسائل.</div>';
    updated.textContent="تعذر الاتصال بـ Discord";
  }finally{if(button)button.disabled=false;}
}
document.getElementById("refreshDeliveries")?.addEventListener("click",loadDeliveries);
loadDeliveries();setInterval(loadDeliveries,45000);
