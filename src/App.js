import React, { useState, useEffect } from "react";
import './style.css';


function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);

  // Load product data
  useEffect(() => {
    fetch("/product.json")
      .then((res) => res.json())
      .then((data) => setProducts(data))
      .catch((err) => console.error("Error loading products:", err));
  }, []);

  // Add to cart
  const addToCart = (product) => {
    setCart((prev) => [...prev, product]);
    alert(`${product.name} added to cart!`);
  };

  return (
    <div>
      <header className="header">
        <h1>🌿 Tribal Handicrafts Platform</h1>
        <p>Supporting Tribal Artisans & Preserving Heritage</p>
      </header>

      <nav className="nav">
        <a href="#home">Home</a>
        <a href="#products">Products</a>
        <a href="#roles">Roles</a>
        <a href="#about">About</a>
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
              <p>${item.price}</p>
              <button onClick={() => addToCart(item)}>Add to Cart</button>
            </div>
          ))}
        </div>
      </div>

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
