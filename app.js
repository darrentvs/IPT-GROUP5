const USERS_KEY = "coffee-shop-users";
const SESSION_KEY = "coffee-shop-session";
const DATA_KEY = "coffee-shop-data";

const initialData = {
  products: [
    { id: 1, name: "Espresso", sku: "COF-001", category: "Coffee", price: 3, stock: 100 },
    { id: 2, name: "Latte", sku: "COF-002", category: "Coffee", price: 4.5, stock: 80 },
    { id: 3, name: "Cappuccino", sku: "COF-003", category: "Coffee", price: 4.25, stock: 70 },
    { id: 4, name: "Cold Brew", sku: "COL-001", category: "Cold Drinks", price: 4.75, stock: 50 },
    { id: 5, name: "Matcha Latte", sku: "COL-002", category: "Cold Drinks", price: 5, stock: 45 },
    { id: 6, name: "Croissant", sku: "PAS-001", category: "Pastries", price: 3.25, stock: 25 },
    { id: 7, name: "Blueberry Muffin", sku: "PAS-002", category: "Pastries", price: 3.5, stock: 20 },
    { id: 8, name: "Extra Shot", sku: "ADD-001", category: "Add-ons", price: 1, stock: 150 }
  ],
  orders: [],
  sales: []
};

const authScreen = document.querySelector("#auth-screen");
const appScreen = document.querySelector("#app-screen");
const signinForm = document.querySelector("#signin-form");
const signupForm = document.querySelector("#signup-form");
const viewContainer = document.querySelector("#view-container");

let data = loadData();
let currentView = "dashboard";
let cart = [];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadData() {
  try {
    return JSON.parse(localStorage.getItem(DATA_KEY)) || clone(initialData);
  } catch {
    return clone(initialData);
  }
}

function saveData() {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
}

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
  } catch {
    return [];
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function currency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(Number(value) || 0);
}

function setAuthMode(mode) {
  const isSignin = mode === "signin";

  signinForm.hidden = !isSignin;
  signupForm.hidden = isSignin;

  document.querySelector("#show-signin").classList.toggle("active", isSignin);
  document.querySelector("#show-signup").classList.toggle("active", !isSignin);
  document.querySelector("#signin-error").textContent = "";
  document.querySelector("#signup-error").textContent = "";
}

document.querySelector("#show-signin").addEventListener("click", () => {
  setAuthMode("signin");
});

document.querySelector("#show-signup").addEventListener("click", () => {
  setAuthMode("signup");
  document.querySelector("#signup-username").focus();
});

signinForm.addEventListener("submit", event => {
  event.preventDefault();

  const fields = new FormData(signinForm);
  const username = String(fields.get("username")).trim();
  const password = String(fields.get("password"));

  const user = getUsers().find(account =>
    account.username.toLowerCase() === username.toLowerCase() &&
    account.password === password
  );

  if (!user) {
    document.querySelector("#signin-error").textContent =
      "Incorrect username or password.";
    return;
  }

  localStorage.setItem(SESSION_KEY, user.username);
  signinForm.reset();
  showApp();
});

signupForm.addEventListener("submit", event => {
  event.preventDefault();

  const fields = new FormData(signupForm);
  const username = String(fields.get("username")).trim();
  const password = String(fields.get("password"));
  const confirmation = String(fields.get("confirmPassword"));
  const error = document.querySelector("#signup-error");

  if (username.length < 3) {
    error.textContent = "Username must be at least 3 characters.";
    return;
  }

  if (password.length < 8) {
    error.textContent = "Password must be at least 8 characters.";
    return;
  }

  if (password !== confirmation) {
    error.textContent = "Passwords do not match.";
    return;
  }

  const users = getUsers();

  if (users.some(user =>
    user.username.toLowerCase() === username.toLowerCase()
  )) {
    error.textContent = "That username is already registered.";
    return;
  }

  users.push({ username, password });
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  localStorage.setItem(SESSION_KEY, username);
  signupForm.reset();
  showApp();
});

function showApp() {
  authScreen.hidden = true;
  appScreen.hidden = false;

  document.querySelector("#current-user").textContent =
    `Signed in: ${localStorage.getItem(SESSION_KEY) || ""}`;

  document.querySelector("#today-label").textContent =
    new Date().toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    });

  render();
}

function showAuth() {
  appScreen.hidden = true;
  authScreen.hidden = false;
  setAuthMode("signin");
}

document.querySelector("#logout-button").addEventListener("click", () => {
  localStorage.removeItem(SESSION_KEY);
  cart = [];
  showAuth();
});

document.querySelector(".navigation").addEventListener("click", event => {
  const button = event.target.closest("[data-view]");
  if (!button) return;

  currentView = button.dataset.view;
  render();
});

viewContainer.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const id = Number(button.dataset.id);

  if (button.dataset.action === "toggle-product-form") {
    const panel = document.querySelector("#product-form-panel");
    panel.hidden = !panel.hidden;
  }

  if (button.dataset.action === "toggle-order-form") {
    const panel = document.querySelector("#order-form-panel");
    panel.hidden = !panel.hidden;
  }

  if (button.dataset.action === "delete-product") {
    deleteProduct(id);
  }

  if (button.dataset.action === "fulfill-order") {
    fulfillOrder(id);
  }

  if (button.dataset.action === "add-to-cart") {
    addToCart(id);
  }

  if (button.dataset.action === "cart-increase") {
    changeCartQuantity(id, 1);
  }

  if (button.dataset.action === "cart-decrease") {
    changeCartQuantity(id, -1);
  }

  if (button.dataset.action === "checkout") {
    checkout();
  }
});

viewContainer.addEventListener("submit", event => {
  if (event.target.id === "product-form") {
    event.preventDefault();
    addProduct(event.target);
  }

  if (event.target.id === "order-form") {
    event.preventDefault();
    addOrder(event.target);
  }
});

viewContainer.addEventListener("input", event => {
  if (event.target.id === "pos-search") {
    renderPOSProducts(event.target.value);
  }
});

function render() {
  document.querySelectorAll(".nav-button").forEach(button => {
    button.classList.toggle("active", button.dataset.view === currentView);
  });

  const titles = {
    dashboard: "Dashboard",
    pos: "POS Transaction",
    inventory: "Menu & Inventory",
    orders: "Orders",
    sales: "Sales & Reports"
  };

  document.querySelector("#page-title").textContent = titles[currentView];

  if (currentView === "dashboard") renderDashboard();
  if (currentView === "pos") renderPOS();
  if (currentView === "inventory") renderInventory();
  if (currentView === "orders") renderOrders();
  if (currentView === "sales") renderSales();
}

function renderDashboard() {
  const units = data.products.reduce(
    (total, product) => total + product.stock,
    0
  );

  const today = new Date().toDateString();
  const todaySales = data.sales.filter(
    sale => new Date(sale.date).toDateString() === today
  );

  const todayRevenue = todaySales.reduce(
    (total, sale) => total + sale.total,
    0
  );

  const pending = data.orders.filter(
    order => order.status === "Pending"
  ).length;

  const totalSales = data.sales.reduce(
    (total, sale) => total + sale.total,
    0
  );

  const lowStock = data.products.filter(product => product.stock <= 5);

  viewContainer.innerHTML = `
    <div class="metric-grid">
      <article class="metric-card">
        <span class="metric-label">Today's sales</span>
        <strong class="metric-value">${currency(todayRevenue)}</strong>
        <span class="metric-note">${todaySales.length} order(s) today</span>
      </article>

      <article class="metric-card">
        <span class="metric-label">Pending orders</span>
        <strong class="metric-value">${pending}</strong>
        <span class="metric-note">Awaiting preparation</span>
      </article>

      <article class="metric-card">
        <span class="metric-label">Total sales</span>
        <strong class="metric-value">${currency(totalSales)}</strong>
        <span class="metric-note">${data.sales.length} completed sale(s)</span>
      </article>

      <article class="metric-card">
        <span class="metric-label">Low stock</span>
        <strong class="metric-value">${lowStock.length}</strong>
        <span class="metric-note">${units} units available</span>
      </article>
    </div>

    <div class="dashboard-grid">
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Weekly sales</h2>
            <p class="panel-subtitle">Revenue for the last seven days</p>
          </div>
        </div>
        ${renderSalesChart()}
      </section>

      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Low-stock items</h2>
            <p class="panel-subtitle">Products needing restocking</p>
          </div>
        </div>

        ${lowStock.length ? `
          <div class="data-list">
            ${lowStock.map(product => `
              <div class="list-row">
                <div class="list-main">
                  <strong>${escapeHtml(product.name)}</strong>
                  <small>${escapeHtml(product.category)}</small>
                </div>
                <span class="status pending">${product.stock} left</span>
              </div>
            `).join("")}
          </div>
        ` : `<p class="empty-state">No low-stock items.</p>`}
      </section>
    </div>
  `;
}

function renderSalesChart() {
  const chartDays = [];

  for (let offset = 6; offset >= 0; offset--) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - offset);

    const total = data.sales
      .filter(sale => new Date(sale.date).toDateString() === date.toDateString())
      .reduce((sum, sale) => sum + sale.total, 0);

    chartDays.push({ date, total });
  }

  const maximum = Math.max(...chartDays.map(day => day.total), 1);

  return `
    <div class="sales-chart" aria-label="Weekly sales chart">
      ${chartDays.map(day => `
        <div class="chart-column" title="${currency(day.total)}">
          <span class="chart-value">${day.total ? currency(day.total) : ""}</span>
          <div
            class="chart-bar"
            style="height:${day.total ? Math.max(day.total / maximum * 145, 8) : 3}px"
          ></div>
          <span class="chart-label">
            ${day.date.toLocaleDateString(undefined, { weekday: "short" })}
          </span>
        </div>
      `).join("")}
    </div>
  `;
}

function renderPOS() {
  viewContainer.innerHTML = `
    <div class="pos-layout">
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Menu</h2>
            <p class="panel-subtitle">Select items for the transaction</p>
          </div>
        </div>

        <input id="pos-search" class="search-input" type="search"
          placeholder="Search menu items..." aria-label="Search menu">

        <div id="pos-products" class="product-grid"></div>
      </section>

      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Current order</h2>
            <p class="panel-subtitle">${cart.length} menu item type(s)</p>
          </div>
        </div>

        <div class="field">
          <label class="field-label" for="customer-name">Customer</label>
          <input id="customer-name" class="field-input"
            placeholder="Walk-in customer">
        </div>

        <div id="cart-items"></div>
        <div id="cart-total"></div>

        <button class="primary-button" type="button"
          data-action="checkout" ${cart.length ? "" : "disabled"}>
          Complete sale
        </button>
      </section>
    </div>
  `;

  renderPOSProducts();
  renderCart();
}

function renderPOSProducts(search = "") {
  const container = document.querySelector("#pos-products");
  if (!container) return;

  const products = data.products.filter(product =>
    product.name.toLowerCase().includes(search.toLowerCase()) ||
    product.category.toLowerCase().includes(search.toLowerCase())
  );

  container.innerHTML = products.length ? products.map(product => `
    <article class="product-card">
      <h3>${escapeHtml(product.name)}</h3>
      <p>${escapeHtml(product.category)} · ${product.stock} available</p>
      <strong>${currency(product.price)}</strong>
      <button class="secondary-button" type="button"
        data-action="add-to-cart" data-id="${product.id}"
        ${product.stock < 1 ? "disabled" : ""}>
        ${product.stock < 1 ? "Unavailable" : "Add"}
      </button>
    </article>
  `).join("") : `<p class="empty-state">No menu items found.</p>`;
}

function renderCart() {
  const cartElement = document.querySelector("#cart-items");
  const totalElement = document.querySelector("#cart-total");

  if (!cartElement || !totalElement) return;

  cartElement.innerHTML = cart.length ? cart.map(item => {
    const product = data.products.find(entry => entry.id === item.productId);

    return `
      <div class="cart-row">
        <div class="list-main">
          <strong>${escapeHtml(product?.name || "Item")}</strong>
          <small>${currency(product?.price || 0)} each</small>
        </div>
        <div class="cart-controls">
          <button type="button" aria-label="Decrease"
            data-action="cart-decrease" data-id="${item.productId}">−</button>
          <span>${item.quantity}</span>
          <button type="button" aria-label="Increase"
            data-action="cart-increase" data-id="${item.productId}">+</button>
        </div>
      </div>
    `;
  }).join("") : `<p class="empty-state">The cart is empty.</p>`;

  const total = cart.reduce((sum, item) => {
    const product = data.products.find(entry => entry.id === item.productId);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);

  totalElement.innerHTML = `
    <div class="cart-total">
      <span>Total</span>
      <span>${currency(total)}</span>
    </div>
  `;

  const checkoutButton = viewContainer.querySelector('[data-action="checkout"]');
  if (checkoutButton) checkoutButton.disabled = cart.length === 0;
}

function addToCart(productId) {
  const product = data.products.find(item => item.id === productId);
  if (!product || product.stock < 1) return;

  const item = cart.find(entry => entry.productId === productId);

  if (item) {
    if (item.quantity >= product.stock) {
      alert("There is not enough stock.");
      return;
    }
    item.quantity += 1;
  } else {
    cart.push({ productId, quantity: 1 });
  }

  renderPOS();
}

function changeCartQuantity(productId, amount) {
  const item = cart.find(entry => entry.productId === productId);
  const product = data.products.find(entry => entry.id === productId);
  if (!item || !product) return;

  const nextQuantity = item.quantity + amount;

  if (nextQuantity < 1) {
    cart = cart.filter(entry => entry.productId !== productId);
  } else if (nextQuantity <= product.stock) {
    item.quantity = nextQuantity;
  } else {
    alert("There is not enough stock.");
  }

  renderPOS();
}

function checkout() {
  if (!cart.length) return;

  for (const item of cart) {
    const product = data.products.find(entry => entry.id === item.productId);
    if (!product || product.stock < item.quantity) {
      alert("There is not enough stock. Review the order.");
      renderPOS();
      return;
    }
  }

  const items = cart.map(item => {
    const product = data.products.find(entry => entry.id === item.productId);
    return {
      productId: product.id,
      name: product.name,
      quantity: item.quantity,
      price: product.price,
      subtotal: product.price * item.quantity
    };
  });

  const total = items.reduce((sum, item) => sum + item.subtotal, 0);
  const customer = document.querySelector("#customer-name").value.trim();

  items.forEach(item => {
    const product = data.products.find(entry => entry.id === item.productId);
    product.stock -= item.quantity;
  });

  data.sales.push({
    id: Date.now(),
    date: new Date().toISOString(),
    customer: customer || "Walk-in customer",
    items,
    total
  });

  saveData();
  cart = [];
  alert(`Sale completed: ${currency(total)}`);
  renderPOS();
}

function renderInventory() {
  const rows = data.products.map(product => `
    <tr>
      <td>${escapeHtml(product.name)}</td>
      <td>${escapeHtml(product.sku)}</td>
      <td>${escapeHtml(product.category)}</td>
      <td>${currency(product.price)}</td>
      <td><span class="status ${product.stock <= 5 ? "low" : ""}">
        ${product.stock}
      </span></td>
      <td>
        <button class="danger-button" type="button"
          data-action="delete-product" data-id="${product.id}">
          Delete
        </button>
      </td>
    </tr>
  `).join("");

  viewContainer.innerHTML = `
    <section class="panel">
      <div class="section-heading">
        <h2>Menu &amp; Inventory</h2>
        <button class="primary-button" type="button"
          data-action="toggle-product-form">Add menu item</button>
      </div>

      <div id="product-form-panel" hidden>
        <form id="product-form" class="form-grid">
          <div class="field">
            <label class="field-label" for="product-name">Item name</label>
            <input class="field-input" id="product-name" name="name" required>
          </div>

          <div class="field">
            <label class="field-label" for="product-sku">SKU</label>
            <input class="field-input" id="product-sku" name="sku" required>
          </div>

          <div class="field">
            <label class="field-label" for="product-category">Category</label>
            <select class="field-input" id="product-category" name="category" required>
              <option value="Coffee">Coffee</option>
              <option value="Cold Drinks">Cold Drinks</option>
              <option value="Pastries">Pastries</option>
              <option value="Snacks">Snacks</option>
              <option value="Add-ons">Add-ons</option>
            </select>
          </div>

          <div class="field">
            <label class="field-label" for="product-price">Price</label>
            <input class="field-input" id="product-price" name="price"
              type="number" min="0.01" step="0.01" required>
          </div>

          <div class="field">
            <label class="field-label" for="product-stock">Stock</label>
            <input class="field-input" id="product-stock" name="stock"
              type="number" min="0" step="1" required>
          </div>

          <button class="primary-button" type="submit">Save item</button>
        </form>
      </div>

      ${rows ? `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      ` : `<p class="empty-state">No menu items yet.</p>`}
    </section>
  `;
}

function addProduct(form) {
  const fields = new FormData(form);
  const sku = String(fields.get("sku")).trim();

  if (data.products.some(product =>
    product.sku.toLowerCase() === sku.toLowerCase()
  )) {
    alert("That SKU already exists.");
    return;
  }

  data.products.push({
    id: Date.now(),
    name: String(fields.get("name")).trim(),
    sku,
    category: String(fields.get("category")),
    price: Number(fields.get("price")),
    stock: Number(fields.get("stock"))
  });

  saveData();
  render();
}

function deleteProduct(id) {
  const product = data.products.find(item => item.id === id);
  if (!product) return;

  if (confirm(`Delete ${product.name}?`)) {
    data.products = data.products.filter(item => item.id !== id);
    saveData();
    render();
  }
}

function renderOrders() {
  const options = data.products.map(product => `
    <option value="${product.id}">
      ${escapeHtml(product.name)} — ${currency(product.price)}
      (${product.stock} available)
    </option>
  `).join("");

  const rows = data.orders.map(order => `
    <tr>
      <td>#${order.id}</td>
      <td>${escapeHtml(order.customer)}</td>
      <td>${escapeHtml(order.productName)} × ${order.quantity}</td>
      <td>${currency(order.total)}</td>
      <td>
        <span class="status ${order.status === "Pending" ? "pending" : ""}">
          ${escapeHtml(order.status)}
        </span>
      </td>
      <td>
        ${order.status === "Pending" ? `
          <button class="secondary-button" type="button"
            data-action="fulfill-order" data-id="${order.id}">
            Prepare
          </button>
        ` : "—"}
      </td>
    </tr>
  `).join("");

  viewContainer.innerHTML = `
    <section class="panel">
      <div class="section-heading">
        <h2>Orders</h2>
        <button class="primary-button" type="button"
          data-action="toggle-order-form">Create order</button>
      </div>

      <div id="order-form-panel" hidden>
        ${data.products.length ? `
          <form id="order-form" class="form-grid">
            <div class="field">
              <label class="field-label" for="order-customer">Customer</label>
              <input class="field-input" id="order-customer"
                name="customer" maxlength="80" required>
            </div>

            <div class="field">
              <label class="field-label" for="order-product">Menu item</label>
              <select class="field-input" id="order-product"
                name="productId" required>${options}</select>
            </div>

            <div class="field">
              <label class="field-label" for="order-quantity">Quantity</label>
              <input class="field-input" id="order-quantity"
                name="quantity" type="number" min="1" step="1" value="1" required>
            </div>

            <button class="primary-button" type="submit">Place order</button>
          </form>
        ` : `<p class="empty-state">Add a menu item first.</p>`}
      </div>

      ${rows ? `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Item</th>
                <th>Total</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      ` : `<p class="empty-state">No orders yet.</p>`}
    </section>
  `;
}

function addOrder(form) {
  const fields = new FormData(form);
  const product = data.products.find(item =>
    item.id === Number(fields.get("productId"))
  );
  const quantity = Number(fields.get("quantity"));

  if (!product || !Number.isInteger(quantity) || quantity < 1) {
    alert("Enter a valid menu item and quantity.");
    return;
  }

  data.orders.push({
    id: Date.now(),
    customer: String(fields.get("customer")).trim(),
    productId: product.id,
    productName: product.name,
    quantity,
    total: product.price * quantity,
    status: "Pending",
    date: new Date().toISOString()
  });

  saveData();
  render();
}

function fulfillOrder(orderId) {
  const order = data.orders.find(item => item.id === orderId);
  const product = data.products.find(item => item.id === order?.productId);

  if (!order || order.status !== "Pending") return;

  if (!product || product.stock < order.quantity) {
    alert("There is not enough stock.");
    return;
  }

  product.stock -= order.quantity;
  order.status = "Completed";

  data.sales.push({
    id: Date.now(),
    orderId: order.id,
    customer: order.customer,
    productName: order.productName,
    quantity: order.quantity,
    total: order.total,
    date: new Date().toISOString()
  });

  saveData();
  render();
}

function renderSales() {
  const total = data.sales.reduce(
    (sum, sale) => sum + sale.total,
    0
  );

  const rows = data.sales.map(sale => `
    <tr>
      <td>#${sale.id}</td>
      <td>${escapeHtml(sale.customer)}</td>
      <td>${escapeHtml(sale.productName)} × ${sale.quantity}</td>
      <td>${currency(sale.total)}</td>
      <td>${new Date(sale.date).toLocaleString()}</td>
    </tr>
  `).join("");

  viewContainer.innerHTML = `
    <section class="panel">
      <div class="section-heading">
        <h2>Sales Report</h2>
        <strong>Total sales: ${currency(total)}</strong>
      </div>

      ${rows ? `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Sale</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      ` : `<p class="empty-state">No completed sales yet.</p>`}
    </section>
  `;
}

if (localStorage.getItem(SESSION_KEY)) {
  showApp();
} else {
  showAuth();
}