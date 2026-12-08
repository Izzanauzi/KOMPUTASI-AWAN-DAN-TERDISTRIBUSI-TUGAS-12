const rp = n => "Rp " + Number(n || 0).toLocaleString("id-ID");
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const $ = id => document.getElementById(id);

const STORE_KEY = "smartstore_paas_v1";

// Seed data from Tugas 9 SmartStore backend
const SEED_DB = {
  users: [
    { id: 1, username: "admin", password: "admin123", role: "admin" },
    { id: 2, username: "kasir", password: "kasir123", role: "cashier" },
    { id: 3, username: "kasir2", password: "kasir123", role: "cashier" },
  ],
  products: [
    { id: 1, name: "Laptop", price: 7500000, stock: 10, category: "Electronics" },
    { id: 2, name: "Mouse Wireless", price: 150000, stock: 35, category: "Accessories" },
    { id: 3, name: "Keyboard", price: 350000, stock: 4, category: "Accessories" },
    { id: 4, name: "Monitor 24 Inch", price: 2100000, stock: 7, category: "Electronics" },
    { id: 5, name: "USB-C Hub", price: 275000, stock: 3, category: "Accessories" },
    { id: 6, name: "Headset Gaming", price: 480000, stock: 12, category: "Audio" },
    { id: 7, name: "SSD NVMe 1TB", price: 1250000, stock: 8, category: "Storage" },
    { id: 8, name: "Webcam HD", price: 420000, stock: 15, category: "Accessories" },
  ],
  customers: [
    { id: 1, name: "Budi Santoso", phone: "081234567890", address: "Bandung" },
    { id: 2, name: "Siti Aminah", phone: "082198765432", address: "Jakarta" },
    { id: 3, name: "Andi Wijaya", phone: "081355667788", address: "Surabaya" },
    { id: 4, name: "Dewi Lestari", phone: "085611223344", address: "Yogyakarta" },
    { id: 5, name: "Rizky Pratama", phone: "087899001122", address: "Semarang" },
    { id: 6, name: "Nadia Putri", phone: "089644556677", address: "Bandung" },
  ],
  transactions: [
    { id: 1, customer_id: 1, date: "2026-11-18", total: 7800000 },
    { id: 2, customer_id: 2, date: "2026-11-19", total: 2450000 },
    { id: 3, customer_id: 3, date: "2026-11-20", total: 2775000 },
    { id: 4, customer_id: 4, date: "2026-11-21", total: 1380000 },
    { id: 5, customer_id: 5, date: "2026-11-22", total: 450000 },
  ],
  details: [
    { id: 1, transaction_id: 1, product_id: 1, quantity: 1, subtotal: 7500000 },
    { id: 2, transaction_id: 1, product_id: 2, quantity: 2, subtotal: 300000 },
    { id: 3, transaction_id: 2, product_id: 4, quantity: 1, subtotal: 2100000 },
    { id: 4, transaction_id: 2, product_id: 3, quantity: 1, subtotal: 350000 },
    { id: 5, transaction_id: 3, product_id: 7, quantity: 2, subtotal: 2500000 },
    { id: 6, transaction_id: 3, product_id: 5, quantity: 1, subtotal: 275000 },
    { id: 7, transaction_id: 4, product_id: 6, quantity: 2, subtotal: 960000 },
    { id: 8, transaction_id: 4, product_id: 8, quantity: 1, subtotal: 420000 },
    { id: 9, transaction_id: 5, product_id: 2, quantity: 3, subtotal: 450000 },
  ],
};

function getDB() {
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) return JSON.parse(raw);
  const copy = JSON.parse(JSON.stringify(SEED_DB));
  localStorage.setItem(STORE_KEY, JSON.stringify(copy));
  return copy;
}

function saveDB(db) {
  localStorage.setItem(STORE_KEY, JSON.stringify(db));
}

function nextId(list) {
  return list.length ? Math.max(...list.map(x => Number(x.id))) + 1 : 1;
}

function recalcTransactionTotal(db, txId) {
  const tx = db.transactions.find(t => t.id === txId);
  if (!tx) return;
  tx.total = db.details
    .filter(d => d.transaction_id === txId)
    .reduce((sum, d) => sum + Number(d.subtotal), 0);
}

let user = JSON.parse(sessionStorage.getItem("user") || "null");
let page = "dashboard";
let data = {};

// Client-side localStorage API mirroring SmartStore backend
async function api(path, method = "GET", body = {}) {
  const db = getDB();
  const parts = path.replace(/^\//, "").split("/");
  const resource = parts[0];
  const id = parts[1] ? Number(parts[1]) : null;

  if (resource === "login" && method === "POST") {
    const found = db.users.find(
      u => u.username === String(body.username || "").trim() && u.password === body.password
    );
    if (!found) throw new Error("Invalid username or password");
    return { username: found.username, role: found.role };
  }

  if (resource === "register" && method === "POST") {
    const uname = String(body.username || "").trim();
    const pwd = String(body.password || "");
    if (!uname || !pwd) throw new Error("Username and password are required");
    if (db.users.some(u => u.username.toLowerCase() === uname.toLowerCase())) {
      throw new Error("Username already exists");
    }
    const created = { id: nextId(db.users), username: uname, password: pwd, role: "cashier" };
    db.users.push(created);
    saveDB(db);
    return { username: created.username, role: created.role };
  }

  if (resource === "dashboard" && method === "GET") {
    return {
      products: db.products.length,
      customers: db.customers.length,
      transactions: db.transactions.length,
      low_stock: db.products.filter(p => Number(p.stock) <= 5),
    };
  }

  if (resource === "report" && method === "GET") {
    const total_revenue = db.transactions.reduce((sum, t) => sum + Number(t.total), 0);
    const byProd = new Map();
    for (const d of db.details) {
      const prod = db.products.find(p => p.id === d.product_id);
      const label = prod ? prod.name : "(deleted)";
      const cur = byProd.get(label) || { product: label, quantity: 0, revenue: 0 };
      cur.quantity += Number(d.quantity);
      cur.revenue += Number(d.subtotal);
      byProd.set(label, cur);
    }
    return {
      total_revenue,
      total_transactions: db.transactions.length,
      products_sold: [...byProd.values()].sort((a, b) => b.revenue - a.revenue),
    };
  }

  if (resource === "products") {
    if (method === "GET") return db.products;
    if (method === "POST") {
      const item = {
        id: nextId(db.products),
        name: String(body.name).trim(),
        price: Number(body.price),
        stock: Number(body.stock),
        category: String(body.category).trim(),
      };
      db.products.push(item);
      saveDB(db);
      return item;
    }
    if (method === "PUT" && id !== null) {
      const item = db.products.find(p => p.id === id);
      if (!item) throw new Error("Product not found");
      item.name = String(body.name).trim();
      item.price = Number(body.price);
      item.stock = Number(body.stock);
      item.category = String(body.category).trim();
      saveDB(db);
      return item;
    }
    if (method === "DELETE" && id !== null) {
      db.products = db.products.filter(p => p.id !== id);
      saveDB(db);
      return { ok: true };
    }
  }

  if (resource === "customers") {
    if (method === "GET") return db.customers;
    if (method === "POST") {
      const item = {
        id: nextId(db.customers),
        name: String(body.name).trim(),
        phone: String(body.phone).trim(),
        address: String(body.address).trim(),
      };
      db.customers.push(item);
      saveDB(db);
      return item;
    }
    if (method === "PUT" && id !== null) {
      const item = db.customers.find(c => c.id === id);
      if (!item) throw new Error("Customer not found");
      item.name = String(body.name).trim();
      item.phone = String(body.phone).trim();
      item.address = String(body.address).trim();
      saveDB(db);
      return item;
    }
    if (method === "DELETE" && id !== null) {
      db.customers = db.customers.filter(c => c.id !== id);
      saveDB(db);
      return { ok: true };
    }
  }

  if (resource === "transactions") {
    if (method === "GET") return db.transactions;
    if (method === "POST") {
      const items = body.items || [];
      if (!items.length) throw new Error("Add at least one item");
      for (const it of items) {
        const prod = db.products.find(p => p.id === Number(it.product_id));
        const qty = Number(it.quantity);
        if (!prod) throw new Error("Product not found");
        if (qty <= 0) throw new Error("Quantity must be greater than 0");
        if (prod.stock < qty) throw new Error(`Insufficient stock for ${prod.name}`);
      }
      const txId = nextId(db.transactions);
      const today = new Date().toISOString().slice(0, 10);
      let total = 0;
      for (const it of items) {
        const prod = db.products.find(p => p.id === Number(it.product_id));
        const qty = Number(it.quantity);
        const subtotal = prod.price * qty;
        prod.stock -= qty;
        total += subtotal;
        db.details.push({
          id: nextId(db.details),
          transaction_id: txId,
          product_id: prod.id,
          quantity: qty,
          subtotal,
        });
      }
      const tx = { id: txId, customer_id: Number(body.customer_id), date: today, total };
      db.transactions.push(tx);
      saveDB(db);
      return tx;
    }
    if (method === "PUT" && id !== null) {
      const tx = db.transactions.find(t => t.id === id);
      if (!tx) throw new Error("Transaction not found");
      tx.customer_id = Number(body.customer_id);
      tx.date = body.date;
      saveDB(db);
      return tx;
    }
    if (method === "DELETE" && id !== null) {
      const related = db.details.filter(d => d.transaction_id === id);
      for (const d of related) {
        const prod = db.products.find(p => p.id === d.product_id);
        if (prod) prod.stock += Number(d.quantity);
      }
      db.details = db.details.filter(d => d.transaction_id !== id);
      db.transactions = db.transactions.filter(t => t.id !== id);
      saveDB(db);
      return { ok: true };
    }
  }

  if (resource === "details") {
    if (method === "GET") return db.details;
    if (method === "POST") {
      const txId = Number(body.transaction_id);
      const prodId = Number(body.product_id);
      const qty = Number(body.quantity);
      const prod = db.products.find(p => p.id === prodId);
      if (!prod) throw new Error("Product not found");
      if (qty <= 0) throw new Error("Quantity must be greater than 0");
      if (prod.stock < qty) throw new Error(`Insufficient stock for ${prod.name}`);
      prod.stock -= qty;
      const detail = {
        id: nextId(db.details),
        transaction_id: txId,
        product_id: prodId,
        quantity: qty,
        subtotal: prod.price * qty,
      };
      db.details.push(detail);
      recalcTransactionTotal(db, txId);
      saveDB(db);
      return detail;
    }
    if (method === "PUT" && id !== null) {
      const detail = db.details.find(d => d.id === id);
      if (!detail) throw new Error("Detail not found");
      const prod = db.products.find(p => p.id === detail.product_id);
      const newQty = Number(body.quantity);
      if (newQty <= 0) throw new Error("Quantity must be greater than 0");
      const diff = newQty - Number(detail.quantity);
      if (prod) {
        if (prod.stock < diff) throw new Error(`Insufficient stock for ${prod.name}`);
        prod.stock -= diff;
        detail.subtotal = prod.price * newQty;
      }
      detail.quantity = newQty;
      recalcTransactionTotal(db, detail.transaction_id);
      saveDB(db);
      return detail;
    }
    if (method === "DELETE" && id !== null) {
      const detail = db.details.find(d => d.id === id);
      if (detail) {
        const prod = db.products.find(p => p.id === detail.product_id);
        if (prod) prod.stock += Number(detail.quantity);
        const txId = detail.transaction_id;
        db.details = db.details.filter(d => d.id !== id);
        recalcTransactionTotal(db, txId);
        saveDB(db);
      }
      return { ok: true };
    }
  }

  throw new Error("Unknown endpoint");
}

function toast(msg, bad) {
  const t = $("toast");
  t.textContent = msg;
  t.className = "show" + (bad ? " bad" : "");
  setTimeout(() => (t.className = ""), 2500);
}

async function run(fn, okMsg) {
  try {
    await fn();
    if (okMsg) toast(okMsg);
    await render();
  } catch (e) {
    toast(e.message, true);
  }
}

// ---------- Entity configuration ----------
const nameOf = (list, id, key = "name") => (list.find(x => x.id === id) || {})[key] || "(deleted)";
const ENT = {
  products: {
    title: "Products", singular: "product", roles: ["admin"],
    cols: [["id", "ID"], ["name", "Name"], ["price", "Price", rp], ["stock", "Stock"], ["category", "Category"]],
    fields: [["name", "Name"], ["price", "Price", "number"], ["stock", "Stock", "number"], ["category", "Category"]],
  },
  customers: {
    title: "Customers", singular: "customer",
    cols: [["id", "ID"], ["name", "Name"], ["phone", "Phone"], ["address", "Address"]],
    fields: [["name", "Name"], ["phone", "Phone"], ["address", "Address"]],
  },
  details: {
    title: "Transaction Details", singular: "detail", path: "details",
    cols: [
      ["id", "ID"],
      ["transaction_id", "Transaction", v => "#" + v],
      ["product_id", "Product", v => nameOf(data.products, v)],
      ["quantity", "Qty"],
      ["subtotal", "Subtotal", rp],
    ],
    fields: [
      ["transaction_id", "Transaction", "select:transactions:id"],
      ["product_id", "Product", "select:products:name"],
      ["quantity", "Quantity", "number"],
    ],
    editOnly: ["quantity"],
  },
};

const PAGES = [
  ["dashboard", "Dashboard"],
  ["products", "Products"],
  ["customers", "Customers"],
  ["transactions", "Transactions"],
  ["details", "Transaction Details"],
  ["report", "Sales Report"],
];
const ADMIN_ONLY = ["products", "report"];

// ---------- Dialog ----------
function openForm(title, fields, values, onSave) {
  const f = $("dlg-form");
  f.innerHTML =
    `<h3>${esc(title)}</h3>` +
    fields
      .map(([key, label, type = "text"]) => {
        if (type.startsWith("select")) {
          const [, src, show] = type.split(":");
          const opts = data[src]
            .map(o => `<option value="${o.id}" ${o.id == values[key] ? "selected" : ""}>${esc(show === "id" ? "#" + o.id : o.name)}</option>`)
            .join("");
          return `<label>${label}<select name="${key}" required>${opts}</select></label>`;
        }
        return `<label>${label}<input name="${key}" type="${type}" value="${esc(values[key] ?? "")}" required ${type === "number" ? 'min="0" step="any"' : ""}></label>`;
      })
      .join("") +
    `<div class="buttons"><button class="btn ghost" type="button" id="cancel">Cancel</button><button class="btn" type="submit">Save</button></div>`;
  f.onsubmit = e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f));
    $("dlg").close();
    onSave(v);
  };
  $("cancel").onclick = () => $("dlg").close();
  $("dlg").showModal();
}

// ---------- Table ----------
function table(cols, rows, actions) {
  if (!rows.length) {
    return `<div class="empty">Nothing here yet. Use the button above to add the first record.</div>`;
  }
  return (
    `<div class="table-wrap"><table><thead><tr>${cols.map(c => `<th>${c[1]}</th>`).join("")}${actions ? "<th>Actions</th>" : ""}</tr></thead><tbody>` +
    rows
      .map(
        r =>
          `<tr>${cols.map(c => `<td>${esc(c[2] ? c[2](r[c[0]], r) : r[c[0]])}</td>`).join("")}${
            actions ? `<td class="act">${actions(r)}</td>` : ""
          }</tr>`
      )
      .join("") +
    `</tbody></table></div>`
  );
}
const rowButtons = r =>
  `<button class="btn sm ghost" data-edit="${r.id}">Edit</button><button class="btn sm danger" data-del="${r.id}">Delete</button>`;

// ---------- Pages ----------
async function loadData() {
  const [products, customers, transactions, details] = await Promise.all(
    ["products", "customers", "transactions", "details"].map(p => api("/" + p))
  );
  data = { products, customers, transactions, details };
}

async function renderDashboard() {
  const d = await api("/dashboard");
  $("content").innerHTML = `
    <div class="cards">
      <div class="card accent-blue"><b>${d.products}</b><span>Products</span></div>
      <div class="card accent-green"><b>${d.customers}</b><span>Customers</span></div>
      <div class="card accent-navy"><b>${d.transactions}</b><span>Transactions</span></div>
      <div class="card accent-red"><b>${d.low_stock.length}</b><span>Low-stock products</span></div>
    </div>
    <div class="panel">
      <h3>Products to restock (Stock &le; 5)</h3>
      ${
        d.low_stock.length
          ? table(
              [["name", "Product"], ["category", "Category"], ["stock", "Stock", v => v]],
              d.low_stock
            )
          : "<p class='ok-note'>All products have enough stock.</p>"
      }
    </div>`;
}

function renderCrud(key) {
  const e = ENT[key], path = e.path || key;
  $("page-actions").innerHTML = `<button class="btn" id="add">+ Add ${e.singular}</button>`;
  $("content").innerHTML = table(e.cols, data[key], rowButtons);
  $("add").onclick = () =>
    openForm("Add " + e.singular, e.fields, {}, v => run(() => api("/" + path, "POST", v), "Saved"));
  document.querySelectorAll("[data-edit]").forEach(b => (b.onclick = () => {
    const row = data[key].find(x => x.id == b.dataset.edit);
    const fields = e.editOnly ? e.fields.filter(f => e.editOnly.includes(f[0])) : e.fields;
    openForm("Edit " + e.singular, fields, row, v =>
      run(() => api(`/${path}/${row.id}`, "PUT", v), "Updated")
    );
  }));
  document.querySelectorAll("[data-del]").forEach(b => (b.onclick = () => {
    if (confirm("Delete this " + e.singular + "?")) {
      run(() => api(`/${path}/${b.dataset.del}`, "DELETE"), "Deleted");
    }
  }));
}

function renderTransactions() {
  $("page-actions").innerHTML = `<button class="btn" id="add">+ New sale</button>`;
  $("content").innerHTML = table(
    [
      ["id", "ID", v => "#" + v],
      ["date", "Date"],
      ["customer_id", "Customer", v => nameOf(data.customers, v)],
      ["total", "Total", rp],
    ],
    data.transactions,
    rowButtons
  );
  $("add").onclick = newSale;
  document.querySelectorAll("[data-edit]").forEach(b => (b.onclick = () => {
    const row = data.transactions.find(x => x.id == b.dataset.edit);
    openForm(
      "Edit transaction",
      [["customer_id", "Customer", "select:customers:name"], ["date", "Date", "date"]],
      row,
      v => run(() => api("/transactions/" + row.id, "PUT", v), "Updated")
    );
  }));
  document.querySelectorAll("[data-del]").forEach(b => (b.onclick = () => {
    if (confirm("Delete this transaction? Product stock will be restored.")) {
      run(() => api("/transactions/" + b.dataset.del, "DELETE"), "Deleted, stock restored");
    }
  }));
}

function newSale() {
  if (!data.customers.length || !data.products.length) {
    return toast("Add a customer and a product first", true);
  }
  const f = $("dlg-form");
  const prodOpts = data.products
    .map(p => `<option value="${p.id}">${esc(p.name)} (${rp(p.price)}, stock ${p.stock})</option>`)
    .join("");
  const itemRow = () =>
    `<div class="row"><select class="p">${prodOpts}</select><input class="q" type="number" min="1" value="1"></div>`;
  f.innerHTML = `<h3>New sale</h3>
    <label>Customer<select id="cust">${data.customers.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>
    <div id="items">${itemRow()}</div>
    <button class="btn ghost sm" type="button" id="more">+ Add another product</button>
    <div class="buttons"><button class="btn ghost" type="button" id="cancel">Cancel</button><button class="btn" type="submit">Process sale</button></div>`;
  $("more").onclick = () => $("items").insertAdjacentHTML("beforeend", itemRow());
  $("cancel").onclick = () => $("dlg").close();
  f.onsubmit = e => {
    e.preventDefault();
    const items = [...document.querySelectorAll("#items .row")].map(r => ({
      product_id: r.querySelector(".p").value,
      quantity: r.querySelector(".q").value,
    }));
    $("dlg").close();
    run(() => api("/transactions", "POST", { customer_id: $("cust").value, items }), "Sale processed, stock updated");
  };
  $("dlg").showModal();
}

async function renderReport() {
  const r = await api("/report");
  $("content").innerHTML = `
    <div class="cards">
      <div class="card accent-green"><b>${rp(r.total_revenue)}</b><span>Total revenue</span></div>
      <div class="card accent-blue"><b>${r.total_transactions}</b><span>Transactions</span></div>
    </div>
    <div class="panel"><h3>Products sold</h3>${table(
      [["product", "Product"], ["quantity", "Qty sold"], ["revenue", "Revenue", rp]],
      r.products_sold
    )}</div>
    <div class="panel"><h3>Transaction history</h3>${table(
      [
        ["id", "ID", v => "#" + v],
        ["date", "Date"],
        ["customer_id", "Customer", v => nameOf(data.customers, v)],
        ["total", "Total", rp],
      ],
      data.transactions
    )}</div>`;
}

async function render() {
  document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("active", b.dataset.page === page));
  $("page-title").textContent = PAGES.find(p => p[0] === page)[1];
  $("page-actions").innerHTML = "";
  try {
    await loadData();
    if (page === "dashboard") await renderDashboard();
    else if (page === "transactions") renderTransactions();
    else if (page === "report") await renderReport();
    else renderCrud(page);
  } catch (e) {
    toast(e.message, true);
  }
}

// ---------- Auth ----------
function showApp() {
  $("login-view").hidden = !!user;
  $("app-view").hidden = !user;
  if (!user) return;
  $("user-label").textContent = `${user.username} (${user.role})`;
  $("nav").innerHTML = PAGES.filter(p => user.role === "admin" || !ADMIN_ONLY.includes(p[0]))
    .map(p => `<button data-page="${p[0]}">${p[1]}</button>`)
    .join("");
  document.querySelectorAll("#nav button").forEach(b => (b.onclick = () => {
    page = b.dataset.page;
    render();
  }));
  page = "dashboard";
  render();
}

$("to-register").onclick = () => {
  $("login-form").hidden = true;
  $("register-form").hidden = false;
  $("login-error").textContent = "";
  $("register-error").textContent = "";
};

$("to-login").onclick = () => {
  $("register-form").hidden = true;
  $("login-form").hidden = false;
  $("login-error").textContent = "";
  $("register-error").textContent = "";
};

$("register-form").onsubmit = async e => {
  e.preventDefault();
  try {
    const res = await api("/register", "POST", {
      username: $("reg-username").value,
      password: $("reg-password").value,
    });
    $("register-error").textContent = "";
    $("register-form").reset();
    $("register-form").hidden = true;
    $("login-form").hidden = false;
    $("username").value = res.username;
    toast("Cashier account registered! Please sign in.");
  } catch (err) {
    $("register-error").textContent = err.message;
  }
};

$("login-form").onsubmit = async e => {
  e.preventDefault();
  try {
    user = await api("/login", "POST", {
      username: $("username").value,
      password: $("password").value,
    });
    sessionStorage.setItem("user", JSON.stringify(user));
    $("login-error").textContent = "";
    showApp();
  } catch (err) {
    $("login-error").textContent = err.message;
  }
};

$("logout").onclick = () => {
  user = null;
  sessionStorage.removeItem("user");
  showApp();
};

$("reset-demo").onclick = () => {
  if (confirm("Reset semua data demo kembali ke data awal?")) {
    localStorage.removeItem(STORE_KEY);
    toast("Demo data reset");
    render();
  }
};

showApp();
