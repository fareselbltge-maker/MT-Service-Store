const productsGrid=document.getElementById("productsGrid");
const searchInput=document.getElementById("productSearch");
const filters=document.getElementById("productFilters");
let allProducts=[],activeCategory="all";
const safeText=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const renderPrice=value=>safeText(value).replace(/&lt;(a?):([A-Za-z0-9_]+):(\d+)&gt;/g,(_,animated,name,id)=>'<img class="discord-price-emoji" src="https://cdn.discordapp.com/emojis/'+id+'.'+(animated?"gif":"png")+'" alt=":'+name+'" title=":'+name+'">');
function renderProducts(){
 if(!productsGrid)return;
 const term=(searchInput?.value||"").trim().toLowerCase();
 const list=allProducts.filter(p=>(activeCategory==="all"||p.category===activeCategory)&&[p.name,p.description,p.categoryName].join(" ").toLowerCase().includes(term));
 if(!list.length){productsGrid.innerHTML='<div class="products-state">مفيش منتجات في القسم ده حاليًا.</div>';return;}
 productsGrid.innerHTML=list.map(p=>'<article class="product-card"><div class="product-art">'+(p.image?'<img src="'+safeText(p.image)+'" alt="" loading="lazy">':'<img src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85" alt="صورة المنتج" loading="lazy">')+'<span class="product-category">'+safeText(p.categoryName)+'</span></div><div class="product-info"><h3>'+safeText(p.name)+'</h3><p>'+safeText(p.description||"للاستفسار عن التفاصيل تواصل معنا على Discord.")+'</p><div class="product-bottom"><strong class="product-price '+(p.price?"":"missing")+'">'+(p.price?renderPrice(p.price):"السعر عبر Discord")+'</strong><a class="product-order" href="'+safeText(p.discordUrl||"https://discord.gg/j4zBP8hcqX")+'" target="_blank" rel="noopener noreferrer">عرض التفاصيل ↗</a></div></div></article>').join("");
}
async function loadProducts(){
 try{
  const response=await fetch("/api/products");if(!response.ok)throw new Error("تعذر قراءة قنوات المنتجات");
  const data=await response.json();allProducts=Array.isArray(data.products)?data.products:[];
  const updated=document.getElementById("productsUpdated");
  if(updated)updated.textContent="متصل بـ Discord · آخر تحديث "+new Date(data.fetchedAt||Date.now()).toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"});
  renderProducts();
 }catch(error){productsGrid.innerHTML='<div class="products-state">تعذر تحميل المنتجات من Discord. تأكد أن البوت يقدر يشوف قنوات المنتجات.</div>';}
}
if(searchInput)searchInput.addEventListener("input",renderProducts);
if(filters)filters.addEventListener("click",event=>{const button=event.target.closest("[data-category]");if(!button)return;activeCategory=button.dataset.category;filters.querySelectorAll(".filter-chip").forEach(x=>x.classList.toggle("active",x===button));renderProducts();});
loadProducts();setInterval(loadProducts,60000);