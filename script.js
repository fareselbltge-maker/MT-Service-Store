/* MT premium preloader */
(()=>{const loader=document.getElementById("mtLoader");if(!loader)return;let closed=false;const close=()=>{if(closed)return;closed=true;loader.classList.add("is-hidden");document.body.classList.remove("mt-loading");setTimeout(()=>loader.remove(),750);};window.addEventListener("load",()=>setTimeout(close,1100),{once:true});setTimeout(close,5000);})();
const DISCORD_INVITE_URL = "https://discord.gg/j4zBP8hcqX";
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });
  navLinks.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }));
}
document.querySelectorAll(".discord-link, .order-link").forEach(link => {
  link.href = DISCORD_INVITE_URL;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
});
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();
/* Reliable homepage scroll reveal */
const revealElements = document.querySelectorAll("main > section.scroll-reveal");
if ("IntersectionObserver" in window) {
  const pageRevealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
      } else {
        entry.target.classList.remove("visible");
      }
    });
  }, { threshold: 0.06, rootMargin: "0px 0px -45px 0px" });
  revealElements.forEach(element => pageRevealObserver.observe(element));
} else {
  revealElements.forEach(element => element.classList.add("visible"));
}
document.querySelectorAll("main .reveal").forEach(element => element.classList.add("visible"));
const verifiedBadge = () => '<span class="verified-badge" title="تم التحقق من رتبة البائع في Discord"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.2 9.8 2l2-.1.8 1.8 1.5 1.2-.5 2 .5 2-1.5 1.2-.8 1.8-2-.1L8 14.8l-1.8-.9-2 .1-.8-1.8L1.9 11l.5-2-.5-2 1.5-1.2.8-1.8 2 .1L8 1.2Z" fill="currentColor"/><path d="m4.8 8.1 2.1 2.1 4.3-4.4" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg> بائع موثّق</span>';
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
async function loadDiscordReviews(){
  const host=document.getElementById("reviewTicker");
  if(!host)return;
  try{
    const response=await fetch("/api/reviews");
    if(!response.ok)throw new Error("reviews unavailable");
    const reviews=await response.json();
    if(!Array.isArray(reviews)||!reviews.length){host.innerHTML='<div class="review-empty">لسه مفيش تقييمات منشورة. كن أول من يشارك رأيه على Discord.</div>';return;}
    const cards=reviews.map(item=>`<article class="discord-review"><div class="discord-review-top"><img class="discord-review-avatar" src="${escapeHtml(item.avatar)}" alt="" loading="lazy"><div class="discord-review-user">${escapeHtml(item.username)}<small class="discord-review-date">${escapeHtml(item.date)}</small></div><span class="discord-review-stars">DISCORD</span></div><p class="discord-review-message">${escapeHtml(item.message)}</p></article>`).join("");
    host.innerHTML='<div class="review-ticker-track">'+cards+cards+'</div>';
    const track=host.querySelector(".review-ticker-track");
    track.style.setProperty("--review-duration",Math.max(24,reviews.length*7)+"s");
  }catch(error){host.innerHTML='<div class="review-empty">تعذر تحميل التقييمات حاليًا. تأكد من إعداد Discord Bot على الموقع.</div>';}
}
async function loadDiscordSellers(){
  const host=document.getElementById("sellerGrid");
  if(!host)return;
  try{
    const response=await fetch("/api/sellers");
    if(!response.ok)throw new Error("sellers unavailable");
    const sellers=await response.json();
    if(!Array.isArray(sellers)||!sellers.length){host.innerHTML='<div class="review-empty">لم يتم العثور على أعضاء برتبة البائع حتى الآن.</div>';return;}
    host.innerHTML=sellers.map(seller=>'<article class="seller-card"><img class="seller-avatar" src="'+escapeHtml(seller.avatar)+'" alt="" loading="lazy"><div class="seller-name-row"><h3>'+escapeHtml(seller.username)+'</h3>'+(seller.verified?verifiedBadge():'')+'</div><p>بائع معتمد في مجتمع MT Service</p><a class="seller-profile-link" href="seller.html?id='+encodeURIComponent(seller.id)+'">عرض الملف الشخصي ↗</a></article>').join("");
  }catch(error){host.innerHTML='<div class="review-empty">تعذر تحميل قائمة البائعين. تأكد من إعداد Discord Bot على الموقع.</div>';}
}
async function loadSellerProfile(){
 const host=document.getElementById("sellerProfile");if(!host)return;
 const id=new URLSearchParams(location.search).get("id");
 if(!id){host.innerHTML='<div class="profile-state">رابط الملف الشخصي غير مكتمل. <a href="sellers.html">كل البائعين</a></div>';return;}
 try{
  const response=await fetch("/api/sellers");if(!response.ok)throw Error("sellers unavailable");
  const sellers=await response.json(),seller=Array.isArray(sellers)?sellers.find(x=>String(x.id)===id):null;
  if(!seller){host.innerHTML='<div class="profile-state">البائع غير موجود حاليًا. <a href="sellers.html">كل البائعين</a></div>';return;}
  document.title=seller.username+" | MT Service Store";
  host.innerHTML=`<section class="seller-dashboard">
   <div class="seller-dashboard-top"><div><span class="dashboard-kicker">MT SERVICE STORE / SELLER INSIGHTS</span><h1>لوحة أداء البائع</h1><p>ملخص نشاط البائع وتفاعله داخل مجتمع MT Service.</p></div><a class="dashboard-back" href="sellers.html">كل البائعين ←</a></div>
   <section class="seller-identity-panel"><div class="seller-identity-main"><img src="${escapeHtml(seller.avatar)}" class="dashboard-avatar" alt=""><div>${seller.verified?verifiedBadge():'<span class="seller-tag">MT Seller</span>'}<h2>${escapeHtml(seller.username)}</h2><p>@${escapeHtml(seller.discordUsername||seller.username)}</p></div></div><a class="btn btn-primary" href="${DISCORD_INVITE_URL}" target="_blank" rel="noopener noreferrer">تواصل عبر Discord ↗</a></section>
   <div class="dashboard-section-title"><div><h2>ملخص الأداء</h2><p>الأرقام الفعلية المسجلة من Discord.</p></div><span class="dashboard-period">من بداية التتبع</span></div>
   <section class="seller-metric-grid">
    <article class="seller-metric"><span class="metric-icon">✉</span><p>رسائل السيرفر</p><strong data-stat="serverMessages">—</strong><small>رسائل مسجلة للبائع</small></article>
    <article class="seller-metric"><span class="metric-icon">▤</span><p>رسائل التذاكر</p><strong data-stat="ticketMessages">—</strong><small>داخل قنوات التذاكر</small></article>
    <article class="seller-metric"><span class="metric-icon">✓</span><p>التذاكر المكتملة</p><strong data-stat="completedTickets">—</strong><small>تذاكر تم إغلاقها</small></article>
    <article class="seller-metric"><span class="metric-icon">★</span><p>مستوى البائع</p><strong class="metric-level" data-stat="level">قيد التحديد</strong><small data-stat="rank">سيظهر الترتيب بعد بدء التتبع</small></article>
   </section>
   <section class="seller-dashboard-lower"><article class="dashboard-chart-panel"><div class="dashboard-panel-heading"><div><h3>نشاط البائع</h3><p>تطور الرسائل المسجلة بمرور الوقت</p></div><span class="chart-legend"><i></i> النشاط</span></div><div class="activity-chart" id="sellerActivityChart"><div class="chart-empty"><span>◷</span><b>لا توجد بيانات نشاط حتى الآن</b><small>سيظهر الرسم بعد ربط متتبع Discord.</small></div></div></article>
   <article class="dashboard-status-panel"><h3>حالة التتبع</h3><div class="tracking-status"><span class="tracking-status-dot"></span><b id="trackingStatus">لم يبدأ تسجيل النشاط بعد</b></div><p id="trackingMessage">لن نعرض أرقامًا تقديرية. الإحصائيات ستظهر بعد تشغيل بوت التتبع وربطه بقاعدة بيانات دائمة.</p><div class="seller-level-note"><b>كيف يتم تحديد المستوى؟</b><span>حسب نشاط البائع الحقيقي في السيرفر والتذاكر، مع استبعاد رسائل البوتات والرسائل المكررة.</span></div></article></section>
   <div class="dashboard-footer-note">يتم تحديث الإحصائيات عند توصيل نظام تسجيل نشاط Discord.</div></section>`;
  loadSellerActivity(id);
 }catch(error){host.innerHTML='<div class="profile-state">تعذر تحميل الملف الشخصي حاليًا. تأكد من إعداد Discord Bot.</div>';}
}
async function loadSellerActivity(id){
 const status=document.getElementById("trackingStatus"),message=document.getElementById("trackingMessage");
 try{
  const r=await fetch("/api/seller-stats?id="+encodeURIComponent(id));if(!r.ok)throw Error("not configured");
  const data=await r.json();if(data.tracking!==true)throw Error("not configured");
  for(const key of ["serverMessages","ticketMessages","completedTickets","level","rank"]){const el=document.querySelector('[data-stat="'+key+'"]');if(el&&data[key]!=null)el.textContent=typeof data[key]==="number"?data[key].toLocaleString("en-US"):data[key];}
  if(status)status.textContent="نظام التتبع يعمل";if(message)message.textContent="يتم عرض البيانات المسجلة فعليًا لهذا البائع.";
  if(Array.isArray(data.activityByDay))renderSellerActivityChart(data.activityByDay);
 }catch(e){if(status)status.textContent="لم يبدأ تسجيل النشاط بعد";if(message)message.textContent="لا توجد قاعدة بيانات نشاط متصلة حاليًا؛ لن يتم عرض أرقام وهمية.";}
}
function renderSellerActivityChart(points){
 const host=document.getElementById("sellerActivityChart");if(!host||!points.length)return;
 const values=points.map(p=>Math.max(0,Number(p.messages)||0)),max=Math.max(1,...values);
 const coords=values.map((v,i)=>({x:30+i*640/Math.max(1,values.length-1),y:170-v/max*130}));
 const path=coords.map((p,i)=>(i?"L":"M")+p.x+" "+p.y).join(" ");
 const dots=coords.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="4" fill="#c91f2d" stroke="#fff" stroke-width="2"/>').join("");
 host.innerHTML='<svg viewBox="0 0 700 210" role="img" aria-label="نشاط البائع خلال آخر سبعة أيام"><path d="M30 40H670 M30 105H670 M30 170H670" stroke="#e9edf2" stroke-width="1" stroke-dasharray="4 5" fill="none"/><path d="'+path+'" fill="none" stroke="#c91f2d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'+dots+'</svg><div class="chart-dates">'+points.map(p=>'<span>'+escapeHtml(p.label||"")+'</span>').join("")+'</div>';
}

loadDiscordReviews();
loadDiscordSellers();
loadSellerProfile();


/* Premium pointer spotlight — lightweight and disabled for touch/reduced motion */
if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches && window.matchMedia("(hover: hover) and (pointer: fine)").matches){
  const glowTargets=".service-card,.product-card,.delivery-card,.seller-card,.review-card";
  document.addEventListener("pointermove",event=>{
    const card=event.target.closest(glowTargets);
    if(!card)return;
    const rect=card.getBoundingClientRect();
    card.style.setProperty("--mt-x",(event.clientX-rect.left)+"px");
    card.style.setProperty("--mt-y",(event.clientY-rect.top)+"px");
  },{passive:true});
}
