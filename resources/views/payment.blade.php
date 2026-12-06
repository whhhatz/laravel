<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}"><meta name="theme-color" content="#171518">
  <title>Payment — Nightloom</title><link rel="stylesheet" href="/store.css?v=14">
  <style>
    *{box-sizing:border-box}.pay-page{min-height:100vh;background:#f4f2eb;color:#171518}.pay-top{height:76px;background:#171518;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 6vw}.pay-logo{font-size:25px;font-weight:900;letter-spacing:-.08em;color:#e5a3aa}.pay-top a{color:#fff;text-decoration:none;font-size:12px;letter-spacing:.12em;text-transform:uppercase}.pay-wrap{max-width:1100px;margin:0 auto;padding:54px 24px 80px}.pay-eyebrow{font:700 11px ui-monospace,monospace;letter-spacing:.2em;color:#8b3447}.pay-title{font-size:clamp(38px,6vw,68px);letter-spacing:-.06em;line-height:.95;margin:14px 0}.pay-sub{color:#6c6861;margin:15px 0 38px}.pay-grid{display:grid;grid-template-columns:1.35fr .8fr;gap:28px;align-items:start}.pay-card{background:#fff;padding:30px;border:1px solid #dedbd2;box-shadow:0 14px 40px #21191a0b}.pay-card h2{font-size:21px;margin:0 0 8px}.pay-card .hint{font-size:13px;color:#77736c;margin:0 0 22px}.method{display:flex;align-items:center;gap:15px;padding:17px;margin:10px 0;border:1px solid #dedbd2;cursor:pointer;transition:.18s}.method:has(input:checked){border:2px solid #70263a;background:#fff9f6;padding:16px}.method input{accent-color:#70263a;width:18px;height:18px}.method-mark{width:66px;height:42px;display:grid;place-items:center;background:#f0eee8;color:#70263a;font-size:11px;font-weight:900;letter-spacing:.04em}.method-copy{display:grid;gap:4px}.method-copy strong{font-size:15px}.method-copy small{color:#77736c;font-size:12px;line-height:1.4}.pay-total{display:flex;justify-content:space-between;align-items:center;border-top:1px solid #dedbd2;padding-top:20px;margin-top:22px;font-weight:700}.pay-total strong{font-size:24px}.reference{margin-top:20px;padding:14px;background:#f1efe9;font:11px ui-monospace,monospace;overflow-wrap:anywhere}.pay-submit{width:100%;border:0;background:#70263a;color:#fff;padding:17px;margin-top:22px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}.pay-submit:hover{background:#4f1b2a}.pay-submit:disabled{opacity:.55;cursor:wait}.secure-note{font-size:11px;line-height:1.6;color:#77736c;margin-top:15px}.pay-error{color:#a51f37;font-size:13px}.back-link{display:inline-block;margin-top:24px;color:#70263a;text-decoration:none;font-size:13px}.order-success{padding:22px;background:#f0eee8;margin-top:18px}.order-success strong{display:block;margin:8px 0;font-size:18px;overflow-wrap:anywhere}@media(max-width:760px){.pay-wrap{padding:38px 16px}.pay-grid{grid-template-columns:1fr}.pay-card{padding:22px}.pay-top{padding:0 18px}}
  </style>
</head>
<body class="pay-page">
<header class="pay-top"><a class="pay-logo" href="/">NIGHTLOOM</a><a href="/">← Back to store</a></header>
<main class="pay-wrap">
  <p class="pay-eyebrow">NIGHTLOOM / CHECKOUT</p><h1 class="pay-title">Choose how<br>to pay<span style="color:#8b3447">.</span></h1>
  <p class="pay-sub">One last step. Select your preferred payment method to confirm your order.</p>
  <div class="pay-grid">
    <section class="pay-card"><h2>Payment method</h2><p class="hint">Choose one option below.</p>
      <form id="payment-form">
        <label class="method"><input type="radio" name="payment_method" value="Cash on Delivery" checked><span class="method-mark">CASH</span><span class="method-copy"><strong>Cash on Delivery</strong><small>Pay cash to the delivery staff when your order arrives.</small></span></label>
        <label class="method"><input type="radio" name="payment_method" value="ABA Pay"><span class="method-mark">ABA PAY</span><span class="method-copy"><strong>ABA Pay</strong><small>Our team will contact you with official ABA payment instructions.</small></span></label>
        <label class="method"><input type="radio" name="payment_method" value="ACLEDA"><span class="method-mark">ACLEDA</span><span class="method-copy"><strong>ACLEDA</strong><small>Our team will confirm the official ACLEDA payment details.</small></span></label>
        <label class="method"><input type="radio" name="payment_method" value="KHQR"><span class="method-mark">KHQR</span><span class="method-copy"><strong>KHQR</strong><small>Our team will provide the official KHQR payment instructions.</small></span></label>
        <button class="pay-submit" type="submit">Confirm payment method →</button><p class="pay-error" id="error" role="alert"></p>
      </form>
    </section>
    <aside class="pay-card"><h2>Order summary</h2><p class="hint">Your order is almost confirmed.</p>
      <div class="pay-total"><span>Order total</span><strong>${{ number_format($order->total_cents / 100, 2) }}</strong></div>
      <div class="reference">ORDER REFERENCE<br><strong>{{ $order->reference }}</strong></div>
      <p class="secure-note">Online payment methods are not automatically charged on this demo store. For ABA Pay, ACLEDA and KHQR, the Nightloom team will provide official payment details. Never send money to an unverified account.</p>
    </aside>
  </div>
  <a class="back-link" href="/">← Continue shopping</a>
</main>
<script>
const form=document.getElementById('payment-form');
form.addEventListener('submit',async event=>{
 event.preventDefault();const button=form.querySelector('button');button.disabled=true;document.getElementById('error').textContent='';
 try{
  const response=await fetch('/orders/{{ $order->reference }}/payment',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','X-CSRF-TOKEN':document.querySelector('meta[name=csrf-token]').content},body:JSON.stringify({payment_method:new FormData(form).get('payment_method')})});
  const result=await response.json();if(!response.ok)throw new Error(result.message||Object.values(result.errors||{}).flat()[0]||'Could not save payment method.');
  const method=result.payment_method;form.innerHTML=`<div class="order-success"><p class="pay-eyebrow">ORDER RECEIVED</p><h2>Thank you.</h2><p>Your order has been created successfully.</p><strong>${method}</strong><p>${method==='Cash on Delivery'?'Pay the delivery staff when your order arrives.':'Our team will contact you with official '+method+' payment instructions. Payment is pending confirmation.'}</p><p>Reference: {{ $order->reference }}</p></div><a class="pay-submit" style="display:block;text-align:center;text-decoration:none" href="/">Continue shopping</a>`;
 }catch(error){document.getElementById('error').textContent=error.message;button.disabled=false;}
});
</script>
</body></html>
