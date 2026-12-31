import {auth,db} from './firebase.js';
import {onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {collection,doc,getDoc,setDoc,addDoc,updateDoc,deleteDoc,onSnapshot,query,orderBy,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Number(n||0).toLocaleString('ar-EG')+' ج.م';
let products=[],orders=[],settings={};
const sections=[
 ['status','حالة المتجر','storeStatus','هل المتجر يستقبل الطلبات؟','select','open'],
 ['homepage','الصفحة الرئيسية','homepage','عنوان الصفحة الرئيسية','text','Floreva — جمالك يبدأ بالعناية'],
 ['contact','التواصل','contact','رقم واتساب (بصيغة دولية بدون +)','text','201096173410'],
 ['promos','العروض وطرق الدفع','promos','رابط InstaPay أو تعليمات الدفع','text',''],
 ['delivery','التوصيل','delivery','رسوم التوصيل بالجنيه','number','0'],
 ['customize','تخصيص المتجر','customize','لون الهوية (HEX)','text','#a94e63'],
 ['navigation','قائمة التنقل','navigation','روابط القائمة (كل رابط في سطر: الاسم | الرابط)','textarea','المنتجات | #products\nعن Floreva | #about\nتواصل معنا | #contact']
];
let categories=[];
function mountCategories(){
 const host=$('categoriesView');if(!host||$('categoryManagerForm'))return;
 const panel=host.querySelector('.admin-panel');if(!panel)return;
 panel.innerHTML=`
  <div class="dash-eyebrow">STORE CATEGORIES</div>
  <div class="category-manager-head"><h2>Manage categories<span>.</span></h2><label class="category-page-label">MANAGE PAGE <select id="categoryPage"><option value="ALL">ALL</option><option value="العناية بالبشرة">العناية بالبشرة</option><option value="العناية بالشعر">العناية بالشعر</option><option value="المكياج">المكياج</option><option value="العطور">العطور</option></select></label></div>
  <form id="categoryManagerForm" class="category-manager-form">
   <input name="name" placeholder="e.g. Skin Care / Face Care" required>
   <input name="nameAr" placeholder="اسم القسم بالعربية (اختياري)">
   <button class="btn category-add-btn" type="submit">ADD CATEGORY</button>
   <p class="category-feedback" role="status"></p>
  </form>
  <div id="categoryManagerList" class="category-manager-list"><p>Loading categories...</p></div>`;
 const form=$('categoryManagerForm');
 form.addEventListener('submit',async e=>{
  e.preventDefault();const name=form.elements.name.value.trim(),nameAr=form.elements.nameAr.value.trim(),page=$('categoryPage').value;
  if(!name)return;const feedback=form.querySelector('.category-feedback');
  try{await addDoc(collection(db,'categories'),{name,nameAr,page,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});form.reset();feedback.textContent='Category added successfully.'}
  catch(err){feedback.textContent='Could not save category: '+err.message}
 });
 $('categoryManagerList').addEventListener('click',async e=>{
  const btn=e.target.closest('button[data-action]');if(!btn)return;const id=btn.dataset.id,cat=categories.find(x=>x.id===id);if(!cat)return;
  if(btn.dataset.action==='delete'){if(!confirm('Delete this category?'))return;try{await deleteDoc(doc(db,'categories',id))}catch(err){alert('Could not delete category: '+err.message)}}
  if(btn.dataset.action==='edit'){
   const name=prompt('Category name (English)',cat.name||'');if(name===null)return;
   const nameAr=prompt('Category name in Arabic',cat.nameAr||'');if(nameAr===null)return;
   const page=prompt('Manage page (ALL / العناية بالبشرة / العناية بالشعر / المكياج / العطور)',cat.page||'ALL');if(page===null)return;
   try{await updateDoc(doc(db,'categories',id),{name:name.trim(),nameAr:nameAr.trim(),page:page.trim()||'ALL',updatedAt:serverTimestamp()})}catch(err){alert('Could not update category: '+err.message)}
  }
 });
}
function renderCategories(){
 const list=$('categoryManagerList');if(!list)return;
 list.innerHTML=categories.length?categories.map(c=>`<div class="category-row"><div><strong>${esc(c.name)}</strong>${c.nameAr?'<small>'+esc(c.nameAr)+'</small>':''}<small>${esc(c.page||'ALL')}</small></div><div class="category-actions"><button type="button" data-action="edit" data-id="${esc(c.id)}">EDIT</button><button type="button" class="delete" data-action="delete" data-id="${esc(c.id)}">DELETE</button></div></div>`).join(''):'<p class="category-empty">No saved categories yet.</p>';
}
function mountSettings(){
 for(const [view,title,key,label,type,def] of sections){
  const host=$(view+'View');if(!host)continue;
  const form=document.createElement('form');form.className='admin-panel';form.dataset.setting=key;
  form.innerHTML='<div class="dash-eyebrow">FIRESTORE SETTINGS</div><h2>'+title+'</h2><label style="display:block;margin:18px 0 8px">'+label+'</label>'+
   (type==='textarea'?'<textarea name="value" rows="5" style="width:100%;padding:12px">'+esc(def)+'</textarea>':type==='select'?'<select name="value" style="padding:12px;width:100%"><option value="open">مفتوح لاستقبال الطلبات</option><option value="closed">مغلق مؤقتاً</option></select>':'<input name="value" '+(type==='number'?'type="number" min="0"':'type="text"')+' style="width:100%;padding:12px" value="'+esc(def)+'">')+
   '<button class="btn dark" style="margin-top:18px" type="submit">حفظ في Firebase</button><p class="save-result" role="status"></p>';
  host.appendChild(form);
  form.addEventListener('submit',async e=>{e.preventDefault();const value=form.elements.value.value;const result=form.querySelector('.save-result');try{await setDoc(doc(db,'settings',key),{value,updatedAt:new Date()},{merge:true});result.textContent='تم الحفظ في Firestore.';settings[key]=value;}catch(err){result.textContent='تعذر الحفظ: '+err.message}});
 }
}
function refreshDashboard(){
 if($('dashProducts'))$('dashProducts').textContent=products.length;
 if($('dashCategories'))$('dashCategories').textContent=new Set(products.map(p=>p.category).filter(Boolean)).size;
 const pending=orders.filter(o=>!['completed','cancelled','shipped'].includes(o.status||'pending')).length;
 const stats=document.querySelectorAll('#dashboardView .admin-stat');
 if(stats[2]){stats[2].querySelector('strong').textContent=pending;stats[2].querySelector('span').textContent='طلبات تحتاج متابعة';}
 if(stats[3]){stats[3].querySelector('strong').textContent='—';stats[3].querySelector('span').textContent='تتبع المخزون غير مفعّل بعد';}
 const storage=stats[4];if(storage){storage.querySelector('strong').textContent='FIRESTORE';storage.querySelector('span').textContent='البيانات محفوظة على Firebase';}
 const note=$('dashProductNote');if(note)note.textContent='يوجد '+products.length+' منتج محفوظ في Firestore.';
 const cats=$('dashCategoryList');if(cats)cats.innerHTML=[...new Set(products.map(p=>p.category).filter(Boolean))].map(c=>'<div class="admin-item">'+esc(c)+' <span> '+products.filter(p=>p.category===c).length+' منتج</span></div>').join('')||'لا توجد أقسام بعد.';
 const customerBox=$('customersView')?.querySelector('.admin-panel');if(customerBox){let host=$('customerFirestoreList');if(!host){host=document.createElement('div');host.id='customerFirestoreList';customerBox.appendChild(host)}const map=new Map();orders.forEach(o=>{const c=o.customer||{};if(c.phone)map.set(c.phone,{...c,count:(map.get(c.phone)?.count||0)+1})});host.innerHTML='<h3>العملاء من الطلبات</h3>'+([...map.values()].map(c=>'<div class="admin-item"><b>'+esc(c.name||'عميل')+'</b><span>'+esc(c.phone)+' — '+c.count+' طلب</span></div>').join('')||'<p>لا توجد بيانات عملاء بعد.</p>')}
}
function applySettings(){
 for(const [view,title,key,label,type,def] of sections){const f=document.querySelector('[data-setting="'+key+'"]');if(f&&settings[key]!==undefined)f.elements.value.value=settings[key]}
}
onAuthStateChanged(auth,async user=>{
 if(!user){location.replace('login.html?denied=1');return}
 try{const snap=await getDoc(doc(db,'users',user.uid));if(!snap.exists()||snap.data().role!=='admin'){location.replace('login.html?denied=1');return}
  if($('accountEmail'))$('accountEmail').textContent=user.email||'Admin';
  mountSettings();
  mountCategories();
  onSnapshot(collection(db,'products'),s=>{products=s.docs.map(d=>({id:d.id,...d.data()}));refreshDashboard()},e=>console.error(e));
  onSnapshot(collection(db,'categories'),s=>{categories=s.docs.map(d=>({id:d.id,...d.data()}));renderCategories();refreshDashboard()},e=>console.error(e));
  onSnapshot(query(collection(db,'orders'),orderBy('createdAt','desc')),s=>{orders=s.docs.map(d=>d.data());refreshDashboard()},e=>console.error(e));
  onSnapshot(collection(db,'settings'),s=>{settings=Object.fromEntries(s.docs.map(d=>[d.id,d.data().value]));applySettings()},e=>console.error(e));
 }catch(e){console.error(e);alert('تعذر التحقق من صلاحية الإدارة: '+e.message)}
});
