/* Enlace de WhatsApp de Benev: se define UNA sola vez acá.
   footer.js se carga antes que cart.js, que lo usa para el pedido. */
const BENEV_WHATSAPP_URL = "https://wa.me/5493492603416";

/* Escapa texto antes de insertarlo con innerHTML (B11): un dato de la base
   con < > " ' & no puede romper la página ni inyectar código.
   Global: lo usan card.js, products.js y cart.js (todos cargan después). */
function escapeHTML(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

class Footer {
  render() {
    const year = new Date().getFullYear();
    return `
<footer class="footer">
  <div class="container footer-container">

    <div class="footer-brand">
      <img src="assets/img/opt/BenevSinFondoBlanco-120.webp" alt="Benev" loading="lazy" decoding="async">
      <p>Hecho con intención.</p>
      <p>Los detalles cuentan. Nosotros empezamos por ellos.</p>
    </div>

    <div class="footer-links">
      <div>
        <h4>Navigate</h4>
        <a href="index.html">Home</a>
        <a href="shop.html">Shop</a>
      </div>
      <div>
        <h4>Contact</h4>
        <a href="https://instagram.com/benev.oficial" target="_blank" rel="noopener">Instagram</a>
        <a href="${BENEV_WHATSAPP_URL}" target="_blank" rel="noopener">WhatsApp</a>
      </div>
      <div>
        <h4>Ayuda</h4>
        <a href="legales.html#envios">Envíos y cambios</a>
        <a href="legales.html">Legales y privacidad</a>
        <a href="legales.html#arrepentimiento">Botón de arrepentimiento</a>
        <a href="https://www.argentina.gob.ar/produccion/defensadelconsumidor/formulario" target="_blank" rel="noopener">Defensa del consumidor</a>
      </div>
    </div>

  </div> 

  <div class="container footer-bottom">
    © ${year} Benev — Built Different.
  </div>
</footer>
    `;
  }
}

document.getElementById('footer').innerHTML = new Footer().render();