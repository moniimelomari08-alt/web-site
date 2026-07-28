/* ==========================================================================
   GRIT — script.js
   Shared data layer (LocalStorage) used by both index.html and admin.html,
   plus the storefront UI logic (product grid, quick view, cart, checkout).
   ========================================================================== */

/* ---------- storage keys ---------- */
const GRIT_PRODUCTS_KEY = 'grit_products';
const GRIT_CART_KEY     = 'grit_cart';
const GRIT_ORDERS_KEY   = 'grit_orders';

/* ---------- helpers ---------- */

function formatPrice(num){
  return '$' + Number(num || 0).toFixed(2);
}

function generateId(prefix){
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** Generates a flat, on-brand placeholder image (no external image hosting required). */
function placeholderImage(label, bg, fg){
  bg = bg || '#0d0d0c';
  fg = fg || '#fbfaf7';
  const safe = String(label).toUpperCase();
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='640' height='800'>
    <rect width='100%' height='100%' fill='${bg}'/>
    <text x='50%' y='50%' font-family='Helvetica, Arial, sans-serif' font-weight='700'
      font-size='34' fill='${fg}' text-anchor='middle' dominant-baseline='middle' letter-spacing='3'>${safe}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/* ---------- seed data ---------- */

const DEFAULT_PRODUCTS = [
  {
    id: 'p_hood_01',
    name: 'Concrete Hoodie',
    category: 'Hoodies',
    price: 88,
    compareAt: 0,
    sizes: ['S','M','L','XL'],
    stock: 24,
    description: 'Heavyweight 420gsm fleece, boxy fit, dropped shoulder. Garment-dyed for a washed, lived-in finish. Kangaroo pocket, ribbed cuffs.',
    image: placeholderImage('CONCRETE HOODIE', '#1a1a18', '#fbfaf7'),
    featured: true
  },
  {
    id: 'p_tee_01',
    name: 'Grit Box Tee',
    category: 'Tees',
    price: 42,
    compareAt: 52,
    sizes: ['S','M','L','XL'],
    stock: 40,
    description: '240gsm heavyweight cotton, boxy silhouette, dropped shoulder seam. Puff-print wordmark across the chest.',
    image: placeholderImage('BOX TEE', '#ded4bb', '#0d0d0c'),
    featured: true
  },
  {
    id: 'p_jkt_01',
    name: 'Asphalt Coach Jacket',
    category: 'Outerwear',
    price: 132,
    compareAt: 0,
    sizes: ['S','M','L','XL'],
    stock: 12,
    description: 'Water-resistant nylon shell, quilted lining, snap-button front. Embroidered patch at the chest.',
    image: placeholderImage('COACH JACKET', '#0d0d0c', '#fbfaf7'),
    featured: true
  },
  {
    id: 'p_pant_01',
    name: 'Utility Cargo Pant',
    category: 'Bottoms',
    price: 96,
    compareAt: 0,
    sizes: ['S','M','L','XL'],
    stock: 18,
    description: 'Relaxed straight leg, six-pocket utility construction, ripstop cotton twill, adjustable ankle cuffs.',
    image: placeholderImage('CARGO PANT', '#cfc4a8', '#0d0d0c'),
    featured: false
  },
  {
    id: 'p_cap_01',
    name: 'Grit Twill Cap',
    category: 'Accessories',
    price: 34,
    compareAt: 0,
    sizes: ['One Size'],
    stock: 50,
    description: 'Low-profile 6-panel twill cap, curved brim, embroidered wordmark, adjustable strap back.',
    image: placeholderImage('TWILL CAP', '#1a1a18', '#fbfaf7'),
    featured: false
  },
  {
    id: 'p_crew_01',
    name: 'Heavy Crewneck',
    category: 'Hoodies',
    price: 74,
    compareAt: 0,
    sizes: ['S','M','L','XL'],
    stock: 3,
    description: 'Loopback heavyweight cotton crew, ribbed collar and hem, rubberized chest print.',
    image: placeholderImage('HEAVY CREW', '#ded4bb', '#0d0d0c'),
    featured: false
  }
];

/* ---------- products CRUD ---------- */

function getProducts(){
  const raw = localStorage.getItem(GRIT_PRODUCTS_KEY);
  if(!raw){
    localStorage.setItem(GRIT_PRODUCTS_KEY, JSON.stringify(DEFAULT_PRODUCTS));
    return DEFAULT_PRODUCTS.slice();
  }
  try{ return JSON.parse(raw); } catch(e){ return []; }
}

function saveProducts(products){
  localStorage.setItem(GRIT_PRODUCTS_KEY, JSON.stringify(products));
}

function getProductById(id){
  return getProducts().find(p => p.id === id) || null;
}

function addProduct(product){
  const products = getProducts();
  product.id = product.id || generateId('p');
  products.unshift(product);
  saveProducts(products);
  return product;
}

function updateProduct(id, data){
  const products = getProducts();
  const idx = products.findIndex(p => p.id === id);
  if(idx === -1) return null;
  products[idx] = Object.assign({}, products[idx], data);
  saveProducts(products);
  return products[idx];
}

function deleteProduct(id){
  const products = getProducts().filter(p => p.id !== id);
  saveProducts(products);
}

/* ---------- cart ---------- */

function getCart(){
  const raw = localStorage.getItem(GRIT_CART_KEY);
  try{ return raw ? JSON.parse(raw) : []; } catch(e){ return []; }
}

function saveCart(cart){
  localStorage.setItem(GRIT_CART_KEY, JSON.stringify(cart));
}

function addToCart(productId, size, qty){
  const cart = getCart();
  const existing = cart.find(l => l.productId === productId && l.size === size);
  if(existing){
    existing.qty += qty;
  } else {
    cart.push({ productId, size, qty });
  }
  saveCart(cart);
  return cart;
}

function removeCartLine(index){
  const cart = getCart();
  cart.splice(index, 1);
  saveCart(cart);
  return cart;
}

function setCartLineQty(index, qty){
  const cart = getCart();
  if(!cart[index]) return cart;
  cart[index].qty = Math.max(1, qty);
  saveCart(cart);
  return cart;
}

function clearCart(){
  saveCart([]);
}

function cartCount(){
  return getCart().reduce((sum, l) => sum + l.qty, 0);
}

function cartLinesWithProducts(){
  const products = getProducts();
  return getCart().map((line, index) => {
    const product = products.find(p => p.id === line.productId);
    return { ...line, index, product };
  }).filter(l => l.product);
}

function cartSubtotal(){
  return cartLinesWithProducts().reduce((sum, l) => sum + (l.product.price * l.qty), 0);
}

/* ---------- orders ---------- */

function getOrders(){
  const raw = localStorage.getItem(GRIT_ORDERS_KEY);
  try{ return raw ? JSON.parse(raw) : []; } catch(e){ return []; }
}

function saveOrders(orders){
  localStorage.setItem(GRIT_ORDERS_KEY, JSON.stringify(orders));
}

function addOrder(order){
  const orders = getOrders();
  order.id = order.id || generateId('ord').toUpperCase();
  order.date = order.date || new Date().toISOString();
  order.status = order.status || 'Pending';
  orders.unshift(order);
  saveOrders(orders);
  return order;
}

function updateOrderStatus(id, status){
  const orders = getOrders();
  const order = orders.find(o => o.id === id);
  if(order){ order.status = status; saveOrders(orders); }
  return order;
}

function deleteOrder(id){
  saveOrders(getOrders().filter(o => o.id !== id));
}

/* ==========================================================================
   Storefront UI — only runs on pages that contain #product-grid
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  if(!document.getElementById('product-grid')) return; // not the storefront page

  const state = {
    category: 'All',
    sort: 'featured',
    activeProduct: null,
    selectedSize: null,
    quickQty: 1
  };

  const grid          = document.getElementById('product-grid');
  const chipRow        = document.getElementById('category-chips');
  const sortSelect      = document.getElementById('sort-select');
  const cartCountEl     = document.getElementById('cart-count');
  const cartBtn         = document.getElementById('cart-btn');
  const cartDrawer       = document.getElementById('cart-drawer');
  const cartItemsEl      = document.getElementById('cart-items');
  const cartSubtotalEl   = document.getElementById('cart-subtotal');
  const overlay          = document.getElementById('overlay');
  const closeCartBtn     = document.getElementById('close-cart');
  const checkoutBtn      = document.getElementById('checkout-btn');

  const quickView        = document.getElementById('quick-view');
  const closeQuickView   = document.getElementById('close-quick-view');

  const checkoutModal    = document.getElementById('checkout-modal');
  const closeCheckout    = document.getElementById('close-checkout');
  const checkoutForm      = document.getElementById('checkout-form');
  const checkoutSummary   = document.getElementById('checkout-summary-lines');
  const checkoutTotal     = document.getElementById('checkout-total');
  const confirmPanel      = document.getElementById('confirm-panel');
  const confirmOrderId    = document.getElementById('confirm-order-id');

  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(msg){
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  function openOverlay(){ overlay.classList.add('open'); }
  function closeOverlayIfIdle(){
    if(!cartDrawer.classList.contains('open') &&
       !quickView.classList.contains('open') &&
       !checkoutModal.classList.contains('open')){
      overlay.classList.remove('open');
    }
  }

  function closeAllPanels(){
    cartDrawer.classList.remove('open');
    quickView.classList.remove('open');
    checkoutModal.classList.remove('open');
    overlay.classList.remove('open');
  }

  overlay.addEventListener('click', closeAllPanels);

  /* ---- render product grid ---- */

  function getCategories(products){
    const cats = Array.from(new Set(products.map(p => p.category)));
    return ['All', ...cats];
  }

  function renderChips(){
    const products = getProducts();
    const cats = getCategories(products);
    chipRow.innerHTML = cats.map(cat =>
      `<button class="chip ${cat === state.category ? 'active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
    ).join('');
    chipRow.querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('click', () => {
        state.category = chip.dataset.cat;
        renderChips();
        renderGrid();
      });
    });
  }

  function escapeHtml(str){
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function renderGrid(){
    let products = getProducts();

    if(state.category !== 'All'){
      products = products.filter(p => p.category === state.category);
    }

    if(state.sort === 'price-asc') products = products.slice().sort((a,b) => a.price - b.price);
    if(state.sort === 'price-desc') products = products.slice().sort((a,b) => b.price - a.price);
    if(state.sort === 'featured') products = products.slice().sort((a,b) => (b.featured?1:0) - (a.featured?1:0));

    if(products.length === 0){
      grid.innerHTML = `<div class="empty-state">No products in this category yet — check back soon.</div>`;
      return;
    }

    grid.innerHTML = products.map(p => {
      const outOfStock = Number(p.stock) <= 0;
      const lowStock = !outOfStock && Number(p.stock) <= 5;
      let tagHtml = '';
      if(outOfStock) tagHtml = `<span class="tag tag-out">Sold Out</span>`;
      else if(p.compareAt && p.compareAt > p.price) tagHtml = `<span class="tag tag-sale">Sale</span>`;
      else if(lowStock) tagHtml = `<span class="tag">Low Stock</span>`;

      return `
        <article class="product-card" data-id="${p.id}">
          <div class="product-media" data-open="${p.id}">
            ${tagHtml}
            <img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy">
            <div class="quick-add">
              <button class="btn btn-solid btn-block" data-open="${p.id}" ${outOfStock ? 'disabled' : ''}>
                ${outOfStock ? 'Sold Out' : 'Quick Add'}
              </button>
            </div>
          </div>
          <div class="product-info">
            <span class="product-cat">${escapeHtml(p.category)}</span>
            <span class="product-name" data-open="${p.id}">${escapeHtml(p.name)}</span>
            <div class="product-price-row">
              <span>
                ${p.compareAt && p.compareAt > p.price ? `<span class="price-old">${formatPrice(p.compareAt)}</span>` : ''}
                <span class="price">${formatPrice(p.price)}</span>
              </span>
            </div>
          </div>
        </article>`;
    }).join('');

    grid.querySelectorAll('[data-open]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        openQuickView(el.dataset.open);
      });
    });
  }

  /* ---- quick view / product modal ---- */

  function openQuickView(productId){
    const product = getProductById(productId);
    if(!product) return;
    state.activeProduct = product;
    state.selectedSize = product.sizes && product.sizes[0] ? product.sizes[0] : null;
    state.quickQty = 1;
    renderQuickView();
    closeAllPanels();
    quickView.classList.add('open');
    openOverlay();
  }

  function renderQuickView(){
    const p = state.activeProduct;
    if(!p) return;
    const outOfStock = Number(p.stock) <= 0;
    const stockLabel = outOfStock
      ? `<span class="stock-note low">Out of stock</span>`
      : (Number(p.stock) <= 5 ? `<span class="stock-note low">Only ${p.stock} left</span>` : `<span class="stock-note">In stock</span>`);

    quickView.querySelector('.pv-media img').src = p.image;
    quickView.querySelector('.pv-media img').alt = p.name;
    quickView.querySelector('.pv-cat').textContent = p.category;
    quickView.querySelector('.pv-name').textContent = p.name;
    quickView.querySelector('.pv-price').textContent = formatPrice(p.price);
    quickView.querySelector('.pv-desc').textContent = p.description || '';
    quickView.querySelector('.pv-stock').innerHTML = stockLabel;

    const sizeRow = quickView.querySelector('.size-row');
    sizeRow.innerHTML = (p.sizes || []).map(s =>
      `<button class="size-opt ${s === state.selectedSize ? 'active' : ''}" data-size="${escapeHtml(s)}">${escapeHtml(s)}</button>`
    ).join('');
    sizeRow.querySelectorAll('.size-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedSize = btn.dataset.size;
        renderQuickView();
      });
    });

    quickView.querySelector('.qty-value').textContent = state.quickQty;
    const addBtn = quickView.querySelector('.pv-add-btn');
    addBtn.disabled = outOfStock;
    addBtn.textContent = outOfStock ? 'Sold Out' : 'Add to Cart';
  }

  quickView.querySelector('.qty-minus').addEventListener('click', () => {
    state.quickQty = Math.max(1, state.quickQty - 1);
    renderQuickView();
  });
  quickView.querySelector('.qty-plus').addEventListener('click', () => {
    state.quickQty = Math.min(99, state.quickQty + 1);
    renderQuickView();
  });
  quickView.querySelector('.pv-add-btn').addEventListener('click', () => {
    if(!state.activeProduct) return;
    addToCart(state.activeProduct.id, state.selectedSize, state.quickQty);
    renderCartCount();
    renderCartDrawer();
    showToast(`Added "${state.activeProduct.name}" to cart`);
    closeAllPanels();
    cartDrawer.classList.add('open');
    openOverlay();
  });

  closeQuickView.addEventListener('click', closeAllPanels);

  /* ---- cart drawer ---- */

  function renderCartCount(){
    const count = cartCount();
    cartCountEl.textContent = count;
    cartCountEl.style.display = count > 0 ? 'flex' : 'none';
  }

  function renderCartDrawer(){
    const lines = cartLinesWithProducts();
    if(lines.length === 0){
      cartItemsEl.innerHTML = `<div class="drawer-empty">Your cart is empty.<br>Start adding some Grit.</div>`;
    } else {
      cartItemsEl.innerHTML = lines.map(l => `
        <div class="cart-line" data-index="${l.index}">
          <img src="${l.product.image}" alt="${escapeHtml(l.product.name)}">
          <div>
            <div class="cart-line-name">${escapeHtml(l.product.name)}</div>
            <div class="cart-line-meta">${escapeHtml(l.size || '')}</div>
            <div class="cart-line-qty">
              <button data-action="dec" data-index="${l.index}">−</button>
              <span>${l.qty}</span>
              <button data-action="inc" data-index="${l.index}">+</button>
            </div>
            <button class="cart-line-remove" data-action="remove" data-index="${l.index}">Remove</button>
          </div>
          <div class="cart-line-price">${formatPrice(l.product.price * l.qty)}</div>
        </div>
      `).join('');
    }

    cartSubtotalEl.textContent = formatPrice(cartSubtotal());
    checkoutBtn.disabled = lines.length === 0;

    cartItemsEl.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.index);
        const cart = getCart();
        if(btn.dataset.action === 'inc') setCartLineQty(idx, cart[idx].qty + 1);
        if(btn.dataset.action === 'dec') setCartLineQty(idx, cart[idx].qty - 1);
        if(btn.dataset.action === 'remove') removeCartLine(idx);
        renderCartCount();
        renderCartDrawer();
      });
    });
  }

  cartBtn.addEventListener('click', () => {
    renderCartDrawer();
    closeAllPanels();
    cartDrawer.classList.add('open');
    openOverlay();
  });
  closeCartBtn.addEventListener('click', closeAllPanels);

  /* ---- checkout ---- */

  function openCheckout(){
    const lines = cartLinesWithProducts();
    if(lines.length === 0) return;
    checkoutSummary.innerHTML = lines.map(l => `
      <div class="summary-line">
        <span class="sname">${escapeHtml(l.product.name)} ${l.size ? '· ' + escapeHtml(l.size) : ''} × ${l.qty}</span>
        <span>${formatPrice(l.product.price * l.qty)}</span>
      </div>
    `).join('');
    checkoutTotal.textContent = formatPrice(cartSubtotal());
    checkoutModal.querySelector('.checkout-grid').classList.remove('hide');
    confirmPanel.classList.add('hide');
    closeAllPanels();
    checkoutModal.classList.add('open');
    openOverlay();
  }

  checkoutBtn.addEventListener('click', openCheckout);
  closeCheckout.addEventListener('click', closeAllPanels);

  checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const lines = cartLinesWithProducts();
    if(lines.length === 0) return;

    const formData = new FormData(checkoutForm);
    const order = {
      customer: {
        name: formData.get('name'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        address: formData.get('address'),
        city: formData.get('city'),
        zip: formData.get('zip')
      },
      items: lines.map(l => ({
        productId: l.product.id,
        name: l.product.name,
        size: l.size,
        qty: l.qty,
        price: l.product.price
      })),
      total: cartSubtotal()
    };

    // decrement stock
    const products = getProducts();
    lines.forEach(l => {
      const prod = products.find(p => p.id === l.product.id);
      if(prod) prod.stock = Math.max(0, Number(prod.stock || 0) - l.qty);
    });
    saveProducts(products);

    const saved = addOrder(order);
    clearCart();
    renderCartCount();
    renderGrid();
    checkoutForm.reset();

    checkoutModal.querySelector('.checkout-grid').classList.add('hide');
    confirmPanel.classList.remove('hide');
    confirmOrderId.textContent = `Order ${saved.id}`;
  });

  /* ---- init ---- */

  renderChips();
  renderGrid();
  renderCartCount();
  renderCartDrawer();

  sortSelect.addEventListener('change', () => {
    state.sort = sortSelect.value;
    renderGrid();
  });

  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape') closeAllPanels();
  });
});
