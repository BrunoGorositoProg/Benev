class Navbar {
  render() {
    return `
<header class="navbar">
  <div class="container navbar-container">

    <a href="index.html" class="nav-logo">
      <img src="assets/img/opt/BenevSinFondo-120.webp" alt="Benev" width="521" height="120">
    </a>

    <nav class="nav-menu">
      <a href="index.html">Home</a>
      <a href="shop.html">Shop</a>
      <a href="haul.html">Haul</a>
    </nav>

    <div class="nav-actions">
      <a href="cuenta.html" class="nav-icon" aria-label="Mi cuenta">
        <i class="fa-solid fa-user" aria-hidden="true"></i>
      </a>
      <button id="cart-button" class="nav-icon" aria-label="Abrir carrito" aria-controls="cart-drawer-panel" aria-expanded="false">
        <i class="fa-solid fa-bag-shopping" aria-hidden="true"></i>
        <span id="cart-count" aria-hidden="true">0</span>
      </button>
      <button id="menu-button" class="nav-icon mobile-only" aria-label="Abrir menú" aria-controls="mobile-menu" aria-expanded="false">
        <i class="fa-solid fa-bars"></i>
      </button>
    </div>

  </div> 
</header>

<div id="mobile-menu" class="mobile-menu">
  <a href="index.html">Home</a>
  <a href="shop.html">Shop</a>
  <a href="haul.html">Haul</a>
</div>

<div id="cart-drawer"></div>
    `;
  }
}

document.getElementById('navbar').innerHTML = new Navbar().render();

/* MOBILE MENU */
const menuButton  = document.getElementById('menu-button');
const mobileMenu  = document.getElementById('mobile-menu');
const menuIcon    = menuButton?.querySelector('i');

menuButton?.addEventListener('click', () => {
  const open = mobileMenu.classList.toggle('active');
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  if (menuIcon) {
    menuIcon.className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
  }
});

/* Close on link click */
mobileMenu?.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    mobileMenu.classList.remove('active');
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.setAttribute('aria-label', 'Abrir menú');
    if (menuIcon) menuIcon.className = 'fa-solid fa-bars';
  });
});

/* SCROLL */
const navbar = document.querySelector('.navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });