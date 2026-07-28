/* ==========================================================================
   GRIT — admin.js
   Admin-only UI logic. Relies on the shared data layer defined in script.js
   (getProducts/addProduct/updateProduct/deleteProduct, getOrders/addOrder/
   updateOrderStatus/deleteOrder, formatPrice, escapeHtml-equivalent, etc.)
   Note: script.js's storefront block early-returns on admin.html because
   #product-grid does not exist there, so only the data layer runs here.
   ========================================================================== */

const ADMIN_PASSWORD_KEY = 'grit_admin_password';
const ADMIN_SESSION_KEY  = 'grit_admin_session';
const DEFAULT_ADMIN_PASSWORD = 'grit-admin';

function esc(str){
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

function getAdminPassword(){
  return localStorage.getItem(ADMIN_PASSWORD_KEY) || DEFAULT_ADMIN_PASSWORD;
}

document.addEventListener('DOMContentLoaded', () => {

  /* ---------------- login gate ---------------- */

  const loginScreen = document.getElementById('login-screen');
  const adminShell   = document.getElementById('admin-shell');
  const loginForm    = document.getElementById('login-form');
  const loginError    = document.getElementById('login-error');
  const logoutLink    = document.getElementById('logout-link');

  function isAuthed(){
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  }

  function showAdmin(){
    loginScreen.classList.add('hide');
    adminShell.classList.remove('hide');
    refreshAll();
  }

  if(isAuthed()) showAdmin();

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = document.getElementById('login-password').value;
    if(value === getAdminPassword()){
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      loginError.textContent = '';
      showAdmin();
    } else {
      loginError.textContent = 'Incorrect password. Try again.';
    }
  });

  logoutLink.addEventListener('click', (e) => {
    e.preventDefault();
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    location.reload();
  });

  /* ---------------- nav / views ---------------- */

  const navButtons = document.querySelectorAll('.admin-nav button');
  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      navButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.admin-view').forEach(v => v.classList.add('hide'));
      document.getElementById(btn.dataset.view).classList.remove('hide');
      refreshAll();
    });
  });

  /* ---------------- overlay / modals ---------------- */

  const adminOverlay = document.getElementById('admin-overlay');
  const productModal  = document.getElementById('product-modal');
  const orderModal    = document.getElementById('order-modal');

  function closeAdminModals(){
    productModal.classList.remove('open');
    orderModal.classList.remove('open');
    adminOverlay.classList.remove('open');
  }
  adminOverlay.addEventListener('click', closeAdminModals);
  document.addEventListener('keydown', (e) => { if(e.key === 'Escape') closeAdminModals(); });

  /* ---------------- toast ---------------- */

  const toastEl = document.getElementById('admin-toast');
  let toastTimer = null;
  function showToast(msg){
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  /* ==========================================================================
     PRODUCTS
     ========================================================================== */

  const productForm        = document.getElementById('product-form');
  const productModalTitle  = document.getElementById('product-modal-title');
  const addProductBtn       = document.getElementById('add-product-btn');
  const closeProductModalBtn = document.getElementById('close-product-modal');
  const cancelProductBtn    = document.getElementById('cancel-product-btn');
  const productImagePreview = document.getElementById('product-image-preview');
  const productImageFile    = document.getElementById('product-image-file');
  const productImageUrl     = document.getElementById('product-image-url');

  let editingProductId = null;
  let pendingImage = '';

  function openProductModal(product){
    editingProductId = product ? product.id : null;
    productModalTitle.textContent = product ? 'Edit Product' : 'Add Product';

    document.getElementById('p-name').value = product ? product.name : '';
    document.getElementById('p-category').value = product ? product.category : '';
    document.getElementById('p-price').value = product ? product.price : '';
    document.getElementById('p-compare').value = product && product.compareAt ? product.compareAt : '';
    document.getElementById('p-stock').value = product ? product.stock : '';
    document.getElementById('p-sizes').value = product && product.sizes ? product.sizes.join(', ') : '';
    document.getElementById('p-desc').value = product ? (product.description || '') : '';
    document.getElementById('p-featured').checked = !!(product && product.featured);

    pendingImage = product ? product.image : placeholderImage('GRIT');
    productImagePreview.src = pendingImage;
    productImageUrl.value = '';
    productImageFile.value = '';

    populateCategoryList();
    closeAdminModals();
    productModal.classList.add('open');
    adminOverlay.classList.add('open');
  }

  function populateCategoryList(){
    const list = document.getElementById('category-list');
    const cats = Array.from(new Set(getProducts().map(p => p.category)));
    list.innerHTML = cats.map(c => `<option value="${esc(c)}"></option>`).join('');
  }

  addProductBtn.addEventListener('click', () => openProductModal(null));
  closeProductModalBtn.addEventListener('click', closeAdminModals);
  cancelProductBtn.addEventListener('click', closeAdminModals);

  productImageFile.addEventListener('change', () => {
    const file = productImageFile.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      pendingImage = reader.result;
      productImagePreview.src = pendingImage;
      productImageUrl.value = '';
    };
    reader.readAsDataURL(file);
  });

  productImageUrl.addEventListener('input', () => {
    if(productImageUrl.value.trim()){
      pendingImage = productImageUrl.value.trim();
      productImagePreview.src = pendingImage;
    }
  });

  productForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const sizes = document.getElementById('p-sizes').value
      .split(',').map(s => s.trim()).filter(Boolean);

    const data = {
      name: document.getElementById('p-name').value.trim(),
      category: document.getElementById('p-category').value.trim() || 'Uncategorized',
      price: Number(document.getElementById('p-price').value) || 0,
      compareAt: Number(document.getElementById('p-compare').value) || 0,
      stock: Number(document.getElementById('p-stock').value) || 0,
      sizes: sizes.length ? sizes : ['One Size'],
      description: document.getElementById('p-desc').value.trim(),
      featured: document.getElementById('p-featured').checked,
      image: pendingImage || placeholderImage('GRIT')
    };

    if(editingProductId){
      updateProduct(editingProductId, data);
      showToast('Product updated');
    } else {
      addProduct(data);
      showToast('Product added');
    }

    closeAdminModals();
    refreshAll();
  });

  function renderProducts(){
    const products = getProducts();
    const tbody = document.getElementById('products-table-body');
    document.getElementById('products-count-label').textContent = `${products.length} total`;

    if(products.length === 0){
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-panel">No products yet — click "Add Product" to create your first Grit item.</div></td></tr>`;
      return;
    }

    tbody.innerHTML = products.map(p => {
      let statusBadge = `<span class="badge badge-ok">In Stock</span>`;
      if(Number(p.stock) <= 0) statusBadge = `<span class="badge badge-out">Out of Stock</span>`;
      else if(Number(p.stock) <= 5) statusBadge = `<span class="badge badge-low">Low Stock</span>`;

      return `
        <tr>
          <td>
            <div class="cell-product">
              <img src="${p.image}" alt="${esc(p.name)}">
              <div>
                <div class="pname">${esc(p.name)}</div>
                <div class="pcat">${esc(p.category)}</div>
              </div>
            </div>
          </td>
          <td>${formatPrice(p.price)}${p.compareAt ? ` <span style="color:var(--grey); text-decoration:line-through; font-family:var(--f-mono); font-size:11px;">${formatPrice(p.compareAt)}</span>` : ''}</td>
          <td>${p.stock}</td>
          <td>${statusBadge}</td>
          <td>
            <div class="row-actions" style="justify-content:flex-end;">
              <button class="icon-action" data-edit="${p.id}" aria-label="Edit product" title="Edit">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              </button>
              <button class="icon-action danger" data-delete="${p.id}" aria-label="Delete product" title="Delete">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/></svg>
              </button>
            </div>
          </td>
        </tr>`;
    }).join('');

    tbody.querySelectorAll('[data-edit]').forEach(btn => {
      btn.addEventListener('click', () => openProductModal(getProductById(btn.dataset.edit)));
    });
    tbody.querySelectorAll('[data-delete]').forEach(btn => {
      btn.addEventListener('click', () => {
        const product = getProductById(btn.dataset.delete);
        if(!product) return;
        if(confirm(`Delete "${product.name}"? This can't be undone.`)){
          deleteProduct(btn.dataset.delete);
          showToast('Product deleted');
          refreshAll();
        }
      });
    });
  }

  /* ==========================================================================
     ORDERS
     ========================================================================== */

  function renderOrders(){
    const orders = getOrders();
    const tbody = document.getElementById('orders-table-body');
    document.getElementById('orders-count-label').textContent = `${orders.length} total`;

    if(orders.length === 0){
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-panel">No orders yet — orders placed on the storefront will show up here.</div></td></tr>`;
      return;
    }

    tbody.innerHTML = orders.map(o => `
      <tr>
        <td><span style="font-family:var(--f-mono); font-size:12px;">${esc(o.id)}</span></td>
        <td>${formatDate(o.date)}</td>
        <td>${esc(o.customer ? o.customer.name : '—')}</td>
        <td>${o.items ? o.items.reduce((s,i) => s + i.qty, 0) : 0} items</td>
        <td>${formatPrice(o.total)}</td>
        <td>
          <select class="status-select" data-status="${esc(o.id)}">
            ${['Pending','Processing','Shipped','Delivered','Cancelled'].map(s =>
              `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </td>
        <td>
          <div class="row-actions" style="justify-content:flex-end;">
            <button class="icon-action" data-view-order="${esc(o.id)}" aria-label="View order" title="View">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
            <button class="icon-action danger" data-delete-order="${esc(o.id)}" aria-label="Delete order" title="Delete">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-status]').forEach(sel => {
      sel.addEventListener('change', () => {
        updateOrderStatus(sel.dataset.status, sel.value);
        showToast('Order status updated');
        refreshAll();
      });
    });
    tbody.querySelectorAll('[data-view-order]').forEach(btn => {
      btn.addEventListener('click', () => openOrderDetail(btn.dataset.viewOrder));
    });
    tbody.querySelectorAll('[data-delete-order]').forEach(btn => {
      btn.addEventListener('click', () => {
        if(confirm(`Delete order ${btn.dataset.deleteOrder}? This can't be undone.`)){
          deleteOrder(btn.dataset.deleteOrder);
          showToast('Order deleted');
          refreshAll();
        }
      });
    });
  }

  function formatDate(iso){
    try{
      return new Date(iso).toLocaleString(undefined, { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
    } catch(e){ return iso; }
  }

  const closeOrderModalBtn = document.getElementById('close-order-modal');
  closeOrderModalBtn.addEventListener('click', closeAdminModals);

  function openOrderDetail(orderId){
    const order = getOrders().find(o => o.id === orderId);
    if(!order) return;
    const content = document.getElementById('order-detail-content');
    const c = order.customer || {};

    content.innerHTML = `
      <div>
        <span class="eyebrow">${esc(order.id)} · ${formatDate(order.date)}</span>
        <h3 style="margin-top:8px;">${formatPrice(order.total)} · ${esc(order.status)}</h3>
      </div>
      <div class="order-detail-grid">
        <div><span class="lbl">Customer</span>${esc(c.name || '—')}</div>
        <div><span class="lbl">Email</span>${esc(c.email || '—')}</div>
        <div><span class="lbl">Phone</span>${esc(c.phone || '—')}</div>
        <div><span class="lbl">Shipping Address</span>${esc(c.address || '—')}, ${esc(c.city || '')} ${esc(c.zip || '')}</div>
      </div>
      <div class="order-items-list">
        <span class="lbl" style="margin-bottom:10px; display:block;">Items</span>
        ${(order.items || []).map(i => `
          <div class="order-item-row">
            <span>${esc(i.name)} ${i.size ? '· ' + esc(i.size) : ''} × ${i.qty}</span>
            <span>${formatPrice(i.price * i.qty)}</span>
          </div>
        `).join('')}
      </div>
    `;

    closeAdminModals();
    orderModal.classList.add('open');
    adminOverlay.classList.add('open');
  }

  /* ==========================================================================
     DASHBOARD
     ========================================================================== */

  function renderDashboard(){
    const products = getProducts();
    const orders = getOrders();
    const revenue = orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const lowStock = products.filter(p => Number(p.stock) <= 5).length;

    document.getElementById('stat-products').textContent = products.length;
    document.getElementById('stat-orders').textContent = orders.length;
    document.getElementById('stat-revenue').textContent = formatPrice(revenue);
    document.getElementById('stat-lowstock').textContent = lowStock;

    const tbody = document.getElementById('dashboard-orders-body');
    const recent = orders.slice(0, 6);
    if(recent.length === 0){
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-panel">No orders yet.</div></td></tr>`;
      return;
    }
    tbody.innerHTML = recent.map(o => `
      <tr>
        <td><span style="font-family:var(--f-mono); font-size:12px;">${esc(o.id)}</span></td>
        <td>${esc(o.customer ? o.customer.name : '—')}</td>
        <td>${o.items ? o.items.reduce((s,i) => s + i.qty, 0) : 0} items</td>
        <td>${formatPrice(o.total)}</td>
        <td><span class="badge badge-ok">${esc(o.status)}</span></td>
      </tr>
    `).join('');
  }

  /* ---------------- refresh all ---------------- */

  function refreshAll(){
    if(!isAuthed()) return;
    renderDashboard();
    renderProducts();
    renderOrders();
  }

  // keep admin in sync if products/orders change in another tab (e.g. storefront)
  window.addEventListener('storage', refreshAll);
});
