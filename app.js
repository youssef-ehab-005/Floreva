import {db} from './firebase.js';
import {collection,onSnapshot,query,orderBy} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

let products=[],activeCategory='all',searchTerm='';
let storefrontSections={featuredVisible:true,newArrivalsVisible:true};
const $=id=>document.getElementById(id);
let comingSoonOverlay=document.getElementById('florevaComingSoon');
function renderContactDetails(contact={}) {
 const phone=String(contact.phone||'').trim();
 const phone2=String(contact.phone2||'').trim();
 const phone3=String(contact.phone3||'').trim();
 const whatsapp=String(contact.whatsapp||'').trim().replace(/\D/g,'');
 const entries=[
  ['contactPhoneCard',phone,'contactPhoneValue','tel:'+phone.replace(/[^+\d]/g,'')],
  ['contactPhone2Card',phone2,'contactPhone2Value','tel:'+phone2.replace(/[^+\d]/g,'')],
  ['contactPhone3Card',phone3,'contactPhone3Value','tel:'+phone3.replace(/[^+\d]/g,'')],
  ['contactWhatsappCard',whatsapp,'','https://wa.me/'+whatsapp],
  ['contactInstagramCard',String(contact.instagram||'').trim(),'',''],
  ['contactFacebookCard',String(contact.facebook||'').trim(),'',''],
  ['contactTiktokCard',String(contact.tiktok||'').trim(),'','']
 ];
 entries.forEach(([id,value,textId,url])=>{
  const el=document.getElementById(id);if(!el)return;
  el.hidden=!value;
  if(value&&url)el.href=url;
  if(textId){const target=document.getElementById(textId);if(target)target.textContent=value;}
 });
 const cards=document.getElementById('contactCards');
 const hasContact=entries.some(([,value])=>!!value);
 if(cards)cards.hidden=!hasContact;
 const section=document.getElementById('contact');
 if(section)section.hidden=!hasContact;
}

function renderStoreStatus(value){
 const enabled=value==='coming-soon';
 document.body.classList.remove('store-status-pending');
 document.body.classList.toggle('store-coming-soon-active',enabled);
 if(!enabled){comingSoonOverlay?.remove();comingSoonOverlay=null;return}
 if(!comingSoonOverlay){
  comingSoonOverlay=document.createElement('section');
  comingSoonOverlay.id='florevaComingSoon';
  comingSoonOverlay.className='floreva-coming-soon';
  comingSoonOverlay.setAttribute('role','dialog');
  comingSoonOverlay.setAttribute('aria-modal','true');
  document.body.appendChild(comingSoonOverlay);
 }
 const en=true; // Coming Soon screen is always displayed in English.
 comingSoonOverlay.innerHTML='<div class="coming-soon-orbit" aria-hidden="true"></div><div class="coming-soon-card"><span class="coming-soon-brand">FLOREVA</span><span class="coming-soon-eyebrow">'+(en?'A NEW BEAUTY EXPERIENCE IS COMING':'تجربة جمال جديدة على وشك الوصول')+'</span><h1>'+(en?'COMING<br>SOON':'قريبًا<br>نلتقي')+'<i>.</i></h1><span class="coming-soon-rule"></span><p>'+(en?'We are preparing something beautiful for you. Our collection will be available soon.':'نحضّر لكِ تجربة عناية وجمال مميزة. مجموعة Floreva ستكون متاحة قريبًا.')+'</p><strong>FLOREVA</strong></div>';
}

const isEnglish=()=>document.documentElement.lang==='en';
const tr=(ar,en)=>isEnglish()?en:ar;
const money=n=>Number(n)>0?Number(n).toLocaleString('en-US')+' ج.م':'السعر عند الطلب';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fallbackProductImages=[
 'assets/p-cleanser.jpg','assets/p-hairset.jpg','assets/p-lipbalm.jpg',
 'assets/p-shampoo.jpg','assets/p-protein.jpg','assets/p-whitening.jpg',
 'assets/product-serum.jpg','assets/product-cream.jpg','assets/product-blush.jpg'
];
const getImage=(p,index=0)=>{
 const candidates=[p.image,p.imageUrl,p.imageURL,p.photoURL,p.imageData,p.thumbnail,p.coverImage,
  ...(Array.isArray(p.images)?p.images.map(x=>typeof x==='string'?x:(x?.url||x?.src||x?.data||'')):[])];
 const found=candidates.find(x=>typeof x==='string'&&x.trim());
 if(found)return found;
 const name=String(p.name||p.title||p.category||'').toLowerCase();
 const matched=[
  [/shampoo|شامبو|hair|شعر/,'assets/p-shampoo.jpg'],
  [/serum|سيروم/,'assets/product-serum.jpg'],
  [/cleanser|wash|غسول/,'assets/p-cleanser.jpg'],
  [/lip|بلسم|شفاه/,'assets/p-lipbalm.jpg'],
  [/cream|كريم/,'assets/product-cream.jpg'],
  [/protein|بروتين/,'assets/p-protein.jpg'],
  [/whiten|تفتيح/,'assets/p-whitening.jpg']
 ].find(([pattern])=>pattern.test(name));
 return matched?matched[1]:fallbackProductImages[index%fallbackProductImages.length];
};
const categories=()=>[...new Set(products.map(p=>p.category).filter(Boolean))];
function renderFilters(){
 const host=$('categoryFilters');if(!host)return;
 const labels=[['all','ALL PIECES'],...categories().map(c=>[c,c.toUpperCase()])];
 host.innerHTML=labels.map(([v,label])=>'<button type="button" class="category-chip '+(activeCategory===v?'active':'')+'" data-category="'+esc(v)+'">'+esc(label)+'</button>').join('');
 host.querySelectorAll('[data-category]').forEach(b=>b.addEventListener('click',()=>{activeCategory=b.dataset.category;renderProducts()}));
}

function readCart(){try{const value=JSON.parse(localStorage.getItem('floreva_cart')||'[]');return Array.isArray(value)?value:[]}catch{return []}}
function writeCart(items){localStorage.setItem('floreva_cart',JSON.stringify(items));window.dispatchEvent(new Event('floreva:cart-updated'));renderCartUI()}
function updateCartCount(){const count=readCart().reduce((sum,item)=>sum+(Number(item.qty)||1),0);document.querySelectorAll('#cartCount').forEach(el=>el.textContent=String(count))}
function renderCartUI(){
 updateCartCount();
 const host=$('cartItems'),summary=$('cartSummary');if(!host||!summary)return;
 const cart=readCart();
 if(!cart.length){host.innerHTML='<div class="catalog-empty">'+tr('عربة التسوق فارغة حاليًا. <a href="index.html#products">تسوقي المنتجات</a>','Your cart is empty. <a href="index.html#products">Shop products</a>')+'</div>';summary.innerHTML='';return}
 host.innerHTML=cart.map((item,i)=>'<div class="cart-row"><img src="'+esc(item.image||'assets/floreva-logo.png')+'" alt="'+esc(item.name||'Floreva Product')+'"><div><b>'+esc(item.name||'Floreva Product')+'</b><p>'+money(item.price)+'</p><div class="qty"><button type="button" data-cart-change="'+i+'" data-delta="-1">−</button><strong>'+Number(item.qty||1)+'</strong><button type="button" data-cart-change="'+i+'" data-delta="1">+</button><button type="button" class="remove" data-cart-remove="'+i+'">حذف</button></div></div><strong>'+money(Number(item.price||0)*Number(item.qty||1))+'</strong></div>').join('');
 const total=cart.reduce((sum,item)=>sum+(Number(item.price)||0)*(Number(item.qty)||1),0);
 summary.innerHTML='<div class="cart-total"><span>'+tr('الإجمالي','Total')+'</span><strong>'+money(total)+'</strong></div><a class="checkout-link" href="checkout/">CONTINUE TO CHECKOUT ↗</a>';
 host.querySelectorAll('[data-cart-change]').forEach(b=>b.addEventListener('click',()=>{const items=readCart(),i=Number(b.dataset.cartChange);if(!items[i])return;items[i].qty=Math.max(1,(Number(items[i].qty)||1)+Number(b.dataset.delta));writeCart(items)}));
 host.querySelectorAll('[data-cart-remove]').forEach(b=>b.addEventListener('click',()=>{const items=readCart();items.splice(Number(b.dataset.cartRemove),1);writeCart(items)}));
}

function getWishlist(){try{return JSON.parse(localStorage.getItem('floreva_wishlist')||'[]')}catch{return []}}
function saveWishlist(items){localStorage.setItem('floreva_wishlist',JSON.stringify(items))}
function productCard(p,index){
 const image=getImage(p,index),id=String(p.id||''),name=p.name||p.title||'Floreva Product',label=p.label||p.tag||'';
 const old=Number(p.oldPrice||p.comparePrice||0),price=Number(p.price||0);
 const stock=Number(p.stock??p.quantity??1),soldOut=p.available===false||p.inStock===false||stock<=0;
 const discount=old>price&&price>0?Math.round((old-price)/old*100):0;
 const wish=getWishlist();
 return '<article class="product-card"><div class="product-image-wrap"><a class="product-card-open" href="product.html?id='+encodeURIComponent(id)+'" aria-label="'+tr('عرض تفاصيل ','View details ')+esc(name)+'"><div class="product-image">'+(image?'<img src="'+esc(image)+'" alt="'+esc(name)+'" loading="lazy" onerror="this.style.opacity=0">':'<span class="catalog-image-placeholder">FLOREVA</span>')+(label?'<span class="product-label">'+esc(label)+'</span>':'')+(discount?'<span class="product-stock-badge sale-badge">-'+discount+'%</span>':'')+(soldOut?'<span class="product-stock-badge">'+tr('نفد من المخزون','Sold out')+'</span>':'')+'</div></a><button class="wishlist-toggle '+(wish.includes(id)?'is-saved':'')+'" type="button" data-wish="'+esc(id)+'" aria-label="Add to wishlist">'+(wish.includes(id)?'♥':'♡')+'</button><button class="quick-add" type="button" data-quick-add="'+esc(id)+'" '+(soldOut?'disabled':'')+' >'+tr('أضيفي إلى العربة +','ADD TO CART +')+'</button></div><div class="product-info"><div class="product-title-price"><h3><a href="product.html?id='+encodeURIComponent(id)+'">'+esc(name)+'</a></h3><strong>'+money(price)+'</strong></div>'+(old>price?'<del class="product-old-price">'+money(old)+'</del>':'')+'<p>'+esc(p.category||'FLOREVA')+'</p>'+(Number(p.weight)>0?'<small class="product-weight">'+Number(p.weight)+' g</small>':'')+'</div></article>';
}
function wireProductCards(host){
 host.querySelectorAll('[data-wish]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const id=b.dataset.wish,items=getWishlist(),next=items.includes(id)?items.filter(x=>x!==id):[...items,id];saveWishlist(next);renderProducts()}));
 host.querySelectorAll('[data-quick-add]').forEach(b=>b.addEventListener('click',e=>{
  e.preventDefault();e.stopPropagation();
  const p=products.find(x=>String(x.id||'')===b.dataset.quickAdd);if(!p)return;
  let cart=readCart();const id=String(p.id||''),existing=cart.find(item=>String(item.id||item.productId||'')===id);
  if(existing)existing.qty=(Number(existing.qty)||1)+1;
  else cart.push({id,name:p.name||p.title||'Floreva Product',price:Number(p.price)||0,image:getImage(p,products.indexOf(p)),category:p.category||'',qty:1});
  writeCart(cart);b.textContent=tr('تمت الإضافة ✓','ADDED ✓');b.classList.add('added-to-cart');
  setTimeout(()=>{if(b.isConnected){b.textContent=tr('أضيفي إلى العربة +','ADD TO CART +');b.classList.remove('added-to-cart')}},1400);
 }));
}
function renderProducts(){
 const grid=$('productGrid');if(!grid)return;
 renderFilters();
 const list=products.filter(p=>(activeCategory==='all'||p.category===activeCategory)&&[p.name,p.title,p.category,p.description].join(' ').toLowerCase().includes(searchTerm));
 const count=$('productCount');if(count)count.textContent=String(list.length).padStart(2,'0')+' PRODUCTS';
 grid.innerHTML=list.length?list.map((p,index)=>productCard(p,index)).join(''):'<div class="catalog-empty">لا توجد منتجات مطابقة حاليًا.</div>';
 wireProductCards(grid);
 const featured=$('featuredGrid'),latest=$('newArrivalsGrid');
 const featuredSection=$('featured'),arrivalsSection=$('newArrivals');
 if(featuredSection)featuredSection.hidden=storefrontSections.featuredVisible===false;
 if(arrivalsSection)arrivalsSection.hidden=storefrontSections.newArrivalsVisible===false;
 if(featured){const picks=products.filter(p=>p.featured===true&&p.available!==false&&p.inStock!==false&&Number(p.stock??p.quantity??1)>0);featured.innerHTML=picks.length?picks.map(p=>productCard(p,products.indexOf(p))).join(''):'<div class="catalog-empty">سيتم عرض المنتجات التي تختارينها من لوحة الإدارة هنا.</div>';wireProductCards(featured)}
 if(latest){const picks=products.filter(p=>p.newArrival===true&&p.available!==false&&p.inStock!==false&&Number(p.stock??p.quantity??1)>0);latest.innerHTML=picks.length?picks.map(p=>productCard(p,products.indexOf(p))).join(''):'<div class="catalog-empty">أضيفي المنتجات الجديدة من لوحة الإدارة لتظهر هنا.</div>';wireProductCards(latest)}
}

window.renderProducts=renderProducts;

function renderProductDetail(){
 const host=$('productDetails');if(!host)return;
 const id=new URLSearchParams(location.search).get('id');
 const p=products.find(x=>String(x.id||'')===String(id));
 if(!p){host.innerHTML='<p class="catalog-empty">المنتج غير موجود أو تم حذفه. <a href="index.html#products">العودة للمنتجات</a></p>';return}
 const name=p.name||p.title||'Floreva Product',price=Number(p.price)||0,old=Number(p.oldPrice||p.comparePrice||0);
 const images=[...new Set([p.image,p.imageUrl,p.imageURL,p.photoURL,p.imageData,p.thumbnail,p.coverImage,...(Array.isArray(p.images)?p.images.map(x=>typeof x==='string'?x:(x?.url||x?.src||x?.data||'')):[])].filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim()))];
 if(!images.length)images.push(getImage(p,products.indexOf(p)));
 const stock=Number(p.stock??p.quantity??1),soldOut=p.available===false||p.inStock===false||stock<=0;
 const discount=old>price&&price>0?Math.round((old-price)/old*100):0;
 host.className='product-detail-layout';
 host.innerHTML='<div class="detail-gallery"><div class="detail-thumbs">'+images.map((src,i)=>'<button type="button" class="detail-thumb '+(!i?'active':'')+'" data-detail-image="'+i+'"><img src="'+esc(src)+'" alt="'+esc(name)+'"></button>').join('')+'</div><div class="detail-main-image"><img id="detailMainImage" src="'+esc(images[0])+'" alt="'+esc(name)+'"><button class="detail-zoom" type="button" aria-label="تكبير الصورة">⤢</button></div></div><section class="detail-info"><div class="detail-kicker">'+esc(p.category||'FLOREVA')+' / FLOREVA</div>'+(p.label||p.tag?'<span class="detail-label">'+esc(p.label||p.tag)+'</span>':'')+'<h1>'+esc(name)+'</h1><div class="detail-prices"><strong>'+money(price)+'</strong>'+(old>price?'<del>'+money(old)+'</del><span>'+discount+'% OFF</span>':'')+'</div><p class="detail-description">'+esc(p.description||tr('اكتشفي تفاصيل المنتج ومميزاته.','Discover the product details and benefits.'))+'</p>'+(Number(p.weight)>0?'<div class="detail-weight">'+tr('الوزن','Weight')+': <strong>'+Number(p.weight)+' g</strong></div>':'')+'<hr><div class="detail-stock">'+(soldOut?tr('نفد من المخزون','Sold out'):tr('متوفر في المخزون','In stock')+(stock>0?' · '+stock+' '+tr('متبقي','left'):'') )+'</div><div class="detail-quantity"><button type="button" data-detail-qty="-1">−</button><strong id="detailQty">1</strong><button type="button" data-detail-qty="1">+</button></div><div class="detail-actions"><button class="detail-add" id="detailAdd" type="button" '+(soldOut?'disabled':'')+'>أضيفي إلى العربة — '+money(price)+'</button><button class="detail-wish" id="detailWish" type="button">♡</button></div><div class="detail-benefits"><span>تسوق آمن</span><span>متابعة الطلب</span><span>دعم Floreva</span></div></section>';
 let qty=1;
 host.querySelectorAll('[data-detail-image]').forEach(b=>b.addEventListener('click',()=>{host.querySelectorAll('[data-detail-image]').forEach(x=>x.classList.remove('active'));b.classList.add('active');$('detailMainImage').src=images[Number(b.dataset.detailImage)]}));
 host.querySelectorAll('[data-detail-qty]').forEach(b=>b.addEventListener('click',()=>{qty=Math.max(1,Math.min(stock>0?stock:99,qty+Number(b.dataset.detailQty)));$('detailQty').textContent=qty}));
 $('detailAdd').addEventListener('click',()=>{let cart=readCart();const item=cart.find(x=>String(x.id||x.productId||'')===String(p.id));if(item)item.qty=(Number(item.qty)||1)+qty;else cart.push({id:String(p.id),name,price,image:images[0],category:p.category||'',qty});writeCart(cart);$('detailAdd').textContent='تمت الإضافة إلى العربة ✓';setTimeout(()=>location.href='cart.html',650)});
 $('detailWish').addEventListener('click',()=>{const items=getWishlist(),saved=items.includes(String(p.id));saveWishlist(saved?items.filter(x=>x!==String(p.id)):[...items,String(p.id)]);$('detailWish').textContent=saved?'♡':'♥'});
 host.querySelector('.detail-zoom').addEventListener('click',()=>{const img=$('detailMainImage');window.open(img.src,'_blank','noopener')});
 document.title=name+' | Floreva';
}

$('search')?.addEventListener('input',e=>{searchTerm=e.target.value.trim().toLowerCase();renderProducts()});
window.addEventListener('storage',updateCartCount);window.addEventListener('floreva:cart-updated',updateCartCount);renderCartUI();
onSnapshot(collection(db,'settings'),snap=>{
 const row=snap.docs.find(d=>d.id==='storefrontSections');
 storefrontSections=row?.data()?.value||{featuredVisible:true,newArrivalsVisible:true};
 const status=snap.docs.find(d=>d.id==='storeStatus')?.data()?.value||'live';
 renderStoreStatus(status);
 const contact=snap.docs.find(d=>d.id==='contact')?.data()?.value||{};
 renderContactDetails(contact);
 renderProducts();
},err=>console.error('Floreva settings listener:',err));
window.addEventListener('floreva:language-change',()=>{renderProducts();renderProductDetail();renderCartUI();const active= document.body.classList.contains('store-coming-soon-active');if(active)renderStoreStatus('coming-soon')});onSnapshot(query(collection(db,'products')),snap=>{
 products=snap.docs.map(d=>({id:d.id,...d.data()}));
 renderProducts();renderProductDetail();
},err=>{console.error('Floreva products listener:',err);const grid=$('productGrid');if(grid)grid.innerHTML='<p class="catalog-empty">تعذر تحميل المنتجات حاليًا.</p>'});
