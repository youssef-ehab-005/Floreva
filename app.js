import {db} from './firebase.js';
import {collection,onSnapshot,query,orderBy} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

let products=[],activeCategory='all',searchTerm='';
const $=id=>document.getElementById(id);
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
function getWishlist(){try{return JSON.parse(localStorage.getItem('floreva_wishlist')||'[]')}catch{return []}}
function saveWishlist(items){localStorage.setItem('floreva_wishlist',JSON.stringify(items))}
function renderProducts(){
 const grid=$('productGrid');if(!grid)return;
 renderFilters();
 const list=products.filter(p=>(activeCategory==='all'||p.category===activeCategory)&&[p.name,p.title,p.category,p.description].join(' ').toLowerCase().includes(searchTerm));
 const count=$('productCount');if(count)count.textContent=String(list.length).padStart(2,'0')+' PRODUCTS';
 const wish=getWishlist();
 grid.innerHTML=list.length?list.map((p,index)=>{
  const image=getImage(p,index),id=String(p.id||''),name=p.name||p.title||'Floreva Product',label=p.label||p.tag||'';
  const old=Number(p.oldPrice||p.comparePrice||0),price=Number(p.price||0);
  const stock=Number(p.stock??p.quantity??1),soldOut=p.available===false||p.inStock===false||stock<=0;
  const discount=old>price&&price>0?Math.round((old-price)/old*100):0;
  return '<article class="product-card"><div class="product-image-wrap"><button class="wishlist-toggle '+(wish.includes(id)?'is-saved':'')+'" type="button" data-wish="'+esc(id)+'" aria-label="Add to wishlist">'+(wish.includes(id)?'♥':'♡')+'</button><div class="product-image">'+(image?'<img src="'+esc(image)+'" alt="'+esc(name)+'" loading="lazy" onerror="this.style.opacity=0">':'<span class="catalog-image-placeholder">FLOREVA</span>')+(label?'<span class="product-label">'+esc(label)+'</span>':'')+(soldOut?'<span class="product-stock-badge">نفد من المخزون</span>':'')+'</div><button class="quick-add" type="button" data-quick-add="'+esc(id)+'" '+(soldOut?'disabled':'')+'>QUICK ADD +</button></div><div class="product-info"><div class="product-title-price"><h3>'+esc(name)+'</h3><strong>'+money(price)+'</strong></div>'+(discount?'<span class="product-discount">'+discount+'% OFF</span>':'')+'<p>'+esc(p.category||'FLOREVA')+'</p>'+(old>price?' <del class="product-old-price">'+money(old)+'</del>':'')+'</div></article>';
 }).join(''):'<div class="catalog-empty">لا توجد منتجات مطابقة حاليًا.</div>';
 grid.querySelectorAll('[data-wish]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const id=b.dataset.wish,items=getWishlist(),next=items.includes(id)?items.filter(x=>x!==id):[...items,id];saveWishlist(next);renderProducts()}));
 grid.querySelectorAll('[data-quick-add]').forEach(b=>b.addEventListener('click',()=>{
  const p=products.find(x=>String(x.id||'')===b.dataset.quickAdd);if(!p)return;
  let cart=[];try{cart=JSON.parse(localStorage.getItem('floreva_cart')||'[]')||[]}catch{cart=[]}
  const id=String(p.id||''),existing=cart.find(item=>String(item.id||item.productId||'')===id);
  if(existing)existing.qty=(Number(existing.qty)||1)+1;
  else cart.push({id,name:p.name||p.title||'Floreva Product',price:Number(p.price)||0,image:getImage(p,products.indexOf(p)),category:p.category||'',qty:1});
  localStorage.setItem('floreva_cart',JSON.stringify(cart));
  window.dispatchEvent(new Event('floreva:cart-updated'));
  b.textContent='ADDED TO CART ✓';b.classList.add('added-to-cart');
  setTimeout(()=>{if(b.isConnected){b.textContent='QUICK ADD +';b.classList.remove('added-to-cart')}},1400);
}));
}
window.renderProducts=renderProducts;
$('search')?.addEventListener('input',e=>{searchTerm=e.target.value.trim().toLowerCase();renderProducts()});
onSnapshot(query(collection(db,'products')),snap=>{
 products=snap.docs.map(d=>({id:d.id,...d.data()}));
 renderProducts();
},err=>{console.error('Floreva products listener:',err);const grid=$('productGrid');if(grid)grid.innerHTML='<p class="catalog-empty">تعذر تحميل المنتجات حاليًا.</p>'});
