import {auth,db} from './firebase.js';
import {onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {collection,doc,getDoc,setDoc,addDoc,updateDoc,deleteDoc,onSnapshot,query,orderBy,serverTimestamp,writeBatch} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Number(n||0).toLocaleString('en-US')+' EGP';
const govs=['Cairo','Giza','Alexandria','Qalyubia','Sharqia','Dakahlia','Gharbia','Monufia','Beheira','Kafr El Sheikh','Damietta','Port Said','Ismailia','Suez','North Sinai','South Sinai','Fayoum','Beni Suef','Minya','Assiut','Sohag','Qena','Luxor','Aswan','Red Sea','New Valley','Matrouh'];
let products=[],orders=[],categories=[],settings={};
const setStatus=(el,msg)=>{if(el)el.textContent=msg};
function panel(view,eyebrow,title,body){const host=$(view+'View');if(!host)return;host.innerHTML='<section class="admin-panel"><div class="dash-eyebrow">'+eyebrow+'</div><h2>'+title+'</h2>'+body+'</section>'}
function mountCategories(){
 panel('categories','STORE CATEGORIES','Manage categories<span>.</span>',`
 <div class="category-toolbar"><label for="categoryPage">MANAGE PAGE</label><select id="categoryPage"><option value="all">ALL STOREFRONT</option><option value="skincare">SKIN CARE</option><option value="haircare">HAIR CARE</option><option value="makeup">MAKEUP</option><option value="perfume">PERFUME</option></select></div>
 <form id="categoryForm" class="admin-form category-form"><input name="name" placeholder="e.g. Skin care / Hair care" aria-label="New category name" required><input name="nameAr" placeholder="مثال: العناية بالبشرة" aria-label="Category name in Arabic"><button class="btn dark">ADD CATEGORY</button><p id="categoryFeedback" role="status"></p></form>
 <div id="categoryList" class="admin-list category-list"></div>`);
 const page=$('categoryPage'),form=$('categoryForm');
 const refresh=()=>renderCategories(page.value);
 page.addEventListener('change',refresh);
 form.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));d.page=page.value;try{await addDoc(collection(db,'categories'),{...d,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});e.currentTarget.elements.name.value='';e.currentTarget.elements.nameAr.value='';setStatus($('categoryFeedback'),'Category saved successfully.');refresh()}catch(x){setStatus($('categoryFeedback'),x.message)}});
 $('categoryList').addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;const c=categories.find(x=>x.id===b.dataset.id);if(!c)return;try{if(b.dataset.action==='delete'&&confirm('Delete this category?')){await deleteDoc(doc(db,'categories',c.id));refresh()}if(b.dataset.action==='edit'){const name=prompt('Category name',c.name);if(name===null)return;const nameAr=prompt('Arabic name',c.nameAr||'');if(nameAr===null)return;await updateDoc(doc(db,'categories',c.id),{name,nameAr,page:page.value,updatedAt:serverTimestamp()});refresh()}}catch(x){alert(x.message)}});
 refresh();
}
function renderCategories(page='all'){const el=$('categoryList');if(!el)return;const rows=categories.filter(c=>(c.page||'all')===page);el.innerHTML=rows.map(c=>`<div class="admin-item category-item"><div><b>${esc(c.name)}</b><small>${esc(c.nameAr||'')} · ${esc(String(c.page||'all').toUpperCase())}</small></div><div><button data-action="edit" data-id="${esc(c.id)}">EDIT</button> <button class="delete" data-action="delete" data-id="${esc(c.id)}">DELETE</button></div></div>`).join('')||'<p class="category-empty">No categories yet.</p>'}
function renderProducts(){
 const el=$('inventory');if(!el)return;
 const q=($('searchProducts')?.value||'').toLowerCase();
 const rows=products.filter(p=>[p.name,p.title,p.category,p.collection,p.tag].join(' ').toLowerCase().includes(q));
 el.innerHTML=rows.length?'<div class="inventory-table-wrap"><table class="inventory-table"><thead><tr><th>PRODUCT</th><th>PAGE</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>LABEL</th><th>ACTIONS</th></tr></thead><tbody>'+rows.map(p=>{const imgs=Array.isArray(p.images)?p.images:[];return '<tr class="'+(Number(p.stock||0)<=0?'out-of-stock-row':'')+'"><td><div class="inventory-product">'+(p.image?'<img src="'+esc(p.image)+'" alt="">':'<span class="inventory-no-image">F</span>')+'<div><b>'+esc(p.name||p.title)+'</b><small>ID: '+esc(p.id)+' · '+(imgs.length|| (p.image?1:0))+' image(s)</small></div></div></td><td>'+esc(String(p.collection||'all').toUpperCase())+'</td><td>'+esc(p.category||'')+'</td><td><b>'+money(p.price)+'</b>'+(Number(p.oldPrice||p.comparePrice)>Number(p.price)?'<small class="old-price">'+money(p.oldPrice||p.comparePrice)+' · '+Math.round((1-Number(p.price)/Number(p.oldPrice||p.comparePrice))*100)+'% OFF</small>':'')+'</td><td>'+(Number(p.stock||0)<=0?'<span class="stock-out">0 · OUT</span>':Number(p.stock)<=3?'<span class="stock-low">'+Number(p.stock)+' · LOW</span>':Number(p.stock))+'</td><td>'+esc(p.label||p.tag||'—')+'</td><td><button data-product-edit="'+esc(p.id)+'">EDIT</button> <button class="delete" data-product-delete="'+esc(p.id)+'">DELETE</button></td></tr>'}).join('')+'</tbody></table></div>':'<p>No matching products.</p>';
}function resetProduct(){const f=$('productForm');if(!f)return;f.reset();f.elements.id.value='';f.elements.stock.value=0;f.querySelector('button[type="submit"]').textContent='SAVE PRODUCT';if($('formMessage'))$('formMessage').textContent='';if($('productImages'))$('productImages').value='';if($('productColorImages'))$('productColorImages').value='';if($('productImagesPreview'))$('productImagesPreview').innerHTML='<span>Add image URLs to preview them here.</span>';if($('productColorImagesPreview'))$('productColorImagesPreview').innerHTML='<span>Add color image URLs to preview them here.</span>';if($('productColorsPreview'))$('productColorsPreview').innerHTML=''}
async function imageData(file){if(!file)return '';const im=await createImageBitmap(file),scale=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();return c.toDataURL('image/webp',.75)}
function syncProductCategoryOptions(selected=''){
 const select=$('productCategory');if(!select)return;
 const current=selected||select.value;
 const names=[...new Set(categories.map(c=>String(c.name||'').trim()).filter(Boolean))];
 select.innerHTML='<option value="">Select a category</option>'+names.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('');
 if(current&&!names.includes(current))select.insertAdjacentHTML('beforeend','<option value="'+esc(current)+'">'+esc(current)+' (existing product)</option>');
 select.value=current||'';
}
function mountProducts(){
 const f=$('productForm');if(!f)return;syncProductCategoryOptions();resetProduct();
 let pendingImages=[],editingProduct=null;
 const uniqueImages=urls=>[...new Set((urls||[]).filter(u=>typeof u==='string'&&u.trim()).map(u=>u.trim()))];
 const currentGallery=()=>uniqueImages(pendingImages.length?pendingImages:(editingProduct?.images?.length?[editingProduct.image,...editingProduct.images]:[editingProduct?.image]));
 const preview=(urls)=>{const box=$('productImagesPreview');if(!box)return;box.innerHTML=urls.length?urls.map((u,i)=>'<div class="product-image-preview" style="position:relative"><img src="'+esc(u)+'" alt="Preview '+(i+1)+'"><small>'+(i===0?'MAIN IMAGE':'IMAGE '+(i+1))+'</small><div style="display:flex!important;gap:6px;justify-content:center;padding:7px;flex-wrap:wrap"><button type="button" data-image-move="'+i+'" data-direction="-1" '+(i===0?'disabled':'')+' style="display:inline-flex!important;visibility:visible!important;opacity:1!important;background:#a94e63;color:#fff;border:0;border-radius:5px;padding:7px 10px;cursor:pointer">← Left</button><button type="button" data-image-move="'+i+'" data-direction="1" '+(i===urls.length-1?'disabled':'')+' style="display:inline-flex!important;visibility:visible!important;opacity:1!important;background:#a94e63;color:#fff;border:0;border-radius:5px;padding:7px 10px;cursor:pointer">Right →</button></div></div>').join(''):'<span>Upload product images to preview them here.</span>'};
 const updateGallery=()=>preview(currentGallery());
 $('productImagesPreview')?.addEventListener('click',e=>{const btn=e.target.closest('[data-image-move]');if(!btn)return;const list=currentGallery(),i=Number(btn.dataset.imageMove),j=i+Number(btn.dataset.direction);if(j<0||j>=list.length)return;[list[i],list[j]]=[list[j],list[i]];pendingImages=list;f.elements.image.value=list[0]||'';if(editingProduct)editingProduct={...editingProduct,image:list[0],images:list};updateGallery()});
 const updateDiscount=()=>{const p=Number(f.elements.price.value),old=Number(f.elements.comparePrice.value);$('productDiscountPreview').textContent=old>p&&p>0?'Discount: '+Math.round((1-p/old)*100)+'%':'No discount set'};
 $('importProductsExcel')?.addEventListener('click',async()=>{
  const file=$('productsExcelFile')?.files?.[0],status=$('productsExcelStatus'),button=$('importProductsExcel');
  if(!file){setStatus(status,'Please choose an Excel or CSV file first.');status?.classList.add('is-error');return}
  if(!window.XLSX){setStatus(status,'Excel reader did not load. Refresh the page and try again.');status?.classList.add('is-error');return}
  button.disabled=true;button.textContent='IMPORTING…';status?.classList.remove('is-error','is-success');
  try{
   const buffer=await file.arrayBuffer(),workbook=window.XLSX.read(buffer,{type:'array'}),sheet=workbook.Sheets[workbook.SheetNames[0]];
   const rows=window.XLSX.utils.sheet_to_json(sheet,{defval:'',raw:false});
   if(!rows.length)throw new Error('The selected sheet has no product rows.');
   const key=s=>String(s??'').replace(/^\uFEFF/,'').trim().toLowerCase().replace(/[\s_\-()./\[\]{}:：]+/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي');
   const aliases={name:['name','productname','title','اسم','اسمالمنتج','اسم المنتج'],price:['price','saleprice','currentprice','salepricecurrentpriceegp','السعر','سعرالبيع','السعرالحالي'],category:['category','التصنيف','القسم','الفئة'],stock:['stock','quantity','qty','stockquantity','المخزون','الكمية'],weight:['weight','grams','gram','productweightgrams','weightingrams','الوزن','الجرامات','الوزن بالجرام'],description:['description','details','productdetailsdescription','الوصف','التفاصيل'],comparePrice:['compareprice','oldprice','originalprice','pricebeforediscount','pricebeforediscountegp','السعرقبلالخصم','السعرالقديم'],tag:['tag','label','productlabel','العلامة','وسم'],image:['image','imageurl','photo','uploadproductimages','الصورة','رابطالصورة','رفعصورالمنتج'],images:['images','imageurls','صور','روابطالصور'],featured:['featured','اختياراتمميزة'],newArrival:['newarrival','وصلحديثا']};
   const get=(row,field)=>{const headers=Object.keys(row),wanted=aliases[field].map(key);let found=headers.find(k=>wanted.includes(key(k)));if(found===undefined){const hints={name:['productname','name'],price:['saleprice','currentprice','price'],comparePrice:['compareprice','oldprice','originalprice'],stock:['stock','quantity'],weight:['weight','gram'],category:['category'],description:['description','details'],tag:['tag','label'],image:['image','photo'],images:['images','imageurls'],featured:['featured'],newArrival:['newarrival']};found=headers.find(k=>hints[field]?.some(h=>key(k).includes(h)))}return found===undefined?'':row[found]};
   const truthy=v=>['true','1','yes','y','نعم','صح'].includes(String(v).trim().toLowerCase());
   const prepared=rows.map((r,i)=>{
    const name=String(get(r,'name')).trim(),priceRaw=String(get(r,'price')).trim(),priceText=priceRaw.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))),parsedPrice=Number(priceText.replace(/[^0-9.-]/g,'')),price=priceRaw&&Number.isFinite(parsedPrice)?Math.max(0,parsedPrice):0;
    if(!name&&!priceRaw&&!String(get(r,'category')).trim()&&!String(get(r,'description')).trim()&&!String(get(r,'image')).trim()&&!String(get(r,'images')).trim())return null;
    if(!name)throw new Error('Row '+(i+2)+': Product name is required.');
    const category=String(get(r,'category')).trim()||'Uncategorized';
    const oldText=String(get(r,'comparePrice')).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))),old=Number(oldText.replace(/[^0-9.-]/g,''))||0;
    const rawImages=String(get(r,'images')||get(r,'image')).trim();
    const images=rawImages?rawImages.split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean):[];
    return {name,title:name,price,category,collection:'all',oldPrice:old,comparePrice:old,stock:Math.max(0,Number(get(r,'stock'))||0),weight:Math.max(0,Number(get(r,'weight'))||0),description:String(get(r,'description')).trim(),tag:String(get(r,'tag')).trim(),label:String(get(r,'tag')).trim(),image:images[0]||'',images,featured:truthy(get(r,'featured')),newArrival:truthy(get(r,'newArrival')),colors:[],colorImages:{},createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
   }).filter(Boolean);
   if(!prepared.length)throw new Error('No valid product rows found. Add at least a product name in each row.');
   if(!confirm('Import '+prepared.length+' products from '+file.name+' into Floreva Firebase? Missing optional fields will be left blank; missing prices will be set to 0.'))return;
   for(let start=0;start<prepared.length;start+=450){const batch=writeBatch(db);prepared.slice(start,start+450).forEach(item=>batch.set(doc(collection(db,'products')),item));await batch.commit()}
   setStatus(status,'Successfully imported '+prepared.length+' products. The inventory will update automatically.');status?.classList.add('is-success');
  }catch(err){setStatus(status,'Import failed: '+err.message);status?.classList.add('is-error')}
  finally{button.disabled=false;button.textContent='IMPORT ALL PRODUCTS'}
 });
 $('searchProducts')?.addEventListener('input',renderProducts);
 f.elements.price.addEventListener('input',updateDiscount);f.elements.comparePrice.addEventListener('input',updateDiscount);
 $('githubImageFiles').addEventListener('change',async()=>{const files=[...$('githubImageFiles').files];if(!files.length)return;try{pendingImages=[];for(const file of files.slice(0,10))pendingImages.push(await imageData(file));f.elements.image.value=pendingImages[0]||'';$('githubUploadStatus').textContent=pendingImages.length+' image(s) prepared';updateGallery()}catch(x){$('githubUploadStatus').textContent=x.message}});
 $('resetButton').addEventListener('click',()=>{editingProduct=null;pendingImages=[];resetProduct();$('githubImageFiles').value='';$('formHeading').textContent='Add a product.';$('formMode').textContent='NEW ITEM';updateGallery();updateDiscount()});
 f.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));try{
 const image=pendingImages[0]||d.image||editingProduct?.image||'';
 const images=uniqueImages(pendingImages.length?pendingImages:(editingProduct?.images?.length?[editingProduct.image,...editingProduct.images]:(image?[image]:[])));
 const data={name:d.name.trim(),title:d.name.trim(),category:d.category,collection:editingProduct?.collection||'all',tag:(d.tag||'').trim(),label:(d.tag||'').trim(),image,images,price:Number(d.price||0),oldPrice:Number(d.comparePrice||0),comparePrice:Number(d.comparePrice||0),stock:Number(d.stock||0),weight:Number(d.weight||0),featured:$('productFeatured')?.checked===true,newArrival:$('productNewArrival')?.checked===true,colors:editingProduct?.colors||[],colorImages:editingProduct?.colorImages||{},description:(d.description||'').trim(),updatedAt:serverTimestamp()};
 if(d.id)await updateDoc(doc(db,'products',d.id),data);else await addDoc(collection(db,'products'),{...data,createdAt:serverTimestamp()});
 editingProduct=null;pendingImages=[];resetProduct();$('githubImageFiles').value='';$('formHeading').textContent='Add a product.';$('formMode').textContent='NEW ITEM';setStatus($('formMessage'),'Product saved successfully in Floreva Firebase.');updateGallery();
 }catch(x){setStatus($('formMessage'),'Could not save product: '+x.message)}});
 $('inventory')?.addEventListener('click',async e=>{const edit=e.target.closest('[data-product-edit]'),del=e.target.closest('[data-product-delete]');try{if(edit){const p=products.find(x=>x.id===edit.dataset.productEdit);if(!p)return;editingProduct={...p};pendingImages=uniqueImages([p.image,...(Array.isArray(p.images)?p.images:[])]);f.elements.id.value=p.id;f.elements.name.value=p.name||p.title||'';f.elements.price.value=p.price||'';f.elements.comparePrice.value=p.comparePrice||p.oldPrice||'';syncProductCategoryOptions(p.category||'');f.elements.category.value=p.category||'';f.elements.tag.value=p.tag||p.label||'';if($('productFeatured'))$('productFeatured').checked=p.featured===true;if($('productNewArrival'))$('productNewArrival').checked=p.newArrival===true;f.elements.image.value=p.image||'';f.elements.stock.value=p.stock??0;f.elements.weight.value=p.weight??'';f.elements.description.value=p.description||'';$('formHeading').textContent='Edit product.';$('formMode').textContent='EDITING ITEM';$('saveButton').textContent='UPDATE PRODUCT';$('githubUploadStatus').textContent='Choose new images to replace the current gallery.';updateGallery();updateDiscount();f.scrollIntoView({behavior:'smooth',block:'start'})}if(del&&confirm('Delete this product?'))await deleteDoc(doc(db,'products',del.dataset.productDelete))}catch(x){alert(x.message)}});
 updateGallery();updateDiscount();
}function mountOrders(){
 panel('orders','ORDER HISTORY','Customer orders<span>.</span>',`
 <div class="orders-toolbar">
  <label class="orders-select-all"><input id="ordersSelectAll" type="checkbox"> <span>Select all</span></label>
  <button class="orders-delete-selected" id="ordersDeleteSelected" type="button" disabled>DELETE SELECTED (0)</button>
  <input id="orderSearch" type="search" placeholder="Search order / customer...">
  <select id="orderStatus"><option value="">All statuses</option><option value="pending">Pending</option><option value="processing">Processing</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select>
 </div>
 <div id="ordersListAdmin" class="orders-list"></div>`);
 $('orderSearch').addEventListener('input',renderOrders);
 $('orderStatus').addEventListener('change',renderOrders);
 $('ordersSelectAll').addEventListener('change',e=>{document.querySelectorAll('input[data-order-select]').forEach(x=>x.checked=e.target.checked);updateOrderSelection()});
 $('ordersDeleteSelected').addEventListener('click',async()=>{
  const ids=[...document.querySelectorAll('input[data-order-select]:checked')].map(x=>x.dataset.orderSelect);
  if(!ids.length||!confirm('Delete '+ids.length+' selected order(s)?'))return;
  try{await Promise.all(ids.map(id=>deleteDoc(doc(db,'orders',id))))}catch(x){alert(x.message)}
 });
 $('ordersListAdmin').addEventListener('change',async e=>{
  if(e.target.matches('[data-order-status]'))try{await updateDoc(doc(db,'orders',e.target.dataset.orderStatus),{status:e.target.value,updatedAt:serverTimestamp()})}catch(x){alert(x.message)}
  if(e.target.matches('[data-order-select]'))updateOrderSelection();
 });
 $('ordersListAdmin').addEventListener('click',async e=>{
  const b=e.target.closest('[data-order-delete]');
  if(b&&confirm('Delete this order?'))try{await deleteDoc(doc(db,'orders',b.dataset.orderDelete))}catch(x){alert(x.message)}
 });
}
function $$(selector){return [...document.querySelectorAll(selector)]}
function updateOrderSelection(){
 const selected=document.querySelectorAll('input[data-order-select]:checked').length,total=document.querySelectorAll('input[data-order-select]').length;
 const all=$('ordersSelectAll'),btn=$('ordersDeleteSelected');
 if(all){all.checked=total>0&&selected===total;all.indeterminate=selected>0&&selected<total}
 if(btn){btn.textContent='DELETE SELECTED ('+selected+')';btn.disabled=!selected}
}

// Product image lightbox for order history
const orderLightbox=$('orderImageLightbox'),orderLightboxImg=$('orderLightboxImage');
function closeOrderImagePreview(){if(!orderLightbox)return;orderLightbox.classList.remove('is-open');orderLightbox.setAttribute('aria-hidden','true');if(orderLightboxImg)orderLightboxImg.src='';document.body.style.overflow='';}
document.addEventListener('click',e=>{const trigger=e.target.closest('[data-order-image]');if(trigger&&orderLightbox&&orderLightboxImg){orderLightboxImg.src=trigger.dataset.orderImage||'';orderLightboxImg.alt=trigger.getAttribute('aria-label')||'Product preview';orderLightbox.classList.add('is-open');orderLightbox.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';$('closeOrderImageLightbox')?.focus();return;}if(e.target===orderLightbox||e.target.closest('#closeOrderImageLightbox'))closeOrderImagePreview();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&orderLightbox?.classList.contains('is-open'))closeOrderImagePreview();});
function renderOrders(){
 const el=$('ordersListAdmin');if(!el)return;
 const q=($('orderSearch')?.value||'').toLowerCase(),st=$('orderStatus')?.value||'';
 const rows=orders.filter(o=>{
  const c=o.customer||o.customerInfo||{};
  return (!st||String(o.status||'pending').toLowerCase()===st)&&[o.id,c.name,c.phone,c.email,o.orderNumber].join(' ').toLowerCase().includes(q)
 });
 const statuses=['pending','processing','shipped','delivered','cancelled'];
 const dateText=o=>{const v=o.createdAt?.toDate?o.createdAt.toDate():o.createdAt?.seconds?new Date(o.createdAt.seconds*1000):o.createdAt?new Date(o.createdAt):null;return v&&!Number.isNaN(v.getTime())?v.toLocaleString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'Date unavailable'};
 el.innerHTML=rows.map(o=>{
  const c=o.customer||o.customerInfo||{},items=Array.isArray(o.items)?o.items:[];
  const id=String(o.id||''),status=String(o.status||'pending').toLowerCase();
  const itemHtml=items.map(i=>{
   const image=i.image||i.imageUrl||i.productImage||'';
   const name=i.name||i.title||'Product';
   const qty=Number(i.quantity||i.qty||1),price=Number(i.price||i.unitPrice||0);
   return '<div class="order-product">'+(image?'<button type="button" class="order-image-preview" data-order-image="'+esc(image)+'" aria-label="Preview '+esc(name)+'"><img src="'+esc(image)+'" alt="'+esc(name)+'"></button>':'<span class="order-product-placeholder">F</span>')+'<div><b>'+esc(name)+'</b><small>Qty: '+qty+'</small><strong>'+money(price*qty)+'</strong></div></div>'
  }).join('');
  const address=c.address||o.address||o.shippingAddress||'';
  const payment=o.paymentMethod||o.payment||o.paymentType||'';
  return '<article class="order-card"><div class="order-card-head"><label class="order-check"><input type="checkbox" data-order-select="'+esc(id)+'"></label><div class="order-id"><b>'+esc(o.orderNumber||('FL-'+id.slice(-8).toUpperCase()))+'</b><small>'+dateText(o)+'</small></div><select data-order-status="'+esc(id)+'">'+statuses.map(s=>'<option value="'+s+'" '+(status===s?'selected':'')+'>'+s[0].toUpperCase()+s.slice(1)+'</option>').join('')+'</select><button class="order-delete" data-order-delete="'+esc(id)+'" type="button">DELETE ORDER</button></div><div class="order-card-body"><div class="order-customer"><b>'+esc(c.name||o.customerName||'Customer')+'</b>'+(c.phone||o.phone?'<a href="tel:'+esc(c.phone||o.phone)+'">'+esc(c.phone||o.phone)+' ↗</a>':'')+(c.email?'<small>'+esc(c.email)+'</small>':'')+(address?'<small>'+esc(address)+'</small>':'')+'</div><div class="order-products">'+(itemHtml||'<span class="order-empty-items">Order items</span>')+'</div><div class="order-total"><small>'+esc(payment||'Order total')+'</small><strong>'+money(o.total??o.grandTotal??o.totalAmount)+'</strong></div></div></article>'
 }).join('')||'<p class="orders-empty">No matching orders.</p>';
 updateOrderSelection();
}
function renderCustomers(){
 const el=$('customersList');if(!el)return;
 const map=new Map();
 orders.forEach(o=>{
  const c=o.customer||o.customerInfo||{};
  const name=c.name||o.customerName||'Customer';
  const phone=c.phone||o.phone||'';
  const email=c.email||o.email||'';
  const address=c.address||o.address||o.shippingAddress||'';
  const key=phone||email||name;
  const v=map.get(key)||{name,phone,email,address,count:0,total:0,latestOrder:null};
  v.count++;v.total+=Number(o.total??o.grandTotal??o.totalAmount??0);
  if(!v.address&&address)v.address=address;
  const stamp=o.createdAt?.toDate?o.createdAt.toDate().getTime():o.createdAt?.seconds?o.createdAt.seconds*1000:o.createdAt?new Date(o.createdAt).getTime():0;
  const previous=v.latestOrder?.__stamp||0;
  if(!v.latestOrder||stamp>=previous)v.latestOrder={...o,__stamp:stamp};
  map.set(key,v);
 });
 const rows=[...map.values()];
 const q=($('customerSearch')?.value||'').trim().toLowerCase();
 const filtered=rows.filter(c=>[c.name,c.phone,c.email,c.address].join(' ').toLowerCase().includes(q));
 const count=$('customersCount');if(count)count.textContent=rows.length+' customers recorded from orders';
 el.innerHTML=filtered.map(c=>{
  const o=c.latestOrder||{},items=Array.isArray(o.items)?o.items:[];
  const orderNo=o.orderNumber||('FL-'+String(o.id||'').slice(-8).toUpperCase());
  const itemLines=items.map(i=>'• '+(i.name||i.title||'Product')+' × '+Number(i.quantity||i.qty||1)+' — '+money(Number(i.price||i.unitPrice||0)*Number(i.quantity||i.qty||1))).join('\n');
  const subtotal=money(o.subtotal??o.subTotal??o.itemsSubtotal??items.reduce((sum,i)=>sum+Number(i.price||i.unitPrice||0)*Number(i.quantity||i.qty||1),0));
  const total=money(o.total??o.grandTotal??o.totalAmount??0);
  const payment=o.paymentMethod||o.payment||o.paymentType||'Not specified';
  const message='Hello '+c.name+', Florava team is with you regarding your request.\nOrder number: '+orderNo+'\nPhone: '+c.phone+'\nAddress: '+(c.address||'Not provided')+'\nItems:\n'+(itemLines||'Not provided')+'\nSubtotal: '+subtotal+'\nTotal: '+total+'\nPayment: '+payment;
  let waPhone=String(c.phone||'').replace(/\D/g,'');
  // Convert Egyptian local mobile numbers (01xxxxxxxxx) to WhatsApp international format (20xxxxxxxxxx).
  if(/^01\d{9}$/.test(waPhone))waPhone='20'+waPhone.slice(1);
  else if(/^0020/.test(waPhone))waPhone=waPhone.slice(2);
  const waHref=/^\d{8,15}$/.test(waPhone)?'https://api.whatsapp.com/send?phone='+waPhone+'&text='+encodeURIComponent(message):'';
  return '<div class="customer-row"><div class="customer-main"><b>'+esc(c.name)+'</b><small>'+esc(c.address||'Address not provided')+'</small></div><a class="customer-phone" '+(waHref?'href="'+esc(waHref)+'" target="_blank" rel="noopener noreferrer"':'')+'>'+esc(c.phone||'—')+(c.phone?' ↗':'')+'</a><a class="customer-email" '+(c.email?'href="mailto:'+esc(c.email)+'"':'')+'>'+esc(c.email||'—')+(c.email?' ↗':'')+'</a><strong class="customer-orders-count">'+c.count+'</strong><strong class="customer-spent">'+money(c.total)+'</strong></div>';
 }).join('')||'<p class="customers-empty">No matching customers.</p>';
}
function mountCustomers(){
 panel('customers','CUSTOMER DATABASE','Customer details<span>.</span>',`
 <div class="customers-heading"><span id="customersCount">0 customers recorded from orders</span><input id="customerSearch" type="search" placeholder="Search name / phone / email..."></div>
 <div class="customers-table-wrap"><div class="customers-table-head"><span>CUSTOMER</span><span>PHONE</span><span>EMAIL</span><span>ORDERS</span><span>TOTAL SPENT</span></div><div id="customersList" class="customers-table-body"></div></div>`);
 $('customerSearch').addEventListener('input',renderCustomers);
}
function mountSettings(){
 panel('status','STORE VISIBILITY','Coming Soon Mode<span>.</span>',`<p class="store-status-description">Turn on Coming Soon to hide shopping from visitors while keeping admin access. Your admin dashboard stays available. Changes are saved to Firebase and apply across devices.</p><div class="store-status-control"><div class="store-status-copy"><h3 id="storeStatusTitle">Store is LIVE</h3><p id="storeStatusDescription">Visitors can browse and shop on your storefront.</p></div><div class="store-status-actions"><button type="button" class="btn outline" id="statusTurnOff">TURN OFF</button><button type="button" class="btn dark" id="statusTurnOn">TURN ON</button></div></div><p id="statusFeedback" role="status"></p>`);
 panel('homepage','HOMEPAGE CONTENT','Edit homepage<span>.</span>',`<form id="homepageForm" class="admin-form"><h3>Announcement bar</h3><input name="announcementText" placeholder="Announcement text"><label><input name="announcementEnabled" type="checkbox"> Show announcement bar</label><h3>Hero section</h3><input name="eyebrow" placeholder="Small heading"><input name="headline" placeholder="Main headline"><textarea name="description" placeholder="Hero description"></textarea><input name="buttonText" placeholder="Button text"><input name="heroImage" placeholder="Hero image URL"><h3>Featured collection</h3><input name="collectionEyebrow" placeholder="Collection eyebrow"><input name="sectionTitle" placeholder="Collection title"><textarea name="sectionDescription" placeholder="Collection description"></textarea><h3>Promo banner</h3><input name="bannerEyebrow" placeholder="Banner eyebrow"><input name="bannerTitle" placeholder="Banner headline"><textarea name="bannerDescription" placeholder="Banner description"></textarea><input name="bannerButtonText" placeholder="Banner button text"><input name="bannerImage" placeholder="Banner image URL"><h3>Additional homepage section</h3><input name="extraSectionTitle" placeholder="Section title"><textarea name="extraSectionDescription" placeholder="Section description"></textarea><input name="extraSectionImage" placeholder="Section image URL"><input name="extraSectionButtonText" placeholder="Button text"><button class="btn dark">SAVE HOMEPAGE</button><p id="homepageFeedback"></p></form>`);
 panel('contact','CUSTOMER SUPPORT','Contact Us settings<span>.</span>',`<p class="contact-admin-intro">Edit your store contact details here. These details appear on the storefront Contact Us section and are used for WhatsApp order confirmations.</p><div class="contact-admin-badge">STORE CONTACT</div><form id="contactForm" class="admin-form contact-admin-form">
<label>WhatsApp number (international format)<input name="whatsapp" placeholder="2010XXXXXXXX"></label>
<label>Phone number<input name="phone" placeholder="01XXXXXXXXX"></label>
<label>Second phone number<input name="phone2" placeholder="01XXXXXXXXX"></label>
<label>Third phone number<input name="phone3" placeholder="01XXXXXXXXX"></label>
<label>Support email<input name="email" type="email" placeholder="support@example.com"></label>
<label class="contact-full">Store address<input name="address" placeholder="Street, area, city, country"></label>
<label>Working hours<input name="hours" placeholder="Saturday – Thursday, 10 AM – 10 PM"></label>
<label>Google Maps URL<input name="maps" placeholder="https://maps.google.com/..."></label>
<label>Instagram URL<input name="instagram" placeholder="https://www.instagram.com/..."></label>
<label>Facebook URL<input name="facebook" placeholder="https://www.facebook.com/..."></label>
<label>TikTok URL<input name="tiktok" placeholder="https://www.tiktok.com/@..."></label>
<label>Contact heading<input name="contactHeading" placeholder="Get in touch with Floreva"></label>
<label>Contact description<input name="contactDescription" placeholder="We are here to help with your order."></label>
<label class="contact-full contact-notifications"><input name="orderNotifications" type="checkbox"> Enable order notification preference</label>
<button class="btn dark">SAVE CONTACT DETAILS</button><p id="contactFeedback"></p></form>`);
 panel('promos','PAYMENT & DISCOUNTS','InstaPay & Promo Codes<span>.</span>',`
 <section class="payment-settings-panel instapay-settings-panel">
  <div class="payment-settings-heading"><div><div class="dash-eyebrow">PAYMENT GATEWAY</div><h2>InstaPay account settings<span>.</span></h2><p>Set the InstaPay recipient name and transfer number/handle displayed to customers at checkout.</p></div><span class="payment-settings-tag">INSTAPAY</span></div>
  <form id="instapayForm" class="admin-form payment-form-grid">
   <label>Account holder name (اسم المستفيد)<input name="holder" placeholder="Enter account holder name" required></label>
   <label>InstaPay number / handle (رقم أو عنوان التحويل)<input name="handle" placeholder="Phone number or InstaPay username" required></label>
   <button class="btn dark">SAVE INSTAPAY DETAILS</button><p id="instapayFeedback" role="status"></p>
  </form>
 </section>
 <section class="payment-settings-panel promo-settings-panel">
  <div class="payment-settings-heading"><div><div class="dash-eyebrow">DISCOUNTS</div><h2>Promo codes<span>.</span></h2></div><span class="payment-settings-tag">PROMO CODES</span></div>
  <form id="promoForm" class="admin-form payment-form-grid">
   <label>Promo code<input name="code" placeholder="e.g. FLOREVA20" required></label>
   <label>Discount type<select name="type"><option value="percent">Percentage (%)</option><option value="fixed">Fixed amount (EGP)</option></select></label>
   <label>Discount value<input name="value" type="number" min="0" placeholder="e.g. 20 or 150" required></label>
   <label>Expiry date<input name="expiry" type="date"></label>
   <button class="btn dark">CREATE PROMO CODE</button><p id="promoFeedback" role="status"></p>
  </form>
  <div id="promoList" class="admin-list payment-promo-list"></div>
 </section>`);
 panel('delivery','DELIVERY SETTINGS','Rates by governorate<span>.</span>',`<form id="deliveryForm" class="admin-form delivery-grid">${govs.map(g=>`<label>${g}<input type="number" min="0" step="1" name="${g}" placeholder="EGP"></label>`).join('')}<button class="btn dark">SAVE DELIVERY RATES</button><p id="deliveryFeedback"></p></form>`);
 panel('navigation','STOREFRONT HEADER','Navigation menu<span>.</span>',`<form id="navForm" class="admin-form"><input type="hidden" name="id"><input name="label" placeholder="Menu label" required><input name="url" placeholder="Destination URL" required><label><input name="visible" type="checkbox" checked> Show link in store</label><button class="btn dark">SAVE MENU LINK</button><p id="navFeedback"></p></form><div id="navList" class="admin-list"></div>`);
 const bind=(id,key,feedback)=>$(id)?.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));try{await setDoc(doc(db,'settings',key),{value:d,updatedAt:serverTimestamp()},{merge:true});setStatus($(feedback),'Saved to Firebase.')}catch(x){setStatus($(feedback),x.message)}});
 bind('homepageForm','homepage','homepageFeedback');bind('contactForm','contact','contactFeedback');bind('instapayForm','instapay','instapayFeedback');bind('deliveryForm','delivery','deliveryFeedback');
 async function updateStoreStatus(value){
 try{await setDoc(doc(db,'settings','storeStatus'),{value,updatedAt:serverTimestamp()});setStatus($('statusFeedback'),'Store status saved to Firebase.')}
 catch(x){setStatus($('statusFeedback'),x.message)}
}
$('statusTurnOn').onclick=()=>updateStoreStatus('coming-soon');
$('statusTurnOff').onclick=()=>updateStoreStatus('live');
 let editingPromoId=null;
 $('promoForm').addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));try{const item={...(promos.find(p=>p.id===editingPromoId)||{}),...d,value:Number(d.value),id:editingPromoId||crypto.randomUUID(),createdAt:promos.find(p=>p.id===editingPromoId)?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};const next=editingPromoId?promos.map(p=>p.id===editingPromoId?item:p):[...promos,item];await setDoc(doc(db,'settings','promos'),{value:next,updatedAt:serverTimestamp()});promos=next;editingPromoId=null;e.currentTarget.reset();$('promoForm').querySelector('button[type="submit"]').textContent='CREATE PROMO CODE';setStatus($('promoFeedback'),item.updatedAt&&item.createdAt!==item.updatedAt?'Promo updated.':'Promo saved.');renderPromos()}catch(x){setStatus($('promoFeedback'),x.message)}});
 $('promoList').addEventListener('click',async e=>{const b=e.target.closest('[data-promo-action]');if(!b)return;const p=promos.find(x=>x.id===b.dataset.id);if(!p)return;if(b.dataset.promoAction==='edit'){editingPromoId=p.id;const form=$('promoForm');form.elements.code.value=p.code||'';form.elements.type.value=p.type||'percent';form.elements.value.value=p.value??'';form.elements.expiry.value=p.expiry||'';form.querySelector('button[type="submit"]').textContent='UPDATE PROMO CODE';setStatus($('promoFeedback'),'Editing '+p.code);form.scrollIntoView({behavior:'smooth',block:'center'});form.elements.code.focus();return}if(b.dataset.promoAction==='delete'&&confirm('Delete promo code '+p.code+'?')){try{const next=promos.filter(x=>x.id!==p.id);await setDoc(doc(db,'settings','promos'),{value:next,updatedAt:serverTimestamp()});promos=next;renderPromos();setStatus($('promoFeedback'),'Promo deleted.')}catch(x){setStatus($('promoFeedback'),x.message)}}});
 $('navForm').addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));d.visible=$('navForm').elements.visible.checked;try{const next=d.id?navItems.map(n=>n.id===d.id?{...n,...d}:n):[...navItems,{...d,id:crypto.randomUUID(),order:navItems.length}];await setDoc(doc(db,'settings','navigation'),{value:next,updatedAt:serverTimestamp()});e.currentTarget.reset();setStatus($('navFeedback'),'Menu link saved.')}catch(x){setStatus($('navFeedback'),x.message)}});
 $('navList').addEventListener('click',async e=>{const b=e.target.closest('[data-nav-action]');if(!b)return;const n=navItems.find(x=>x.id===b.dataset.id);if(!n)return;try{if(b.dataset.navAction==='delete'&&confirm('Delete link?'))navItems=navItems.filter(x=>x.id!==n.id);if(b.dataset.navAction==='toggle')navItems=navItems.map(x=>x.id===n.id?{...x,visible:!x.visible}:x);if(b.dataset.navAction==='edit'){const label=prompt('Label',n.label);if(label===null)return;const url=prompt('URL',n.url);if(url===null)return;navItems=navItems.map(x=>x.id===n.id?{...x,label,url}:x)}if(b.dataset.navAction==='up'||b.dataset.navAction==='down'){const sorted=[...navItems].sort((a,b)=>(a.order||0)-(b.order||0)),i=sorted.findIndex(x=>x.id===n.id),j=i+(b.dataset.navAction==='up'?-1:1);if(j<0||j>=sorted.length)return;const other=sorted[j];navItems=sorted;[navItems[i],navItems[j]]=[navItems[j],navItems[i]];navItems=navItems.map((x,k)=>({...x,order:k}))}await setDoc(doc(db,'settings','navigation'),{value:navItems,updatedAt:serverTimestamp()});renderNavigation()}catch(x){alert(x.message)}});
}
let navItems=[],promos=[];
function renderSettings(){applySectionVisibility();const s=settings.storeStatus?.value;const isComingSoon=s==='coming-soon';const title=$('storeStatusTitle'),desc=$('storeStatusDescription');if(title)title.textContent=isComingSoon?'Coming Soon is ON':'Store is LIVE';if(desc)desc.textContent=isComingSoon?'Visitors see the Coming Soon page. Admin access remains available.':'Your storefront is visible and customers can browse and shop.';const on=$('statusTurnOn'),off=$('statusTurnOff');if(on)on.setAttribute('aria-pressed',String(isComingSoon));if(off)off.setAttribute('aria-pressed',String(!isComingSoon));promos=settings.promos?.value||[];navItems=Array.isArray(settings.navigation?.value)?settings.navigation.value:[{id:'default-products',label:'المنتجات',url:'#products',visible:true,order:0},{id:'default-about',label:'عن Floreva',url:'#about',visible:true,order:1},{id:'default-contact',label:'تواصل معنا',url:'#contact',visible:true,order:2}];if(!settings.navigation){setDoc(doc(db,'settings','navigation'),{value:navItems,updatedAt:serverTimestamp()}).catch(e=>console.error('Could not initialize navigation links:',e));}renderPromos();renderNavigation();for(const [id,key] of [['homepageForm','homepage'],['contactForm','contact'],['instapayForm','instapay'],['deliveryForm','delivery']]){const form=$(id),v=settings[key]?.value;if(form&&v)Object.entries(v).forEach(([k,val])=>{if(form.elements[k]){if(form.elements[k].type==='checkbox')form.elements[k].checked=!!val;else form.elements[k].value=val??''}})}}
function renderPromos(){const el=$('promoList');if(!el)return;const today=new Date();today.setHours(0,0,0,0);el.innerHTML=promos.map(p=>{const expired=!!p.expiry&&new Date(p.expiry+'T00:00:00')<today;const expiryLabel=p.expiry?(expired?'EXPIRED':'Expires: '+p.expiry):'No expiry date';return `<article class="admin-item promo-item"><div class="promo-item-main"><b>${esc(p.code)}</b><strong class="promo-discount">${esc(p.value)} ${p.type==='percent'?'%':'EGP'} OFF</strong><small class="promo-expiry ${expired?'is-expired':'is-active'}">${expiryLabel}</small></div><div class="promo-item-actions"><button type="button" data-promo-action="edit" data-id="${esc(p.id)}">EDIT</button><button type="button" class="delete" data-promo-action="delete" data-id="${esc(p.id)}">DELETE</button></div></article>`}).join('')||'<p class="promo-empty">No promo codes created yet.</p>'}
function renderNavigation(){const el=$('navList');if(el)el.innerHTML=navItems.sort((a,b)=>(a.order||0)-(b.order||0)).map(n=>`<div class="admin-item"><div><b>${esc(n.label)}</b><small>${esc(n.url)} · ${n.visible?'Visible':'Hidden'}</small></div><div><button data-nav-action="up" data-id="${n.id}">↑</button><button data-nav-action="down" data-id="${n.id}">↓</button><button data-nav-action="edit" data-id="${n.id}">EDIT</button><button data-nav-action="toggle" data-id="${n.id}">${n.visible?'HIDE':'SHOW'}</button><button class="delete" data-nav-action="delete" data-id="${n.id}">DELETE</button></div></div>`).join('')||'<p>No menu links.</p>'}
function refreshDashboard(){
 const low=products.filter(p=>Number(p.stock||0)<=3),pending=orders.filter(o=>!['delivered','cancelled'].includes(String(o.status||'pending').toLowerCase()));
 const stats=document.querySelectorAll('#dashboardView .admin-stat');if(stats[0])stats[0].querySelector('strong').textContent=products.length;if(stats[1])stats[1].querySelector('strong').textContent=categories.length;if(stats[2]){stats[2].querySelector('strong').textContent=pending.length;stats[2].querySelector('span').textContent='Orders needing attention'}if(stats[3]){stats[3].querySelector('strong').textContent=low.length;stats[3].querySelector('span').textContent='Low / out of stock'}if(stats[4]){stats[4].querySelector('strong').textContent='FIRESTORE';stats[4].querySelector('span').textContent='Cloud data sync'}
 const host=$('dashProductNote');if(host)host.textContent=products.length+' products · '+orders.length+' total orders · '+low.length+' low-stock items';
 let recent=$('recentOrdersAdmin');if(!recent){recent=document.createElement('div');recent.id='recentOrdersAdmin';recent.className='admin-list';$('dashboardView')?.querySelector('.admin-panel')?.appendChild(recent)}recent.innerHTML=orders.slice(0,5).map(o=>`<div class="admin-item"><b>${esc(o.customer?.name||'Customer')}</b><span>#${esc(o.id)} · ${money(o.total)} · ${esc(o.status||'pending')}</span></div>`).join('')||'<p>No orders yet.</p>';
 renderProducts();renderOrders();renderCustomers();renderCategories();renderPromos();renderNavigation();
}

// Global visibility controls for curated storefront sections
const featuredToggle=$('showFeaturedSection'), arrivalsToggle=$('showNewArrivalsSection');
function applySectionVisibility(){const cfg=settings.storefrontSections?.value||{};if(featuredToggle)featuredToggle.checked=cfg.featuredVisible!==false;if(arrivalsToggle)arrivalsToggle.checked=cfg.newArrivalsVisible!==false;}
async function saveSectionVisibility(){if(!featuredToggle||!arrivalsToggle)return;const feedback=$('sectionVisibilityFeedback');if(feedback)feedback.textContent='Saving…';try{await setDoc(doc(db,'settings','storefrontSections'),{value:{featuredVisible:featuredToggle.checked,newArrivalsVisible:arrivalsToggle.checked},updatedAt:serverTimestamp()},{merge:true});if(feedback)feedback.textContent='Saved successfully.';}catch(e){if(feedback)feedback.textContent='Save failed: '+e.message;}}
$('saveSectionVisibility')?.addEventListener('click',saveSectionVisibility);
onAuthStateChanged(auth,async user=>{if(!user){location.replace('login.html?denied=1');return}try{const snap=await getDoc(doc(db,'users',user.uid));if(!snap.exists()||snap.data().role!=='admin'){location.replace('login.html?denied=1');return}if($('accountEmail'))$('accountEmail').textContent=user.email||'Admin';mountCategories();mountProducts();mountOrders();mountCustomers();mountSettings();
 onSnapshot(collection(db,'products'),s=>{products=s.docs.map(d=>({id:d.id,...d.data()}));refreshDashboard()});
 onSnapshot(collection(db,'categories'),s=>{categories=s.docs.map(d=>({id:d.id,...d.data()}));syncProductCategoryOptions();refreshDashboard()});
 onSnapshot(query(collection(db,'orders'),orderBy('createdAt','desc')),s=>{orders=s.docs.map(d=>({id:d.id,...d.data()}));refreshDashboard()},e=>console.error(e));
 onSnapshot(collection(db,'settings'),s=>{settings=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));renderSettings()});
 }catch(e){console.error(e);alert('تعذر التحقق من صلاحية الإدارة: '+e.message)}});
