import {db} from '../firebase.js';
import {collection,doc,getDoc,addDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const $=id=>document.getElementById(id),money=n=>'EGP '+Number(n||0).toLocaleString('en-US');
const govs=['Cairo','Giza','Alexandria','Qalyubia','Sharqia','Dakahlia','Gharbia','Monufia','Beheira','Kafr El Sheikh','Damietta','Port Said','Ismailia','Suez','North Sinai','South Sinai','Fayoum','Beni Suef','Minya','Assiut','Sohag','Qena','Luxor','Aswan','Red Sea','New Valley','Matrouh'];
let cart=[],settings={},promos=[],subtotal=0,delivery=0,discount=0,appliedPromo=null;
function readCart(){try{const v=JSON.parse(localStorage.getItem('floreva_cart')||'[]');return Array.isArray(v)?v:[]}catch{return []}}
function render(){
 cart=readCart();subtotal=cart.reduce((s,x)=>s+(Number(x.price)||0)*(Number(x.qty)||1),0);
 $('cartCount').textContent=cart.reduce((s,x)=>s+(Number(x.qty)||1),0);
 $('checkoutItems').innerHTML=cart.map(x=>'<div class="checkout-item">'+(x.image?'<img src="'+x.image+'" alt="">':'')+'<span>'+String(x.name||'Product')+' × '+(Number(x.qty)||1)+'</span><b>'+money((Number(x.price)||0)*(Number(x.qty)||1))+'</b></div>').join('')||'<p>Your bag is empty. <a href="index.html#products">Shop products</a></p>';
 const gov=$('governorate');gov.innerHTML='<option value="">Select governorate *</option>'+govs.map(g=>'<option>'+g+'</option>').join('');
 updateTotals();
}
function updateTotals(){const rate=Number(settings.delivery?.value?.[$('governorate').value]||0);delivery=rate;const base=Math.max(0,subtotal-discount);$('subtotal').textContent=money(subtotal);$('delivery').textContent=money(delivery);$('discount').textContent='− '+money(discount);$('total').textContent=money(base+delivery)}
function applyPromo(){const code=$('promoCode').value.trim().toUpperCase(),p=promos.find(x=>String(x.code||'').toUpperCase()===code);if(!p){appliedPromo=null;discount=0;$('promoMessage').textContent='Invalid promo code.';updateTotals();return}if(p.expiry&&new Date(p.expiry+'T23:59:59')<new Date()){appliedPromo=null;discount=0;$('promoMessage').textContent='This promo code has expired.';updateTotals();return}appliedPromo=p;discount=p.type==='percent'?Math.min(subtotal,subtotal*Number(p.value)/100):Math.min(subtotal,Number(p.value));$('promoMessage').textContent='Promo applied successfully.';updateTotals()}
function renderInstaPayInfo(){
 const info=$('instapayInfo');
 if(!info)return;
 const data=settings.instapay||{};
 info.replaceChildren();
 if(!data.holder&&!data.handle){
  const note=document.createElement('p');note.textContent='InstaPay details are not available yet. Please contact the store.';info.append(note);return;
 }
 const heading=document.createElement('strong');heading.textContent='Transfer to this InstaPay account';info.append(heading);
 [['Beneficiary name',data.holder],['InstaPay number / username',data.handle]].forEach(([label,value])=>{
  if(!value)return;
  const row=document.createElement('div');row.className='instapay-detail-row';
  const key=document.createElement('span');key.textContent=label;
  const val=document.createElement('b');val.textContent=String(value);
  row.append(key,val);info.append(row);
 });
 const note=document.createElement('small');note.textContent='After completing the transfer, please send a screenshot of your payment confirmation to us on WhatsApp.';info.append(note);
}
async function loadSettings(){
 try{
  const snap=await getDoc(doc(db,'settings','delivery'));if(snap.exists())settings.delivery=snap.data();
  const ps=await getDoc(doc(db,'settings','promos'));if(ps.exists())promos=ps.data().value||[];
  const ip=await getDoc(doc(db,'settings','instapay'));if(ip.exists())settings.instapay=ip.data().value||ip.data();
  $('governorate').innerHTML='<option value="">Select governorate *</option>'+govs.map(g=>'<option>'+g+'</option>').join('');
  renderInstaPayInfo();
 }catch(e){console.error(e)}
 updateTotals();
}
function syncPaymentMethod(){
 const selected=document.querySelector('[name="paymentMethod"]:checked');
 $('instapayInfo').hidden=selected?.value!=='InstaPay';
}
$('governorate').addEventListener('change',updateTotals);$('applyPromo').addEventListener('click',applyPromo);
document.querySelectorAll('[name="paymentMethod"]').forEach(x=>x.addEventListener('change',syncPaymentMethod));syncPaymentMethod();
$('checkoutForm').addEventListener('submit',async e=>{e.preventDefault();if(!cart.length){$('checkoutFeedback').textContent='Your bag is empty.';return}const form=e.currentTarget;if(!form.reportValidity())return;const d=Object.fromEntries(new FormData(form));const button=$('placeOrder');button.disabled=true;button.textContent='PLACING ORDER...';$('checkoutFeedback').textContent='';
try{const items=cart.map(x=>({id:String(x.id||x.productId||''),name:String(x.name||'Product'),price:Number(x.price)||0,quantity:Number(x.qty)||1,image:String(x.image||''),category:String(x.category||'')}));const order={customer:{name:d.name.trim(),phone:d.phone.trim(),email:d.email.trim(),address:d.address.trim(),city:d.city.trim(),governorate:d.governorate,country:'Egypt'},items,subtotal,delivery,discount,total:Math.max(0,subtotal-discount)+delivery,promoCode:appliedPromo?.code||'',paymentMethod:d.paymentMethod,status:'pending',createdAt:serverTimestamp()};const ref=await addDoc(collection(db,'orders'),order);localStorage.removeItem('floreva_cart');$('checkoutFeedback').textContent='Order placed successfully. Order ID: '+ref.id;form.reset();$('governorate').value='';render();button.textContent='ORDER PLACED ✓'}catch(err){console.error(err);$('checkoutFeedback').textContent='Could not place order: '+err.message;button.disabled=false;button.textContent='PLACE ORDER'}});
render();loadSettings();