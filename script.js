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
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(element => revealObserver.observe(element));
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
    host.innerHTML=sellers.map(seller=>'<article class="seller-card"><img class="seller-avatar" src="'+escapeHtml(seller.avatar)+'" alt="" loading="lazy"><h3>'+escapeHtml(seller.username)+'</h3><span class="seller-tag">MT Seller</span><p>بائع معتمد في مجتمع MT Service</p><a class="seller-profile-link" href="seller.html?id='+encodeURIComponent(seller.id)+'">عرض الملف الشخصي ↗</a></article>').join("");
  }catch(error){host.innerHTML='<div class="review-empty">تعذر تحميل قائمة البائعين. تأكد من إعداد Discord Bot على الموقع.</div>';}
}
async function loadSellerProfile(){
  const host=document.getElementById("sellerProfile");
  if(!host)return;
  const sellerId=new URLSearchParams(window.location.search).get("id");
  if(!sellerId){host.innerHTML='<div class="profile-state">رابط الملف الشخصي غير مكتمل. <a href="sellers.html">ارجع لقائمة البائعين</a>.</div>';return;}
  try{
    const response=await fetch("/api/sellers");
    if(!response.ok)throw new Error("seller list unavailable");
    const sellers=await response.json();
    const seller=Array.isArray(sellers)?sellers.find(item=>String(item.id)===sellerId):null;
    if(!seller){host.innerHTML='<div class="profile-state">البائع ده مش موجود في القائمة حاليًا. <a href="sellers.html">شوف كل البائعين</a>.</div>';return;}
    document.title= seller.username+" | MT Service Store";
    host.innerHTML='<article class="seller-profile-card"><div class="profile-aura"></div><div class="profile-avatar-ring"><img class="profile-avatar" src="'+escapeHtml(seller.avatar)+'" alt="" loading="lazy"></div><span class="seller-tag profile-verified">✓ بائع معتمد · MT Seller</span><h1>'+escapeHtml(seller.username)+'</h1><p class="profile-handle">@'+escapeHtml(seller.discordUsername||seller.username)+'</p><div class="profile-divider"></div><p class="profile-description">عضو معتمد ضمن فريق البائعين في مجتمع MT Service. تواصل مع فريقنا عبر Discord للاستفسار عن الخدمات والطلبات.</p><div class="profile-actions"><a class="btn btn-primary" href="https://discord.gg/j4zBP8hcqX" target="_blank" rel="noopener noreferrer">تواصل عبر Discord ↗</a><a class="btn btn-outline" href="sellers.html">كل البائعين</a></div></article>';
  }catch(error){host.innerHTML='<div class="profile-state">تعذر تحميل الملف الشخصي حاليًا. تأكد من إعداد Discord Bot ثم حاول مرة أخرى.</div>';}
}
loadDiscordReviews();
loadDiscordSellers();
loadSellerProfile();

/* Pause the review marquee whenever the pointer is over it, then resume on exit. */
const reviewTicker = document.getElementById("reviewTicker");
if (reviewTicker) {
  reviewTicker.addEventListener("pointerenter", () => {
    const track = reviewTicker.querySelector(".review-ticker-track");
    if (track) track.style.animationPlayState = "paused";
  });
  reviewTicker.addEventListener("pointerleave", () => {
    const track = reviewTicker.querySelector(".review-ticker-track");
    if (track) track.style.animationPlayState = "running";
  });
  reviewTicker.addEventListener("focusin", () => {
    const track = reviewTicker.querySelector(".review-ticker-track");
    if (track) track.style.animationPlayState = "paused";
  });
  reviewTicker.addEventListener("focusout", () => {
    const track = reviewTicker.querySelector(".review-ticker-track");
    if (track) track.style.animationPlayState = "running";
  });
}
