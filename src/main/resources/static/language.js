// Capture only the initial interface. Dynamic views translate their own labels,
// keeping visitor input, URLs and saved data out of the dictionary.
(() => {
  const translations = {
    "Portfolio": "Portafolio",
    "A local workspace for short links, custom aliases, and click statistics.": "Un espacio local para acortar enlaces, elegir alias y consultar clics.",
    "LinkPocket — a little link, a clear destination": "LinkPocket · Enlaces cortos con destino claro",
    "LinkPocket home": "Inicio de LinkPocket",
    "YOUR WORKSPACE": "TU ESPACIO",
    "Link library": "Mis enlaces",
    "Local workspace": "Espacio local",
    "Built with Java & Spring Boot": "Creado con Java y Spring Boot",
    "by Carlos Cardoza": "por Carlos Cardoza",
    "WORKSPACE": "MI ESPACIO",
    "LINK LIBRARY": "ENLACES",
    "PORTFOLIO DEMO": "DEMO DEL PORTAFOLIO",
    "LESS LENGTH. MORE CLARITY.": "MENOS CARACTERES, MÁS CLARIDAD.",
    "Good links.": "Enlaces cortos.",
    "Small packages.": "Fáciles de recordar.",
    "Create memorable links, give them a useful lifetime,": "Crea enlaces personalizados, elige su duración",
    "and see where the clicks take you.": "y consulta cuántos clics reciben.",
    "READY TO GO": "LISTO PARA USAR",
    "Link statistics": "Estadísticas de enlaces",
    "SAVED LINKS": "GUARDADOS",
    "in your latest 100": "entre tus últimos 100",
    "TOTAL CLICKS": "CLICS TOTALES",
    "across the links shown": "en los enlaces visibles",
    "ACTIVE LINKS": "ACTIVOS",
    "ready for their next click": "listos para usarse",
    "Make room for a shorter link": "Acorta un enlace",
    "Paste your destination. We’ll take care of the small stuff.": "Pega aquí la dirección que quieres acortar.",
    "Destination URL": "URL de destino",
    "https://example.com/something-worth-sharing": "https://example.com/para-compartir",
    "Custom alias": "Alias personalizado",
    "(optional)": "(opcional)",
    "my-next-big-idea": "mi-gran-idea",
    "3–32 letters, numbers, hyphens, or underscores.": "De 3 a 32 letras, números, guiones o guiones bajos.",
    "Expiration": "Vencimiento",
    "Your local time. Leave blank for no expiration.": "Hora local. Deja el campo vacío para que no venza.",
    "HTTP & HTTPS destinations only.": "Solo se admiten destinos HTTP y HTTPS.",
    "Create short link": "Crear enlace corto",
    "A HOME FOR EVERY DESTINATION": "TUS DESTINOS EN UN SOLO LUGAR",
    "Your link library": "Mis enlaces",
    "↻ Refresh": "↻ Actualizar",
    "Search saved links": "Buscar enlaces guardados",
    "Search by destination or alias…": "Buscar por destino o alias…",
    "Your next good link starts here.": "Aquí aparecerán tus enlaces.",
    "Create your first short link using the form above.": "Crea tu primer enlace corto con el formulario de arriba.",
    "Showing the latest 100 links. Counts update when you refresh.": "Se muestran los últimos 100 enlaces. Actualiza para ver los clics recientes.",
    "Small links. Thoughtful details.": "Enlaces cortos, detalles cuidados.",
    "LOCAL DEMO · NO ACCOUNT REQUIRED": "DEMO LOCAL · SIN REGISTRO",
    "A demo workspace for short links, custom aliases, and click statistics.": "Demo para acortar enlaces, elegir alias y consultar clics.",
    "Demo session ended. Reload the page to start again.": "La sesión terminó. Recarga la página para empezar de nuevo.",
    "Demo limit reached. Wait a minute.": "Alcanzaste el límite de la demo. Espera un minuto.",
    "Demo temporarily unavailable": "La demo no está disponible en este momento.",
    "30-minute demo": "Demo de 30 minutos",
    "SESSION DEMO · NO ACCOUNT REQUIRED": "DEMO TEMPORAL · SIN REGISTRO",
    "Try the portfolio, its demos or the GitHub profile. Links work only in this browser session.": "Prueba el portafolio, sus demos o el perfil de GitHub. Los enlaces solo funcionan en esta sesión de tu navegador.",
    "Your local time. All links end with this session.": "Hora local. Los enlaces vencen al terminar la sesión.",
    "Approved destinations only · 30-minute demo.": "Solo destinos autorizados · Demo de 30 minutos.",
    "The request could not be completed.": "No se pudo completar la solicitud.",
    "Short link copied to your clipboard.": "Enlace corto copiado al portapapeles.",
    "Copy this short link:": "Copia este enlace corto:",
    "Ready to share:": "Listo para compartir:",
    "Ready to try in this browser:": "Listo para probar en este navegador:",
    "Expired": "Vencido",
    "Active": "Activo",
    "click": "clic",
    "clicks": "clics",
    "Expires": "Vence el",
    "No expiration": "Sin vencimiento",
    "Session only": "Solo en esta sesión",
    "Copy link": "Copiar enlace",
    "Copy short link": "Copiar enlace corto",
    "No links match that search.": "No se encontraron enlaces.",
    "Try another destination or alias.": "Prueba con otro destino o alias.",
    "Choose a demo site or https://github.com/crcardoza": "Elige una demo del portafolio o https://github.com/crcardoza",
    "That alias is already in use.": "Ese alias ya está en uso.",
    "Could not allocate a link. Please retry.": "No se pudo crear el enlace. Vuelve a intentarlo.",
    "Provide an HTTP or HTTPS URL up to 2048 characters.": "Escribe una URL HTTP o HTTPS de hasta 2048 caracteres.",
    "Use a complete HTTP or HTTPS URL without embedded credentials.": "Usa una URL HTTP o HTTPS completa sin credenciales.",
    "Expiration must be in the future.": "La fecha de vencimiento debe ser futura.",
    "Expiration is outside the supported date range.": "La fecha de vencimiento está fuera del intervalo permitido.",
    "Alias must have 3–32 letters, numbers, underscores, or hyphens.": "Usa de 3 a 32 letras, números, guiones bajos o guiones para el alias.",
    "Failed to fetch": "No se pudo conectar. Vuelve a intentarlo."
  };
  const hosted = /(^|\.)carlosrcardoza\.uk$/.test(location.hostname);

  function preference() {
    try {
      const value = hosted ? document.cookie.match(/(?:^|; *)cc_lang=(en|es)(?:;|$)/)?.[1]
        : localStorage.getItem('cc_lang');
      return value === 'es' ? 'es' : 'en';
    } catch { return 'en'; }
  }

  function remember(language) {
    try {
      if (hosted) document.cookie = 'cc_lang=' + language + '; Domain=carlosrcardoza.uk; Path=/; Max-Age=31536000; Secure; SameSite=Lax';
      else localStorage.setItem('cc_lang', language);
    } catch { /* Still switch the current page when storage is blocked. */ }
  }

  let language = preference();
  const bindings = [];
  const t = key => language === 'es' && Object.hasOwn(translations, key) ? translations[key] : key;
  function bind(root) {
    const tree = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = tree.nextNode(); node; node = tree.nextNode()) {
      const original = node.data;
      const key = original.trim();
      if (!Object.hasOwn(translations, key)) continue;
      const target = node;
      bindings.push(() => { target.data = original.replace(key, () => t(key)); });
    }
    for (const el of root.querySelectorAll('[aria-label], [placeholder], [title], meta[name=description]')) {
      for (const attr of ['aria-label', 'placeholder', 'title', 'content']) {
        const key = el.getAttribute(attr);
        if (key && Object.hasOwn(translations, key)) bindings.push(() => el.setAttribute(attr, t(key)));
      }
    }
  }

  const switches = document.querySelectorAll('.lang-toggle');
  function render() {
    document.documentElement.lang = language;
    bindings.forEach(update => update());
    switches.forEach(button => {
      button.lang = language === 'es' ? 'en' : 'es';
      button.querySelector('span').textContent = language === 'es' ? 'English' : 'Español';
    });
    window.dispatchEvent(new Event('languagechangeapp'));
  }
  bind(document);
  window.i18n = { t, get es() { return language === 'es'; }, get locale() { return language + '-US'; } };
  switches.forEach(button => button.addEventListener('click', () => {
    language = language === 'es' ? 'en' : 'es';
    remember(language);
    render();
  }));
  function sync() {
    const next = preference();
    if (next !== language) { language = next; render(); }
  }
  window.addEventListener('pageshow', sync);
  window.addEventListener('focus', sync);
  render();
})();
