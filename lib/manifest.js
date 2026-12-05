(function () {
  "use strict";
  // Only data that main.js actually reads lives here.
  window.__BRAND__ = {
    name: "Calyzzo",
    contact: {
      whatsapp: "56921944986",
      instagram: "https://www.instagram.com/calyzzo/",
      facebook: "https://www.facebook.com/calyzzo",
      tiktok: "https://www.tiktok.com/@calyzzo"
    },

    // Real bookings go here as "YYYY-MM-DD" strings. While the list is empty the
    // calendar hides the "Ocupado" legend (availability is confirmed by WhatsApp).
    fechasOcupadas: []
  };
})();
