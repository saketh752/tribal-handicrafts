let cart = [];

function saveCart() {
  localStorage.setItem("cart", JSON.stringify(cart));
  document.getElementById("cartCount").innerText = cart.length;
}

function loadCart() {
  const saved = localStorage.getItem("cart");
  if (saved) cart = JSON.parse(saved);
  document.getElementById("cartCount").innerText = cart.length;
}

async function loadProducts() {
  try {
    const res = await fetch("products.json");
    const data = await res.json();
    const grid = document.getElementById("productGrid");
    grid.innerHTML = "";
    // map dollar prices into INR range 500-2000
    const prices = data.map(p => Number(p.price || 0));
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const mapToINR = d => {
      if (maxP === minP) return 1000;
      const ratio = (d - minP) / (maxP - minP);
      return Math.round(500 + ratio * (2000 - 500));
    };

    data.forEach(item => {
      const inr = mapToINR(item.price);
      grid.innerHTML += `
        <div class="card" data-name="${item.name.toLowerCase()}">
          <img src="${item.image}" alt="${item.name}">
          <h3>${item.name}</h3>
          <p>₹${inr}</p>
          <button onclick="addToCart('${item.name}', ${inr})">Add to Cart</button>
        </div>`;
    });
  } catch (e) {
    console.error("Failed to load products:", e);
  }
}

function addToCart(product, price) {
  cart.push({ product, price });
  saveCart();
  alert(product + " added to cart!");
}

function openCart() {
  document.getElementById("cartModal").style.display = "block";
  const list = document.getElementById("cartItems");
  list.innerHTML = "";
  let total = 0;
  cart.forEach((item, idx) => {
    const li = document.createElement("li");
    li.textContent = `${item.product} - ₹${item.price}`;
    list.appendChild(li);
    total += item.price;
  });
  document.getElementById("cartTotal").innerText = total;
}

function closeCart() {
  document.getElementById("cartModal").style.display = "none";
}

function openCheckout() {
  document.getElementById("checkoutModal").style.display = "block";
  closeCart();
}

function closeCheckout() {
  document.getElementById("checkoutModal").style.display = "none";
}

function searchProducts() {
  const input = document.getElementById("searchBar").value.toLowerCase();
  const cards = document.querySelectorAll("#productGrid .card");
  cards.forEach(card => {
    const name = card.getAttribute("data-name");
    card.style.display = name.includes(input) ? "block" : "none";
  });
}

window.addEventListener("load", () => {
  loadCart();
  loadProducts(); // uses fetch() so run via a server (Live Server)
  document.getElementById("paymentForm").addEventListener("submit", (e) => {
    e.preventDefault();
    alert("Payment successful! (Demo)");
    cart = [];
    saveCart();
    closeCheckout();
  });
});
