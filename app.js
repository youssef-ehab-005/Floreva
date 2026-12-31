import {db,auth} from './firebase.js';
import {collection,addDoc,updateDoc,deleteDoc,doc,onSnapshot,query,orderBy,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

let products=[];
const cartKey='floreva_cart',getCart=()=>JSON.parse(localStorage.getItem(cartKey)||'[]'),money=n=>Number(n)>0?Number(n).toLocaleString('en-US')+' ج.م':'السعر عند الطلب';
const seed=[
{id:'cleanser',name:'غسول الوجه',title:'Face Cleanser',category:'العناية بالبشرة',image:'assets/p-cleanser.jpg',price:0,description:'منتج للعناية بالبشرة.'},
{id:'hairset',name:'مجموعة العناية بالشعر',title:'Hair Care Set',category:'العناية بالشعر',image:'assets/p-hairset.jpg',price:0,description:'مجموعة للعناية بالشعر.'},
{id:'lipbalm',name:'مرطب الشفاه',title:'Lip Balm',category:'العناية بالبشرة',image:'assets/p-lipbalm.jpg',price:0,description:'مرطب للشفاه.'},
{id:'marshmallow',name:'مارشميلو',title:'Marshmallow',category:'منتجات متنوعة',image:'assets/p-marshmallow.jpg',price:0,description:'منتج Floreva.'},
{id:'protein',name:'بروتين',title:'Protein',category:'العناية بالشعر',image:'assets/p-protein.jpg',price:0,description:'منتج للعناية بالشعر.'},
{id:'shampoo',name:'شامبو',title:'Shampoo',category:'العناية بالشعر',image:'assets/p-shampoo.jpg',price:0,description:'شامبو للعناية بالشعر.'},
{id:'whitening',name:'كريم تفتيح',title:'Whitening Cream',category:'العناية بالبشرة',image:'assets/p-whitening.jpg',price:0,description:'كريم للعناية بالبشرة.'},
{id:'blush',name:'بلاشر',title:'Blush',category:'المكياج',image:'assets/product-blush.jpg',price:0,description:'منتج مكياج.'},
{id:'cream',name:'كريم',title:'Cream',category:'العناية بالبشرة',image:'assets/product-cream.jpg',price:0,description:'كريم للعناية.'},
{id:'lipstick',name:'أحمر شفاه',title:'Lipstick',category:'المكياج',image:'assets/product-lipstick.jpg',price:0,description:'منتج مكياج.'},
{id:'mascara',name:'ماسكارا',title:'Mascara',category:'المكياج',image:'assets/product-mascara.jpg',price:0,description:'منتج مكياج.'},
{id:'palette',name:'باليت',title:'Palette',category:'المكياج',image:'assets/product-palette.jpg',price:0,description:'منتج مكياج.'},
{id:'perfume',name:'عطر',title:'Perfume',category:'العطور',image:'assets/product-perfume.jpg',price:0,description:'عطر Floreva.'},
{id:'serum',name:'سيروم',title:'Serum',category:'العناية بالبشرة',image:'assets/product-serum.jpg',price:0,description:'سيروم للعناية بالبشرة.'}];
window.getFlorevaProducts=()=>products;window.florevaSeedProducts=seed;
window.florevaSaveProduct=(data,id)=>id?updateDoc(doc(db,'products',id),{...data,updatedAt:serverTimestamp()}):addDoc(collection(db,'products'),{...data,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
window.florevaDeleteProduct=id=>deleteDoc(doc(db,'products',id));
window.florevaUploadProductImage=async file=>{const image=await createImageBitmap(file);const scale=Math.min(1,900/Math.max(image.width,image.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close();let quality=.72,data=canvas.toDataURL('image/webp',quality);while(data.length>800000&&quality>.3){quality-=.08;data=canvas.toDataURL('image/webp',quality)}if(data.length>900000)throw new Error('الصورة كبيرة جداً؛ اختر صورة أصغر.');return data};
