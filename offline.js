(() => {
  const l = (navigator.language || 'en').toLowerCase();
  const T = /^pt/.test(l) ? ['Sem conexão com o Kastel', 'O Kastel precisa de internet para entrar na sua conta e abrir o estúdio. Confira a conexão e tente de novo.', 'Tentar de novo']
    : /^es/.test(l) ? ['Sin conexión con Kastel', 'Kastel necesita internet para entrar en tu cuenta y abrir el estudio. Revisa la conexión e inténtalo de nuevo.', 'Intentar de nuevo']
    : ['Can\'t reach Kastel', 'Kastel needs the internet to sign in and open the studio. Check your connection and try again.', 'Try again'];
  document.getElementById('t').textContent = T[0]; document.getElementById('p').textContent = T[1]; document.getElementById('b').textContent = T[2];
  let u = 'https://kastel.web.app/';
  try { const q = new URL(new URLSearchParams(location.search).get('u') || ''); if (q.protocol === 'https:' && (q.hostname === 'kastel.web.app' || q.hostname === 'kastel.firebaseapp.com')) u = q.href; } catch (e) {}
  document.getElementById('b').onclick = () => { location.href = u; };
  addEventListener('online', () => { location.href = u; });
})();
