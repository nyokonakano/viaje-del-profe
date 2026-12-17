const C = window.CONFIG, $ = id => document.getElementById(id);
const sb = supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
const money = n => 'S/ ' + Number(n).toLocaleString('es-PE', { maximumFractionDigits: 2 });
let rows = [];
const aMsg = t => { $('aMsg').hidden = !t; $('aMsg').textContent = t || ''; };

$('login').addEventListener('submit', async e => {
  e.preventDefault();
  const button = $('login').querySelector('button[type=submit]');
  button.disabled = true; button.textContent = 'Ingresando…';
  const { error } = await sb.auth.signInWithPassword({ email: $('email').value.trim(), password: $('pass').value });
  $('loginMsg').hidden = !error;
  if (error) $('loginMsg').textContent = 'Correo o contraseña incorrectos.';
  else await mostrar();
  button.disabled = false; button.textContent = 'Entrar';
});
$('salir').onclick = async () => { await sb.auth.signOut(); location.reload(); };

async function mostrar() {
  const { data } = await sb.auth.getSession();
  if (!data.session) return;
  const { data: userData } = await sb.auth.getUser();
  const { data: admin, error } = await sb.from('app_admins').select('user_id').eq('user_id', userData.user.id).maybeSingle();
  if (error || !admin) {
    await sb.auth.signOut();
    $('loginMsg').hidden = false;
    $('loginMsg').textContent = 'Esta cuenta no tiene permisos de administración.';
    return;
  }
  $('login').hidden = true; $('panel').hidden = false; $('salir').hidden = false;
  cargar();
}
async function cargar() {
  const { data, error } = await sb.from('donations').select('*').order('created_at', { ascending: false });
  if (error) return aMsg('No se pudieron leer los aportes.');
  rows = data; pintar();
}
function pintar() {
  const sum = est => rows.filter(d => d.estado === est).reduce((s, d) => s + Number(d.monto), 0);
  $('aVer').textContent = money(sum('verificada')); $('aPen').textContent = money(sum('pendiente')); $('aN').textContent = rows.length;
  $('aEmpty').hidden = rows.length > 0;
  const tb = $('tbody'); tb.textContent = '';
  rows.forEach(d => {
    const tr = document.createElement('tr');
    const cell = t => { const td = document.createElement('td'); td.textContent = t; tr.appendChild(td); return td; };
    cell(new Date(d.created_at).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }));
    const nt = cell(d.nombre); if (d.mensaje) { const m = document.createElement('div'); m.className = 'muted'; m.textContent = d.mensaje; nt.appendChild(m); }
    cell(money(d.monto)).className = 'amt';
    const st = document.createElement('td'), p = document.createElement('span'); p.className = 'pill ' + d.estado; p.textContent = d.estado; st.appendChild(p); tr.appendChild(st);
    const cp = document.createElement('td'), b = document.createElement('button'); b.className = 'btn ghost small'; b.type = 'button'; b.textContent = 'Ver captura';
    b.onclick = async () => { const r = await sb.storage.from('comprobantes').createSignedUrl(d.comprobante_path, 120); if (r.data) window.open(r.data.signedUrl, '_blank', 'noopener'); else aMsg('No se pudo abrir el comprobante.'); };
    cp.appendChild(b); tr.appendChild(cp);
    const ac = document.createElement('td'), r = document.createElement('div'); r.className = 'row';
    const mk = (t, fn) => { const x = document.createElement('button'); x.className = 'btn ghost small'; x.type = 'button'; x.textContent = t; x.onclick = fn; r.appendChild(x); };
    if (d.estado !== 'verificada') mk('Verificar', () => estado(d.id, 'verificada'));
    if (d.estado !== 'rechazada') mk('Rechazar', () => estado(d.id, 'rechazada'));
    ac.appendChild(r); tr.appendChild(ac); tb.appendChild(tr);
  });
}
async function estado(id, est) {
  const { error } = await sb.from('donations').update({ estado: est }).eq('id', id);
  if (error) return aMsg('No se pudo actualizar el estado.');
  aMsg(''); cargar();
}
$('csv').onclick = () => {
  const q = s => '"' + String(s ?? '').replace(/"/g, '""') + '"';
  const l = [['Fecha', 'Nombre', 'Monto', 'Mensaje'].join(',')];
  rows.filter(d => d.estado === 'verificada').reverse().forEach(d => l.push([q(d.created_at), q(d.nombre), d.monto, q(d.mensaje)].join(',')));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + l.join('\n')], { type: 'text/csv' }));
  a.download = 'aportes-verificados-viaje-chincha.csv'; a.click();
};
mostrar();
