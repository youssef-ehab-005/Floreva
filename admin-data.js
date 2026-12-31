import {auth,db} from './firebase.js';
import {onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {collection,doc,getDoc,setDoc,onSnapshot,query,orderBy} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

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
  onSnapshot(collection(db,'products'),s=>{products=s.docs.map(d=>({id:d.id,...d.data()}));refreshDashboard()},e=>console.error(e));
  onSnapshot(query(collection(db,'orders'),orderBy('createdAt','desc')),s=>{orders=s.docs.map(d=>d.data());refreshDashboard()},e=>console.error(e));
  onSnapshot(collection(db,'settings'),s=>{settings=Object.fromEntries(s.docs.map(d=>[d.id,d.data().value]));applySettings()},e=>console.error(e));
 }catch(e){console.error(e);alert('تعذر التحقق من صلاحية الإدارة: '+e.message)}
});
