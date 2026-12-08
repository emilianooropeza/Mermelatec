const INITIAL_STOCK = 100;
const RETAIL_PRICE = 25;
const WHOLESALE_PRICE = 18;
const WHOLESALE_MINIMUM = 12;
const STORAGE_KEY = "mermelatec-demo-store-v1";

let stock = INITIAL_STOCK;
let cart = [];

const $ = (selector) => document.querySelector(selector);
const money = (amount) => `$${amount.toLocaleString("es-MX")} MXN`;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (Number.isInteger(saved.stock) && saved.stock >= 0 && saved.stock <= INITIAL_STOCK) stock = saved.stock;
    if (Array.isArray(saved.cart)) cart = saved.cart.filter(item => item.id === "incognita" && Number.isInteger(item.qty) && item.qty > 0);
  } catch (_) {
    stock = INITIAL_STOCK;
    cart = [];
  }
}
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ stock, cart }));
}
function cartUnits() { return cart.reduce((sum, item) => sum + item.qty, 0); }
function unitPrice() { return cartUnits() >= WHOLESALE_MINIMUM ? WHOLESALE_PRICE : RETAIL_PRICE; }
function cartTotal() { return cartUnits() * unitPrice(); }
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2500);
}
function updateStock() {
  $("#stockValue").textContent = stock;
  $("#stockValueMoney").textContent = money(stock * RETAIL_PRICE);
  $("#stockStatus").textContent = stock > 20 ? "Disponibilidad inicial" : stock > 0 ? "Pocas unidades disponibles" : "Agotado";
  $("#stockBar").style.width = `${(stock / INITIAL_STOCK) * 100}%`;
  $("#stockBar").style.background = stock > 20 ? "var(--green)" : stock > 0 ? "#bd8b38" : "#9b344a";
}
function renderCart() {
  const units = cartUnits();
  $("#cartCount").textContent = units;
  $("#cartUnits").textContent = units;
  $("#cartPricing").textContent = units ? `${money(unitPrice())} por unidad` : "—";
  $("#cartTotal").textContent = money(cartTotal());
  $("#prepareOrder").disabled = units === 0;
  if (!units) {
    $("#cartItems").innerHTML = '<p class="empty-cart">Tu carrito está vacío. Agrega Incógnita para comenzar.</p>';
  } else {
    $("#cartItems").innerHTML = cart.map(item => `
      <div class="cart-item">
        <div><strong>Incógnita · 250 g</strong><small>${money(unitPrice())} por unidad · ${item.qty} unidad(es)</small></div>
        <div class="quantity-control">
          <button data-action="minus" aria-label="Quitar una unidad">−</button>
          <b>${item.qty}</b>
          <button data-action="plus" aria-label="Agregar una unidad" ${item.qty >= stock ? "disabled" : ""}>+</button>
        </div>
      </div>`).join("");
    $("#cartItems").querySelectorAll('[data-action="minus"]').forEach(button => button.addEventListener("click", () => changeQuantity(-1)));
    $("#cartItems").querySelectorAll('[data-action="plus"]').forEach(button => button.addEventListener("click", () => changeQuantity(1)));
  }
}
function changeQuantity(delta) {
  const item = cart[0];
  if (!item) return;
  const next = item.qty + delta;
  if (next <= 0) cart = [];
  else if (next <= stock) item.qty = next;
  else showToast("No hay más unidades disponibles en el inventario de demostración.");
  saveState();
  renderCart();
}
function addToCart() {
  if (stock <= 0) return showToast("Por el momento no hay unidades disponibles.");
  if (!cart.length) cart.push({ id: "incognita", qty: 1 });
  else if (cart[0].qty < stock) cart[0].qty += 1;
  else return showToast("Alcanzaste las existencias disponibles.");
  saveState();
  renderCart();
  showToast("Incógnita se agregó a tu carrito.");
}
function openCart() {
  $("#cartOverlay").classList.add("open");
  $("#cartOverlay").setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeCart() {
  $("#cartOverlay").classList.remove("open");
  $("#cartOverlay").setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}
function prepareOrder() {
  const units = cartUnits();
  if (!units) return;
  if (units > stock) return showToast("La cantidad supera el inventario disponible.");
  const price = unitPrice();
  const total = cartTotal();
  const summary = [
    "PEDIDO DE DEMOSTRACIÓN · MERMELATEC",
    "Producto: Incógnita (250 g)",
    `Cantidad: ${units} tarrito(s)`,
    `Precio unitario aplicado: ${money(price)}${units >= WHOLESALE_MINIMUM ? " (mayoreo)" : " (individual)"}`,
    `Total estimado: ${money(total)}`,
    "Este pedido es una simulación del sitio web; no se realizó ningún pago."
  ].join("\n");
  const accepted = window.confirm(`${summary}\n\n¿Registrar este pedido de prueba y descontar las unidades del inventario local?`);
  if (!accepted) return;
  stock -= units;
  cart = [];
  saveState();
  updateStock();
  renderCart();
  closeCart();
  showToast("Pedido de prueba registrado. El inventario local se actualizó.");
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(summary).catch(() => {});
  }
}
document.addEventListener("DOMContentLoaded", () => {
  loadState();
  updateStock();
  renderCart();
  $("#year").textContent = new Date().getFullYear();
  document.querySelectorAll(".add-to-cart").forEach(button => button.addEventListener("click", addToCart));
  $("#openCart").addEventListener("click", openCart);
  $("#contactCart").addEventListener("click", openCart);
  $("#closeCart").addEventListener("click", closeCart);
  $("#cartOverlay").addEventListener("click", event => { if (event.target === $("#cartOverlay")) closeCart(); });
  $("#prepareOrder").addEventListener("click", prepareOrder);
  $("#menuToggle").addEventListener("click", () => {
    const nav = $("#mainNav");
    const opened = nav.classList.toggle("open");
    $("#menuToggle").setAttribute("aria-expanded", String(opened));
    $("#menuToggle").textContent = opened ? "×" : "☰";
  });
  $("#mainNav").querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    $("#mainNav").classList.remove("open");
    $("#menuToggle").setAttribute("aria-expanded", "false");
    $("#menuToggle").textContent = "☰";
  }));
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeCart(); });
});
