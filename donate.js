/* Donation settings: fill in your own details. Leave a value empty to hide that option. */
const DONATE={
  upiId:'isnishant@ybl',                 /* your UPI ID, e.g. name@bank */
  payeeName:'WallPrint',
  link:''                   /* optional https payment page (PayPal, Razorpay, …) */
};

(function(){
'use strict';
const $=id=>document.getElementById(id),box=$('donate-box'),note=$('donate-note');
let amount=100;
const upiOk=()=>/^[\w.\-]{2,}@[a-zA-Z][\w.\-]+$/.test(DONATE.upiId);
const linkOk=()=>/^https:\/\//i.test(DONATE.link);
function render(){
  const upi=upiOk();
  $('donate-upi').hidden=!upi;$('donate-link').hidden=!linkOk();
  note.textContent=upi||linkOk()?'':'Donations are not set up yet.';
  if(linkOk())$('donate-link').href=DONATE.link;
  if(!upi)return;
  const url=`upi://pay?pa=${DONATE.upiId}&pn=${encodeURIComponent(DONATE.payeeName)}&cu=INR${amount?'&am='+amount:''}`;
  const qr=qrcode(0,'M');qr.addData(url);qr.make();
  $('donate-qr').src=qr.createDataURL(5,20);
  $('donate-pay').href=url;$('donate-id').textContent=DONATE.upiId;
  box.querySelectorAll('[data-amount]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.amount===amount));
}
document.querySelectorAll('.donate-open').forEach(b=>b.onclick=()=>{render();box.showModal();});
box.querySelectorAll('[data-amount]').forEach(b=>b.onclick=()=>{amount=+b.dataset.amount;render();});
$('donate-close').onclick=()=>box.close();
box.onclick=ev=>{if(ev.target===box)box.close();};
$('donate-copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(DONATE.upiId);note.textContent='UPI ID copied.';}
  catch{note.textContent='Could not copy. Select the UPI ID and copy it yourself.';}
};
})();
