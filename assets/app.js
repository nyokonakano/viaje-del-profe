const C = window.CONFIG, $ = id => document.getElementById(id);
const sb = supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
const money = n => 'S/ ' + Number(n).toLocaleString('es-PE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const msg = (t, k) => { const e = $('formMsg'); e.hidden = !t; e.textContent = t || ''; e.className = 'msg ' + k; };

$('yapeNum').textContent = String(C.YAPE_NUMERO).replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
$('titular').textContent = $('titular2').textContent = $('org').textContent = C.YAPE_TITULAR;

$('copiar').onclick = async () => {
  const b = $('copiar');
  try { await navigator.clipboard.writeText(String(C.YAPE_NUMERO)); b.textContent = 'Número copiado ✓'; }
  catch { b.textContent = 'No se pudo copiar'; }
  setTimeout(() => b.textContent = 'Copiar número', 2200);
};
document.querySelectorAll('.chip').forEach(c => c.onclick = () => {
  $('monto').value = c.dataset.v; marcar(); $('monto').focus();
});
$('monto').addEventListener('input', marcar);
function marcar() {
  document.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', String(Number(x.dataset.v) === Number($('monto').value))));
}

async function cargarMuro() {
  const { data, error } = await sb.from('muro').select('*').order('created_at', { ascending: false }).limit(100);
  if (error) { $('wallEmpty').hidden = false; $('wallEmpty').textContent = 'No se pudo cargar el muro de colaboradores. Inténtalo nuevamente más tarde.'; return; }
  const total = data.reduce((s, d) => s + Number(d.monto), 0);
  $('total').textContent = money(total);
  $('wallEmpty').hidden = data.length > 0;
  if (data.length) $('wallEmpty').textContent = 'Aún no hay aportes verificados.';
  const ul = $('wall'); ul.textContent = '';
  data.forEach(d => {
    const li = document.createElement('li'), l = document.createElement('div'), a = document.createElement('div'), n = document.createElement('strong');
    n.textContent = d.nombre; l.appendChild(n);
    if (d.mensaje) { const m = document.createElement('div'); m.className = 'm'; m.textContent = '“' + d.mensaje + '”'; l.appendChild(m); }
    a.className = 'amt'; a.textContent = money(d.monto); li.append(l, a); ul.appendChild(li);
  });
}

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const nombre = $('nombre').value.trim(), monto = Number($('monto').value), file = $('comprobante').files[0];
  if (nombre.length < 3) return msg('Escribe tu nombre completo.', 'err');
  if (!Number.isFinite(monto) || monto < 1 || monto > 10000) return msg('Indica un monto válido (entre S/ 1 y S/ 10,000).', 'err');
  if (!file) return msg('Sube la captura de tu comprobante de Yape.', 'err');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return msg('El comprobante debe ser JPG, PNG o WebP.', 'err');
  if (file.size > 5 * 1024 * 1024) return msg('La imagen pesa más de 5 MB. Sube una más liviana.', 'err');

  const button = $('enviar'); button.disabled = true; button.textContent = 'Enviando…'; msg('Estamos registrando tu aporte. No cierres esta página.', 'ok');
  let uploadedPath = null;
  try {
    const ext = file.type.split('/')[1].replace('jpeg', 'jpg');
    uploadedPath = crypto.randomUUID() + '.' + ext;
    const up = await sb.storage.from('comprobantes').upload(uploadedPath, file, { contentType: file.type, upsert: false });
    if (up.error) throw up.error;
    const ins = await sb.from('donations').insert({ nombre, monto, mensaje: $('mensaje').value.trim() || null, comprobante_path: uploadedPath });
    if (ins.error) {
      await sb.storage.from('comprobantes').remove([uploadedPath]);
      throw ins.error;
    }
    $('form').reset(); marcar();
    msg('¡Gracias, ' + nombre.split(' ')[0] + '! Recibimos tu aporte. Será revisado antes de aparecer en el muro.', 'ok');
  } catch (err) {
    console.error('Error al registrar aporte:', err);
    msg('No se pudo registrar tu aporte. Verifica tu conexión e inténtalo nuevamente.', 'err');
  } finally {
    button.disabled = false; button.textContent = 'Enviar mi aporte';
  }
});
cargarMuro();
