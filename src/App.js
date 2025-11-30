import React, { useState, useEffect } from "react";
import './style.css';


function App() {
  // load session (demo)
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('session') || 'null'); } catch (e) { return null; }
  });
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showDelivery, setShowDelivery] = useState(false);
  const [showTrack, setShowTrack] = useState(false);
  const [trackingId, setTrackingId] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState(null);

  // Load product data
  useEffect(() => {
    fetch("/product.json")
      .then((res) => res.json())
      .then((data) => {
        // map original dollar prices into INR range between 500 and 2000
        const prices = data.map(p => Number(p.price || 0));
        const minP = Math.min(...prices);
        const maxP = Math.max(...prices);
        const mapToINR = (d) => {
          if (maxP === minP) return 1000;
          const ratio = (d - minP) / (maxP - minP);
          return Math.round(500 + ratio * (2000 - 500));
        };
        const enriched = data.map(p => ({ ...p, priceINR: mapToINR(p.price) }));
        setProducts(enriched);
      })
      .catch((err) => console.error("Error loading products:", err));
  }, []);

  // persist cart in localStorage so state survives reloads
  useEffect(() => {
    const saved = localStorage.getItem('cart_v1');
    if (saved) {
      try { setCart(JSON.parse(saved)); } catch (e) { /* ignore */ }
    }
  }, []);

  useEffect(() => {
    try { localStorage.setItem('cart_v1', JSON.stringify(cart)); } catch (e) {}
  }, [cart]);

  // Add to cart
  const addToCart = (product) => {
    setCart((prev) => [...prev, product]);
    // give immediate feedback — open the cart so user sees the addition
    setShowCart(true);
  };

  const removeFromCart = (index) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const clearCart = () => setCart([]);

  // total (USD) removed — we use INR totals only (totalINR) so remove unused variable
  const totalINR = cart.reduce((sum, p) => sum + (p.priceINR || 0), 0).toFixed(0);

  const [paymentMethod, setPaymentMethod] = useState('card'); // 'card' | 'debit' | 'upi'
  const [upiOpen, setUpiOpen] = useState(false);
  const [selectedUpiApp, setSelectedUpiApp] = useState(null);
  const [upiId, setUpiId] = useState('');
  const [apiHealthy, setApiHealthy] = useState(null);
  const [deliveryData, setDeliveryData] = useState(null);
  const [deliveryForm, setDeliveryForm] = useState({
    fullName: '',
    phone: '',
    house: '',
    area: '',
    landmark: '',
    pincode: '',
    district: '',
    state: '',
    country: ''
  });
  const [deliveryError, setDeliveryError] = useState(null);

  const currentRole = session && session.user ? session.user.role : 'customer';

  useEffect(() => {
    let mounted = true;
    async function check() {
      // Avoid using the CRA proxy (which causes proxy messages in the dev server when backend is down).
      // Use explicit backend URL with a sensible default so the app fetches directly and we can show friendly errors.
      const base = process.env.REACT_APP_API_URL || 'http://localhost:4000';
      const url = base + '/api/health';
      try {
        const res = await fetch(url);
        if (!mounted) return;
        if (!res.ok) { setApiHealthy(false); return; }
        const j = await res.json();
        setApiHealthy(Boolean(j && j.ok));
      } catch (e) {
        if (mounted) setApiHealthy(false);
      }
    }
    check();
    const id = setInterval(check, 15000); // poll less frequently to reduce noise when backend is offline
    return () => { mounted = false; clearInterval(id); };
  }, []);

  return (
    <div>
      <header className="header">
        <div className="header-left">
          <h1>🌿 Tribal Handicrafts Platform</h1>
          <p>Supporting Tribal Artisans & Preserving Heritage</p>
        </div>

        <div className="header-right">
          <div className="user-area">
            {session && session.user ? (
              <div className="user-info">
                <div style={{ fontWeight: 700 }}>{session.user.firstName || session.user.email}</div>
                <div style={{ fontSize: 12, color: '#fff', opacity: 0.85 }}>{session.user.role}</div>
                <button className="link" onClick={() => { localStorage.removeItem('session'); setSession(null); }}>Logout</button>
              </div>
            ) : (
              <div>
                <a className="link" href="/login" style={{ color: 'white', fontWeight: 700 }}>Login</a>
              </div>
            )}
          </div>
          <div className="api-status" title={apiHealthy === null ? 'Checking API' : apiHealthy ? 'API is reachable' : 'API not reachable'}>
            <span className={`dot ${apiHealthy ? 'green' : apiHealthy === false ? 'red' : 'gray'}`}></span>
            <span className="api-text">{apiHealthy === null ? 'Checking...' : apiHealthy ? 'API' : 'Offline'}</span>
          </div>
          <div className="cart-icon" onClick={() => setShowCart(true)} aria-label="Open cart">
            🛒 <span className="cart-count">{cart.length}</span>
          </div>
        </div>
      </header>

      <nav className="nav">
        <a href="#home">Home</a>
        <a href="#products">Products</a>
        <a href="#roles">Roles</a>
        <a href="#about">About</a>
        <a href={(process.env.REACT_APP_API_URL || 'http://localhost:4000') + '/admin'} target="_blank" rel="noreferrer">Admin</a>
        <button className="link" onClick={() => { setShowTrack(true); }}>Track</button>
      </nav>

      <div className="container" id="home">
        <h2>Welcome</h2>
        <p>
          Discover authentic, handcrafted items made by skilled tribal artisans.
          Every purchase supports livelihoods and preserves cultural traditions.
        </p>
      </div>

      <div className="container" id="products">
        <h2>Featured Handicrafts</h2>
        <div className="grid">
              {products.map((item) => (
            <div className="card" key={item.name}>
              <img src={item.image} alt={item.name} />
              <h3>{item.name}</h3>
              <p>₹{item.priceINR}</p>
              <button onClick={() => addToCart(item)}>Add to Cart</button>
            </div>
          ))}
        </div>
      </div>

      {showCart && (
        <div className="cart-drawer" role="dialog" aria-label="Shopping cart">
          <div className="cart-content">
            <button className="close-drawer" onClick={() => setShowCart(false)}>×</button>
            <h2>Your Cart</h2>
            {cart.length === 0 ? (
              <p>Your cart is empty.</p>
            ) : (
              <>
                <ul className="cart-list">
                  {cart.map((p, idx) => (
                    <li key={idx} className="cart-item">
                      <div className="cart-item-left">
                        <img src={p.image} alt={p.name} />
                      </div>
                      <div className="cart-item-right">
                        <div className="cart-item-name">{p.name}</div>
                        <div className="cart-item-price">₹{p.priceINR}</div>
                        <button className="small" onClick={() => removeFromCart(idx)}>Remove</button>
                      </div>
                    </li>
                  ))}
                </ul>
                  <div className="cart-summary">
                  <strong>Total:</strong> ₹{totalINR}
                </div>
                <div className="cart-actions">
                  <button onClick={() => {
                    // prefill from session when available
                    if (session && session.user) {
                      setDeliveryForm(f => ({
                        ...f,
                        fullName: session.user.firstName ? `${session.user.firstName} ${session.user.lastName || ''}`.trim() : f.fullName,
                        phone: session.user.mobile || f.phone
                      }));
                    }

                    // Only require delivery info for customers (or if not logged in we assume customer)
                    const role = session && session.user ? session.user.role : 'customer';
                    if (role === 'customer') {
                      setShowDelivery(true);
                    } else {
                      // skip delivery step for non-customer roles and proceed to payment directly
                      setShowCheckout(true);
                    }
                    setShowCart(false);
                  }}>Checkout</button>
                  <button className="alt" onClick={clearCart}>Clear</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showCheckout && (
        <div className="checkout-modal" role="dialog" aria-label="Checkout">
          <div className="checkout-panel">
            <button className="close-drawer" onClick={() => setShowCheckout(false)}>×</button>
            <h2>Checkout</h2>
            {deliveryData ? (
              <div style={{ padding: '8px 12px', borderRadius: 8, background: '#fffdf8', border: '1px solid #efe0d2', marginBottom: 10 }}>
                <div style={{ fontWeight: 700 }}>Deliver to: {deliveryData.fullName} — {deliveryData.phone}</div>
                <div style={{ fontSize: '0.95rem', color: '#444' }}>{deliveryData.house}, {deliveryData.area}{deliveryData.landmark ? ', ' + deliveryData.landmark : ''}, {deliveryData.district} - {deliveryData.pincode}, {deliveryData.state}, {deliveryData.country}</div>
                <div style={{ marginTop: 6 }}><button className="link" onClick={() => { setShowCheckout(false); setShowDelivery(true); }}>Change address</button></div>
              </div>
            ) : (
              <div style={{ marginBottom: 10 }} className="small">{currentRole === 'customer' ? 'No delivery address provided — you will be prompted before payment.' : 'Delivery address is not required for your role.'}</div>
            )}
            <div className="checkout-grid">
              <div className="checkout-main">
                <p>Please enter payment details (demo mode — no real processing).</p>
                <form onSubmit={async (e) => {
                    e.preventDefault();
                    // enforce delivery details for customers (including guests)
                    const role = session && session.user ? session.user.role : 'customer';
                    if (role === 'customer' && !deliveryData) {
                      // close payment panel and prompt delivery step
                      setShowCheckout(false);
                      setShowDelivery(true);
                      setDeliveryError('Delivery address required for customers. Please provide shipping address to continue.');
                      return;
                    }
                    // Handle Cash on Delivery locally
                    if (paymentMethod === 'cod') {
                      // try to persist COD order server-side
                      try {
                        const base = process.env.REACT_APP_API_URL || 'http://localhost:4000';
                        const url = (base ? base + '/api/orders' : '/api/orders');
                        const payload = {
                          orderId: `cod_${Date.now()}`,
                          paymentId: null,
                          amount: Number(totalINR),
                          currency: 'INR',
                          method: 'cod',
                          items: cart.map(i => ({ name: i.name, price: i.priceINR })),
                          delivery: deliveryData || null,
                          status: 'cod_created'
                        };
                        await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                      } catch (e) { console.error('COD persist failed', e); }
                      alert('Order placed successfully — Cash on Delivery selected (demo).');
                      clearCart();
                      setShowCheckout(false);
                      return;
                    }

                    // For card/upI types, request a Razorpay order from backend
                    try {
                      // Use explicit backend URL (prefer REACT_APP_API_URL, otherwise default to localhost:4000)
                      const base = process.env.REACT_APP_API_URL || 'http://localhost:4000';
                      const endpoints = [base + '/api/create-order'];

                      let res = null; let body = null; let lastErr = null;

                      for (let i = 0; i < endpoints.length; i++) {
                        const url = endpoints[i];
                        try {
                          res = await fetch(url, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ amount: Number(totalINR) })
                          });

                          // read as text first so we can detect HTML
                          const text = await res.text();
                          const ctype = (res.headers.get('content-type') || '').toLowerCase();

                          if (!ctype.includes('application/json')) {
                            // returned HTML (likely index.html served by CRA dev server) or text — treat as non-JSON
                            lastErr = new Error(`Non-JSON response from ${url} (status ${res.status}). Response starts with: ${text.slice(0,120).replace(/\n/g,' ')}`);
                            // continue to the next fallback endpoint if available
                            if (i === endpoints.length - 1) throw lastErr;
                            continue;
                          }

                          // parse JSON body
                          body = JSON.parse(text);
                          if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);

                          // success - break out
                          lastErr = null;
                          break;
                        } catch (inner) {
                          lastErr = inner;
                          // if this was the last endpoint, rethrow
                          if (i === endpoints.length - 1) throw inner;
                          // otherwise keep trying next endpoint
                        }
                      }

                      // load razorpay script
                      await new Promise((resolve, reject) => {
                        if (window.Razorpay) return resolve();
                        const s = document.createElement('script');
                        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
                        s.onload = resolve; s.onerror = reject; document.body.appendChild(s);
                      });

                      const options = {
                        key: body.key,
                        amount: body.amount,
                        currency: body.currency,
                        name: 'Tribal Handicrafts',
                        order_id: body.orderId,
                        theme: { color: '#5a3825' },
                        handler: async function(response) {
                          // try to persist order metadata after successful payment
                          try {
                            const payload = {
                              orderId: body.orderId,
                              paymentId: response.razorpay_payment_id,
                              amount: Number(totalINR),
                              currency: body.currency,
                              method: paymentMethod,
                              items: cart.map(i => ({ name: i.name, price: i.priceINR })),
                              upi: paymentMethod === 'upi' ? upiId || selectedUpiApp : null,
                              delivery: deliveryData || null,
                              status: 'paid'
                            };
                            const base = process.env.REACT_APP_API_URL || 'http://localhost:4000';
                            const url = (base ? base + '/api/orders' : '/api/orders');
                            await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                          } catch (e) { console.error('failed to persist order', e); }
                          alert('Payment successful (demo). Payment id: ' + response.razorpay_payment_id);
                          clearCart(); setShowCheckout(false);
                        }
                      };

                      // If UPI selected and user entered an ID, prefill vpa
                      if (paymentMethod === 'upi' && upiId) options.prefill = { vpa: upiId };

                      const rzp = new window.Razorpay(options);
                      rzp.open();
                    } catch (err) {
                      console.error('create-order error:', err);
                      const message = err && err.message ? err.message : String(err);
                      let userMessage = message;
                      if (message && message.toLowerCase().includes('non-json')) {
                        userMessage += '\n\nIt looks like the response was HTML (the React dev server or an error page).';
                        userMessage += ' Make sure the demo server (server/) is running on http://localhost:4000 and that REACT_APP_API_URL or a proxy is set correctly.';
                      } else {
                        userMessage += '\n\nMake sure the backend demo server (server/) is running and reachable, and that REACT_APP_API_URL is pointing to it if necessary.';
                      }
                      alert('Payment failed: ' + userMessage);
                    }
                  }}>
                  <div className="payment-methods">
                    <label className={paymentMethod === 'debit' ? 'active' : ''}>
                      <input type="radio" name="pm" value="debit" checked={paymentMethod === 'debit'} onChange={() => { setPaymentMethod('debit'); setUpiOpen(false); }} /> Debit Card
                    </label>
                    <label className={paymentMethod === 'credit' ? 'active' : ''}>
                      <input type="radio" name="pm" value="credit" checked={paymentMethod === 'credit'} onChange={() => { setPaymentMethod('credit'); setUpiOpen(false); }} /> Credit Card
                    </label>
                    <label className={paymentMethod === 'card' ? 'active' : ''}>
                      <input type="radio" name="pm" value="card" checked={paymentMethod === 'card'} onChange={() => { setPaymentMethod('card'); setUpiOpen(false); }} /> Card (hosted)
                    </label>
                    <label className={paymentMethod === 'upi' ? 'active upi' : 'upi'} onClick={() => { setPaymentMethod('upi'); setUpiOpen(v => !v); }}>
                      <input type="radio" name="pm" value="upi" checked={paymentMethod === 'upi'} onChange={() => { setPaymentMethod('upi'); setUpiOpen(true); }} /> UPI
                      <span className={`arrow ${upiOpen ? 'open' : ''}`} aria-hidden>▾</span>
                    </label>
                  </div>

                    {paymentMethod === 'upi' && (
                    <div className={`upi-dropdown ${upiOpen ? 'open' : ''}`}>
                      <div className="upi-grid">
                        {[
                          { id: 'paytm', name: 'Paytm', src: '/images/paytm.svg' },
                          { id: 'gpay', name: 'Google Pay', src: '/images/gpay.svg' },
                          { id: 'phonepe', name: 'PhonePe', src: '/images/phonepe.svg' },
                          { id: 'bhim', name: 'BHIM', src: '/images/bhim.svg' },
                          { id: 'supermoney', name: 'Supermoney', src: '/images/supermoney.svg' },
                          { id: 'fampay', name: 'famPay', src: '/images/fampay.svg' },
                        ].map(app => (
                          <button type="button" key={app.id} className={`upi-app ${selectedUpiApp === app.id ? 'selected' : ''}`} onClick={() => setSelectedUpiApp(app.id)}>
                            <img src={app.src} alt={app.name} />
                            <div className="upi-name">{app.name}</div>
                          </button>
                        ))}
                      </div>
                      <div style={{ marginTop: '10px' }}>
                        <label>Enter your UPI ID (e.g. name@bank)</label>
                        <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="e.g. username@bank" />
                      </div>
                    </div>
                  )}
                  {/* When card is chosen we don't collect card details in the app — Razorpay checkout will securely collect them. */}
                  { (paymentMethod === 'card' || paymentMethod === 'debit' || paymentMethod === 'credit') && (
                    <div style={{ marginTop: 8, padding: 10, borderRadius: 8, background: '#fff9f4', border: '1px solid #f0e2d7' }}>
                      Your card information is collected securely by Razorpay during checkout.
                    </div>
                  )}
                  <div style={{ marginTop: '10px' }}>
                    <button disabled={currentRole === 'customer' && !deliveryData}>{paymentMethod === 'cod' ? `Place order (₹${totalINR})` : `Pay ₹${totalINR}`}</button>
                    {currentRole === 'customer' && !deliveryData && (
                      <div className="small" style={{ color: '#b44', marginTop: 8 }}>Delivery address required before payment for customers.</div>
                    )}
                  </div>
                </form>
              </div>

              <aside className="payment-options">
                <h3>Payment methods</h3>
                <div className="logos">
                  <img src="/images/visa.svg" alt="Visa" title="Visa" />
                  <img src="/images/mastercard.svg" alt="Mastercard" title="Mastercard" />
                  <img src="/images/paypal.svg" alt="PayPal" title="PayPal" />
                  <img src="/images/amex.svg" alt="American Express" title="Amex" />
                </div>
                <p className="small">Secure payments — demo mode only.</p>
              </aside>
            </div>
          </div>
        </div>
      )}

      {showTrack && (
        <div className="checkout-modal" role="dialog" aria-label="Track order">
          <div className="checkout-panel">
            <button className="close-drawer" onClick={() => { setShowTrack(false); setTrackResult(null); setTrackError(null); setTrackingId(''); }}>×</button>
            <h2>Track your order</h2>
            <p>Enter tracking / order ID to lookup current status.</p>
            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <input value={trackingId} onChange={e => setTrackingId(e.target.value)} placeholder="Enter tracking / order id" style={{ flex: 1 }} />
              <button onClick={async () => {
                setTrackResult(null); setTrackError(null);
                const id = (trackingId || '').trim();
                if (!id) return setTrackError('Please enter a tracking id.');
                try {
                  const base = process.env.REACT_APP_API_URL || 'http://localhost:4000';
                  const res = await fetch(base + '/api/orders/' + encodeURIComponent(id));
                  const j = await res.json();
                  if (!res.ok) throw new Error(j.error || 'order not found');
                  setTrackResult(j.order);
                } catch (e) {
                  setTrackError(e && e.message ? e.message : String(e));
                }
              }}>Search</button>
            </div>

            {trackError && <div className="error" style={{ marginTop: 12 }}>{trackError}</div>}
            {trackResult && (
              <div style={{ marginTop: 12, padding: 12, borderRadius: 8, border: '1px solid #eee', background: '#fff' }}>
                <div style={{ fontWeight: 800 }}>Order: {trackResult.id}</div>
                <div style={{ marginTop: 6 }}>Status: <strong>{trackResult.status}</strong></div>
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontWeight: 700 }}>Items</div>
                  <ul>
                    {(trackResult.items || []).map((it, idx) => (<li key={idx}>{it.name} — ₹{it.price}</li>))}
                  </ul>
                </div>
                {trackResult.delivery && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontWeight: 700 }}>Delivery</div>
                    <div>{trackResult.delivery.fullName} — {trackResult.delivery.phone}</div>
                    <div style={{ fontSize: '0.95rem', color: '#444' }}>{trackResult.delivery.house}, {trackResult.delivery.area}{trackResult.delivery.landmark ? ', ' + trackResult.delivery.landmark : ''}, {trackResult.delivery.district} - {trackResult.delivery.pincode}, {trackResult.delivery.state}, {trackResult.delivery.country}</div>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      )}

      {showDelivery && (
        <div className="checkout-modal" role="dialog" aria-label="Delivery details">
          <div className="checkout-panel">
            <button className="close-drawer" onClick={() => setShowDelivery(false)}>×</button>
            <h2>Delivery Details</h2>
            <p>Please enter recipient details so we can deliver your products.</p>
            <div className="checkout-grid">
              <div className="checkout-main">
                {deliveryError && <div className="error">{deliveryError}</div>}
                <label>Full name</label>
                <input value={deliveryForm.fullName} onChange={e => setDeliveryForm(f => ({...f, fullName: e.target.value}))} />

                <label>Phone number</label>
                <input value={deliveryForm.phone} onChange={e => setDeliveryForm(f => ({...f, phone: e.target.value}))} placeholder="+91XXXXXXXXXX" />

                <label>House no / Flat</label>
                <input value={deliveryForm.house} onChange={e => setDeliveryForm(f => ({...f, house: e.target.value}))} />

                <label>Area / Village</label>
                <input value={deliveryForm.area} onChange={e => setDeliveryForm(f => ({...f, area: e.target.value}))} />

                <label>Landmark (optional)</label>
                <input value={deliveryForm.landmark} onChange={e => setDeliveryForm(f => ({...f, landmark: e.target.value}))} />

                <label>Pin code</label>
                <input value={deliveryForm.pincode} onChange={e => setDeliveryForm(f => ({...f, pincode: e.target.value}))} />

                <label>District</label>
                <input value={deliveryForm.district} onChange={e => setDeliveryForm(f => ({...f, district: e.target.value}))} />

                <label>State</label>
                <input value={deliveryForm.state} onChange={e => setDeliveryForm(f => ({...f, state: e.target.value}))} />

                <label>Country</label>
                <input value={deliveryForm.country} onChange={e => setDeliveryForm(f => ({...f, country: e.target.value}))} />

                <div style={{ marginTop: 12 }}>
                  <button onClick={() => {
                    // validate required fields
                    const req = ['fullName','phone','house','area','pincode','district','state','country'];
                    for (const k of req) {
                      if (!deliveryForm[k] || String(deliveryForm[k]).trim() === '') { setDeliveryError('Please fill all required fields'); return; }
                    }
                    // basic phone & pincode checks
                    if (!/^[0-9+\-\s]{6,}$/.test(deliveryForm.phone)) { setDeliveryError('Please provide a valid phone number'); return; }
                    if (!/^[0-9]{4,7}$/.test(String(deliveryForm.pincode))) { setDeliveryError('Please provide a valid pin code'); return; }
                    setDeliveryError(null);
                    setDeliveryData({ ...deliveryForm });
                    setShowDelivery(false);
                    setShowCheckout(true);
                  }}>Save & Continue to payment</button>
                </div>
              </div>

              <aside className="payment-options">
                <h3>Delivery</h3>
                <p className="small">Delivery address will be used for shipping. You can change it at checkout.</p>
              </aside>
            </div>
          </div>
        </div>
      )}

      <div className="container" id="roles">
        <h2>Platform Roles</h2>
        <div className="grid">
          <div className="card">
            <h3>Admin</h3>
            <p>Manage content, monitor transactions, and resolve issues.</p>
          </div>
          <div className="card">
            <h3>Artisan</h3>
            <p>Create and update product listings, manage orders, and communicate with customers.</p>
          </div>
          <div className="card">
            <h3>Customer</h3>
            <p>Explore and purchase handcrafted items, provide reviews, and join promotions.</p>
          </div>
          <div className="card">
            <h3>Cultural Consultant</h3>
            <p>Ensure cultural authenticity and accurate representation of crafts.</p>
          </div>
        </div>
      </div>

      <div className="container" id="about">
        <h2>About Us</h2>
        <p>
          This platform connects tribal artisans with the world, enabling them
          to earn a livelihood while keeping their heritage alive. Every product
          tells a story of tradition, skill, and sustainability.
        </p>
      </div>

      <footer className="footer">
        <p>© 2025 Tribal Handicrafts Platform | Empowering Artisans</p>
      </footer>
    </div>
  );
}

export default App;
