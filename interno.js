// ===== Cuadrillas internas (pestaña 3) =====
// Mismo archivo de bonos que "Avance de póliza", técnicos con Contratista = "Interno".
// Una ficha por distrito. Solo productividad (sin montos): días, folios, folios al día, soporte, recolección, festivo,
// contra las mismas metas del esquema (25 días, 3.5 folios al día). Técnicos con el mismo nombre en un distrito = una cuadrilla.
var IN = null, INI = -1;
var IN_META = { dias: 25, prod: 3.5, diasMes: 26, festMin: 3 };

function inNorm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim(); }
// "CTA-TPI-INT-GBA GDL BARRANCA" → GBA · GDL Barranca;  "CTA-TPI-MLT-GDL MLT GUADALAJARA" → MLT-GDL · MLT Guadalajara
function inDist(suc) { var m = String(suc || '').trim().toUpperCase().match(/^CTA-TPI-([A-Z]+)-([A-Z]+)\s*(.*)$/);
  if (!m) return { k: String(suc || '?'), n: titleName(String(suc || 'Sin sucursal')) };
  return { k: m[1] === 'INT' ? m[2] : m[1] + '-' + m[2], n: titleName(m[3] || m[2]).replace(/\b(Gdl|Mlt|Cdmx)\b/g, function (x) { return x.toUpperCase(); }) }; }
function inN(n) { return Math.round(n || 0).toLocaleString('en-US'); }

function inCompute(mk) {
  var y = +mk.slice(0, 4), m = +mk.slice(5, 7) - 1, last = new Date(y, m + 1, 0).getDate();
  var fest = Calc.FESTIVOS.filter(function (f) { return f.slice(0, 7) === mk; });
  var per = {}, corte = '';
  DATA.rows.forEach(function (r) {
    if (r[1].slice(0, 7) !== mk) return;
    var t = DATA.tec[r[0]]; if (!t || String(t.contratista || '').trim().toUpperCase() !== 'INTERNO') return;
    if (r[1] > corte) corte = r[1];
    var dd = inDist(t.sucursal), dist = dd.k, k = dist + '|' + inNorm(t.nombre || r[0]);
    var x = per[k] || (per[k] = { u: [], nombre: t.nombre || r[0], sucursal: t.sucursal, dist: dist, dn: dd.n, dias: {}, fol: 0, sop: 0, reco: 0, fest: 0, porTipo: {} });
    if (x.u.indexOf(r[0]) < 0) x.u.push(r[0]);
    x.dias[r[1]] = (x.dias[r[1]] || 0) + 1;
    x.porTipo[r[2] || 'Sin tipo'] = (x.porTipo[r[2] || 'Sin tipo'] || 0) + 1;
    if (fest.indexOf(r[1]) >= 0) { if (r[2] !== 'Recoleccion') x.fest++; return; }
    x.fol++; if (r[2] === 'Soporte') x.sop++; if (r[2] === 'Recoleccion') x.reco++;
  });
  if (!corte) return { monthKey: mk, distritos: [] };
  function hab(h) { var n = 0; for (var d = 1; d <= h; d++) if (new Date(y, m, d).getDay() !== 0) n++; return n; }
  var cd = +corte.slice(8, 10), totH = hab(last), pasH = hab(cd), restH = Math.max(0, totH - pasH);
  var D = {};
  Object.keys(per).forEach(function (k) {
    var x = per[k], d = Object.keys(x.dias).length, rate = Math.min(1, d / Math.max(1, pasH)), addD = rate * restH, fpd = d ? x.fol / d : 0;
    var t = { u: x.u, nombre: x.nombre, sucursal: x.sucursal, dist: x.dist, d: d, dProj: Math.min(totH, d + addD), maxPos: d + restH,
      fol: x.fol, folProj: x.fol + fpd * addD, sop: x.sop, reco: x.reco, fest: x.fest, fpd: fpd, porDia: x.dias, porTipo: x.porTipo };
    t.prodT = t.folProj / IN_META.diasMes;
    t.grupo = t.maxPos < IN_META.dias ? 'r' : (t.dProj >= IN_META.dias - 0.5 && t.prodT >= IN_META.prod ? 'g' : 'a');
    t.faltaFolSem = Math.max(0, Math.ceil((IN_META.prod * IN_META.diasMes - t.folProj) / Math.max(1, restH / 6)));
    var g = D[x.dist] || (D[x.dist] = { dist: x.dist, nombre: x.dn, tecs: [] });
    g.tecs.push(t);
  });
  var out = Object.keys(D).map(function (k) {
    var g = D[k], n = g.tecs.length, s = { d: 0, dProj: 0, fol: 0, folProj: 0, sop: 0, reco: 0, fest: 0 }, G = { r: 0, a: 0, g: 0 };
    g.tecs.forEach(function (t) { Object.keys(s).forEach(function (f) { s[f] += t[f]; }); G[t.grupo]++; });
    return { dist: g.dist, nombre: g.nombre, tecs: g.tecs, activos: n, s: s, G: G, corte: corte, totH: totH, pasH: pasH, restH: restH, cerrado: restH === 0,
      asist: Math.floor(s.dProj / n), prod: Math.floor(s.folProj / n / IN_META.diasMes * 10) / 10 };
  });
  out.sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
  return { monthKey: mk, corte: corte, distritos: out };
}

function inMesTxt() { var k = IN.monthKey; return MESES[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4); }
function inCur() { return IN.distritos[INI]; }

function inResumen() {
  var L = IN.distritos, mk = IN.monthKey, mesN = MESES[+mk.slice(5, 7) - 1], c0 = L[0] || {}, T = { n: 0, d: 0, dP: 0, f: 0, fP: 0, g: 0, a: 0, r: 0 };
  L.forEach(function (c) { T.n += c.activos; T.d += c.s.d; T.dP += c.s.dProj; T.f += c.s.fol; T.fP += c.s.folProj; T.g += c.G.g; T.a += c.G.a; T.r += c.G.r; });
  var fin = c0.cerrado, h = '<div class="pg wide"><div class="pg-h"><div class="ey">Cuadrillas internas · ' + mesN + ' ' + mk.slice(0, 4) + (L.length ? ' · datos al ' + (+c0.corte.slice(8, 10)) + ' de ' + mesN : '') + '</div><h1>Resumen por distrito</h1>';
  if (!L.length) return h + '</div><div class="err">El archivo no trae folios de cuadrillas internas en este mes.</div></div>';
  h += '<div class="meta"><span><b>' + L.length + '</b> distritos</span><span>Técnicos trabajando: <b>' + T.n + '</b></span><span>Folios realizados: <b>' + inN(T.f) + '</b>' + (fin ? '' : ' · estimado al cierre <b>' + inN(T.fP) + '</b>') + '</span><span>Día hábil <b>' + c0.pasH + ' de ' + c0.totH + '</b></span></div></div>';
  h += '<div class="blk"><div class="tw2"><table class="rs"><thead><tr><th>Distrito</th><th class="r">Técnicos</th><th class="r">Días trabajados</th><th class="r">Días / técnico' + (fin ? '' : ' (est.)') + '</th><th class="r">Folios realizados</th>' + (fin ? '' : '<th class="r">Estimado al cierre</th>') + '<th class="r">Folios al día' + (fin ? '' : ' (est.)') + '</th><th class="r">Soporte</th><th class="r">Recolección</th><th class="r">En meta</th></tr></thead><tbody>';
  L.forEach(function (c, i) {
    h += '<tr class="st" onclick="inPick(' + i + ')"><td class="nm">' + esc(c.nombre) + ' <span style="color:var(--g4);font-weight:500">· ' + c.dist + '</span></td><td class="r">' + c.activos + '</td><td class="r">' + inN(c.s.d) + '</td>' +
      '<td class="r ' + (c.asist < IN_META.dias ? 'bad' : '') + '">' + c.asist + '</td><td class="r">' + inN(c.s.fol) + '</td>' + (fin ? '' : '<td class="r">' + inN(c.s.folProj) + '</td>') +
      '<td class="r ' + (c.prod < IN_META.prod ? 'bad' : '') + '">' + c.prod.toFixed(1) + '</td><td class="r">' + inN(c.s.sop) + '</td><td class="r">' + inN(c.s.reco) + '</td><td class="r">' + c.G.g + ' de ' + c.activos + '</td></tr>';
  });
  var aT = Math.floor(T.dP / T.n), pT = Math.floor(T.fP / T.n / IN_META.diasMes * 10) / 10;
  h += '</tbody><tfoot><tr><td>Total</td><td class="r">' + T.n + '</td><td class="r">' + inN(T.d) + '</td><td class="r">' + aT + '</td><td class="r">' + inN(T.f) + '</td>' + (fin ? '' : '<td class="r">' + inN(T.fP) + '</td>') + '<td class="r">' + pT.toFixed(1) + '</td><td></td><td></td><td class="r">' + T.g + ' de ' + T.n + '</td></tr></tfoot></table></div></div>';
  h += '<div class="foot">Metas: 25 días por técnico y 3.5 folios al día (folios sin día festivo ÷ técnicos ÷ 26). Se mide sobre los técnicos que trabajaron en el mes; un técnico con dos usuarios FFM cuenta una vez.</div></div>';
  return h;
}

function inRender(c) {
  var mk = IN.monthKey, mesN = MESES[+mk.slice(5, 7) - 1], cd = +c.corte.slice(8, 10), s = c.s;
  var h = '<div class="pg"><div class="pg-h"><div class="ey">Cuadrillas internas · avance de ' + mesN + ' ' + mk.slice(0, 4) + ' · datos al ' + cd + ' de ' + mesN + '</div><h1>' + esc(c.nombre) + '</h1>';
  h += '<div class="meta"><span>Distrito <b>' + c.dist + '</b></span><span>Técnicos trabajando: <b>' + c.activos + '</b></span><span>Folios realizados: <b>' + inN(s.fol) + '</b>' + (c.cerrado ? '' : ' · estimado al cierre <b>' + inN(s.folProj) + '</b>') + '</span><span>' + (c.cerrado ? '<b>Mes cerrado</b>' : 'Faltan <b>' + c.restH + ' días</b> hábiles') + '</span></div></div>';
  var st = [
    { ok: c.asist >= IN_META.dias, v: c.asist + ' días', t: 'Días por técnico', s: 'Meta: 25 días por técnico.' },
    { ok: c.prod >= IN_META.prod, v: c.prod.toFixed(1) + ' folios', t: 'Folios al día', s: 'Meta: 3.5 folios al día por técnico.' },
    { ok: c.G.g === c.activos, v: c.G.g + ' de ' + c.activos, t: 'Técnicos en meta', s: c.G.r ? c.G.r + ' no llega' + (c.G.r > 1 ? 'n' : '') + ' a 25 días este mes.' : 'Nadie se queda abajo de 25 días.' }];
  h += '<div class="blk"><div class="blk-h"><span class="t">Cómo van contra la meta</span><span class="s">' + (c.cerrado ? 'mes completo' : 'estimado al cierre del mes') + '</span></div><div class="acts3">';
  st.forEach(function (a) { h += '<div class="ac' + (a.ok ? ' ok' : ' warn') + '"><div class="g">' + (a.ok ? '✓ ' : '') + a.v + '</div><b>' + a.t + '</b><span>' + a.s + '</span></div>'; });
  h += '</div></div>';
  // tabla por técnico
  var T = c.tecs.map(function (t, i) { t._i = i; return t; }).slice().sort(function (a, b) { return b.folProj - a.folProj; });
  h += '<div class="blk"><div class="blk-h"><span class="t">Por técnico</span><span class="s">Clic en un técnico para ver su calendario</span></div><div class="tw2"><table class="rs"><thead><tr><th>Técnico</th><th class="r">Días trabajados</th>' + (c.cerrado ? '' : '<th class="r">Días (est.)</th>') + '<th class="r">Folios</th><th class="r">Folios al día' + (c.cerrado ? '' : ' (est.)') + '</th><th class="r">Soporte</th><th class="r">Recolección</th><th class="r">Día festivo</th></tr></thead><tbody>';
  T.forEach(function (t) {
    h += '<tr class="st" onclick="inTec(' + t._i + ')"><td class="nm"><span class="idot ' + t.grupo + '"></span>' + esc(titleName(t.nombre)) + '</td><td class="r">' + t.d + '</td>' + (c.cerrado ? '' : '<td class="r ' + (t.dProj < IN_META.dias - 0.5 ? 'bad' : '') + '">' + Math.round(t.dProj) + '</td>') +
      '<td class="r">' + inN(t.fol) + '</td><td class="r ' + (t.prodT < IN_META.prod ? 'bad' : '') + '">' + t.prodT.toFixed(1) + '</td><td class="r">' + t.sop + '</td><td class="r">' + t.reco + '</td><td class="r">' + (t.fest || '—') + '</td></tr>';
  });
  h += '</tbody><tfoot><tr><td>Total</td><td class="r">' + inN(s.d) + '</td>' + (c.cerrado ? '' : '<td class="r">' + c.asist + ' prom.</td>') + '<td class="r">' + inN(s.fol) + '</td><td class="r">' + c.prod.toFixed(1) + '</td><td class="r">' + inN(s.sop) + '</td><td class="r">' + inN(s.reco) + '</td><td class="r">' + (s.fest || '—') + '</td></tr></tfoot></table></div>' +
    '<div class="how">Folios al día = folios sin día festivo ÷ 26' + (c.cerrado ? '' : ', al ritmo actual hasta el cierre') + '. Punto rojo: no llega a 25 días · ámbar: puede llegar · verde: en meta.</div></div>';
  // equipo en semáforo
  var G = { r: [], a: [], g: [] }; c.tecs.forEach(function (t) { G[t.grupo].push(t); });
  G.r.sort(function (a, b) { return a.d - b.d; }); G.a.sort(function (a, b) { return a.dProj - b.dProj; }); G.g.sort(function (a, b) { return b.prodT - a.prodT; });
  function row(t, msg) { return '<button class="pr" onclick="inTec(' + t._i + ')"><div><div class="nm">' + esc(titleName(t.nombre)) + '</div><div class="ms">' + msg + '</div></div><div class="dd">' + t.d + '<small>días</small></div></button>'; }
  function col(k, tt, sub, L, f, emp) { return '<div class="col ' + k + '"><div class="col-h"><span class="d"></span><span class="t">' + tt + '</span><span class="n">' + L.length + '</span></div><div class="col-s">' + sub + '</div>' + (L.length ? L.map(f).join('') : '<div class="emp">' + emp + '</div>') + '</div>'; }
  h += '<div class="blk"><div class="blk-h"><span class="t">El equipo</span><span class="s">Clic en un técnico para ver su detalle</span></div><div class="cols">' +
    col('r', 'Debajo de la meta', 'No alcanzan 25 días este mes.', G.r, function (t) { return row(t, 'Máximo llega a ' + Math.round(t.maxPos) + ' días'); }, 'Nadie 👏') +
    col('a', 'Cerca de la meta', 'Pueden llegar si mantienen el ritmo.', G.a, function (t) { return row(t, t.dProj < IN_META.dias - 0.5 ? 'Necesita trabajar todos los días que quedan' : 'Le faltan ' + t.faltaFolSem + ' folios por semana para 3.5 al día'); }, 'Nadie') +
    col('g', 'En meta', 'En meta de días y folios.', G.g, function (t) { return row(t, t.prodT.toFixed(1) + ' folios al día'); }, 'Nadie todavía') + '</div></div>';
  h += '<div class="foot">QiORA Conecta · Cuadrillas internas · Documento informativo de productividad. Días y folios estimados al cierre al ritmo actual.</div></div>';
  return h;
}

function inTec(i) {
  var c = inCur(), t = c.tecs[i], mk = IN.monthKey, y = +mk.slice(0, 4), m = +mk.slice(5, 7) - 1;
  var fest = IN_FEST.filter(function (f) { return f.slice(0, 7) === mk; }), cls = t.grupo === 'g' ? 'good' : t.grupo === 'a' ? 'mid' : 'bad';
  var h = '<div class="mh"><div><div class="t">' + esc(titleName(t.nombre)) + '</div><div class="st">' + esc(t.u.join(' · ')) + ' · ' + esc(c.nombre) + '</div></div><button class="x" onclick="closeMo()">✕</button></div><div class="mb">';
  h += '<div class="kp"><div class="k ' + cls + '"><div class="l">Días trabajados</div><div class="v">' + t.d + '</div><div class="s">' + (c.cerrado ? 'mes completo' : 'va a llegar a ' + Math.round(t.dProj)) + ' · meta 25</div></div>' +
    '<div class="k ' + (t.prodT >= IN_META.prod ? 'good' : 'bad') + '"><div class="l">Folios al día</div><div class="v">' + t.prodT.toFixed(1) + '</div><div class="s">' + (c.cerrado ? '' : 'proyectado · ') + 'meta 3.5</div></div>' +
    '<div class="k"><div class="l">Folios</div><div class="v">' + (t.fol + t.fest) + '</div><div class="s">' + t.fpd.toFixed(1) + ' por día que trabajó</div></div>' +
    '<div class="k"><div class="l">Soporte · Recolección</div><div class="v">' + t.sop + ' · ' + t.reco + '</div><div class="s">' + (t.fest ? t.fest + ' en día festivo' : 'sin día festivo') + '</div></div></div>';
  var tipos = Object.keys(t.porTipo).sort(function (a, b) { return t.porTipo[b] - t.porTipo[a]; }), tot = 0; tipos.forEach(function (k) { tot += t.porTipo[k]; });
  h += '<div class="two"><div><div class="h4">Folios por tipo</div><table class="tt">';
  tipos.forEach(function (k) { var n = t.porTipo[k]; h += '<tr><td>' + esc(k) + '<div class="bar"><i style="width:' + Math.round(n / tot * 100) + '%"></i></div></td><td class="r">' + n + '</td></tr>'; });
  h += '<tr class="tot"><td>Total</td><td class="r">' + tot + '</td></tr></table></div>';
  var last = new Date(y, m + 1, 0).getDate(), first = (new Date(y, m, 1).getDay() + 6) % 7, corte = c.corte;
  h += '<div><div class="h4">Folios por día</div><div class="cal">';
  ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach(function (d) { h += '<div class="wd">' + d + '</div>'; });
  for (var e = 0; e < first; e++) h += '<div class="c empty"></div>';
  for (var d = 1; d <= last; d++) {
    var key = mk + '-' + String(d).padStart(2, '0'), dow = new Date(y, m, d).getDay(), n = t.porDia[key] || 0, k = 'c';
    if (key > corte) k += ' fut'; else if (dow === 0 && !n) k += ' sun'; else k += n === 0 ? ' f0' : n < 3 ? ' f1' : n < 4 ? ' f2' : ' f3';
    if (fest.indexOf(key) >= 0) k += ' fest';
    h += '<div class="' + k + '"><b>' + (key > corte ? '' : (dow === 0 && !n ? '' : n)) + '</b>' + d + '</div>';
  }
  h += '</div><div class="leg"><span><i style="background:var(--red-lt)"></i>no trabajó</span><span><i style="background:#fbeccf"></i>1–2</span><span><i style="background:var(--qg-md)"></i>3</span><span><i style="background:var(--qg)"></i>4 o más</span>' + (fest.length ? '<span><i style="outline:2px solid var(--amb)"></i>día festivo</span>' : '') + '</div></div></div>';
  var note = t.grupo === 'r' ? ['r', '<b>No va a llegar a 25 días.</b> Lleva ' + t.d + ' días y aunque trabaje los ' + c.restH + ' que quedan llega a ' + Math.round(t.maxPos) + '.']
    : t.grupo === 'a' ? ['a', t.dProj < IN_META.dias - 0.5 ? '<b>Puede llegar.</b> Si no falta ningún día más llega a ' + Math.round(t.maxPos) + ' días.' : '<b>Puede llegar.</b> Viene diario; le faltan unos ' + t.faltaFolSem + ' folios más por semana para llegar a 3.5 al día.']
    : ['g', '<b>Va muy bien.</b> Está en la meta de días y de folios.'];
  h += '<div class="note ' + note[0] + '">' + note[1] + '</div></div>';
  openMo(h);
}
var IN_FEST = Calc.FESTIVOS;

// ----- app -----
function inSide() {
  var pago = INM === 'pago';
  var h = '<div class="pgseg"><button class="' + (pago ? '' : 'on') + '" onclick="inMode(\'prod\')">Productividad</button><button class="' + (pago ? 'on' : '') + '" onclick="inMode(\'pago\')">Preview de pago</button></div>' +
    '<button class="nv' + (INI === -1 ? ' on' : '') + '" onclick="inPick(-1)">▦ ' + (pago ? 'Pago por distrito' : 'Resumen por distrito') + '</button>' +
    (pago && !PG.error && PG.motosL && PG.motosL.length ? '<button class="nv' + (INI === -2 ? ' on' : '') + '" onclick="inPick(-2)">Motos · destajo</button>' : '');
  document.getElementById('innv').innerHTML = h;
  document.getElementById('inmesbox').style.display = pago ? 'none' : '';
  document.getElementById('pgsembox').style.display = pago && !PG.error ? '' : 'none';
  if (pago && !PG.error) { var op = PG.avail.map(function (w, i) { return '<option value="' + i + '">Sem ' + w.n + ' · ' + pgFecha(w.ini) + ' – ' + pgFecha(w.fin) + (w.abierta ? ' (en curso)' : '') + '</option>'; }).join('');
    var sa = document.getElementById('pgA'), sb = document.getElementById('pgB'); sa.innerHTML = op; sb.innerHTML = op; sa.value = PGR.a; sb.value = PGR.b; }
  var L = pago ? (PG.distritos || []) : IN.distritos;
  document.getElementById('inlist').innerHTML = L.map(function (c, i) {
    var sub = pago ? '<span>' + c.conBono + ' de ' + c.tecs.length + ' con bono</span><span class="sem"><b>' + pgMoney(c.total) + '</b></span>' :
      '<span>' + c.activos + ' técnicos · ' + c.prod.toFixed(1) + ' folios/día</span><span class="sem">' +
      '<i style="background:var(--red)"></i>' + c.G.r + ' <i style="background:var(--amb);margin-left:4px"></i>' + c.G.a + ' <i style="background:var(--qg);margin-left:4px"></i>' + c.G.g + '</span>';
    return '<button class="ci' + (i === INI ? ' on' : '') + '" onclick="inPick(' + i + ')"><div class="cn">' + esc(c.nombre) + '</div><div class="cm">' + sub + '</div></button>';
  }).join('');
  var d1 = document.getElementById('inDl1'), dA = document.getElementById('inDlAll');
  d1.style.display = INI < 0 || (pago && PG.error) ? 'none' : '';
  d1.textContent = pago ? '⬇ Folios de este distrito (gerente)' : '⬇ Descargar este distrito';
  dA.textContent = pago ? '⬇ Folios de todos los distritos (.zip)' : '⬇ Descargar todos (.zip)';
  dA.style.display = pago && PG.error ? 'none' : '';
  document.getElementById('inDlCFO').style.display = pago && !PG.error ? '' : 'none';
}
function inDraw() {
  inSide();
  var v = document.getElementById('inview');
  if (INM === 'pago') v.innerHTML = PG.error ? '<div class="pg"><div class="err">' + esc(PG.error) + '</div></div>' : INI === -2 ? pgMotos() : INI < 0 ? pgResumen() : pgRender(pgCur());
  else { if (INI < -1) INI = -1; v.innerHTML = INI < 0 ? inResumen() : inRender(inCur()); }
}
function inPick(i) { INI = i; inDraw(); window.scrollTo(0, 0); }
function inRun() {
  var s = document.getElementById('inmes');
  IN = inCompute(s.value); if (INM === 'prod' && INI >= IN.distritos.length) INI = -1; inDraw();
}
function inStart() {
  var s = document.getElementById('inmes'), cur = s.value;
  s.innerHTML = DATA.months.map(function (k) { return '<option value="' + k + '">' + cap(MESES[+k.slice(5, 7) - 1]) + ' ' + k.slice(0, 4) + '</option>'; }).join('');
  s.value = cur && DATA.months.indexOf(cur) >= 0 ? cur : (typeof RES !== 'undefined' && RES ? RES.monthKey : DATA.months[DATA.months.length - 1]);
  if (!PG || PG._d !== DATA) { PG = pgCompute(); PG._d = DATA; }
  inRun();
}

// ----- descarga -----
function inFile(c) { return 'Internas_' + slug(c.nombre) + '_' + IN.monthKey + '_al' + c.corte.slice(8, 10) + '.html'; }
function inExport(c) {
  var css = document.querySelector('style').textContent;
  var fns = [esc, titleName, inN, inMesTxt, inCur, inRender, inTec, openMo, closeMo].map(function (f) { return f.toString(); }).join('\n');
  var data = 'var MESES=' + JSON.stringify(MESES) + ';var IN_META=' + JSON.stringify(IN_META) + ';var IN_FEST=' + JSON.stringify(IN_FEST) + ';var INI=0;var IN=' +
    JSON.stringify({ monthKey: IN.monthKey, corte: IN.corte, distritos: [c] }).replace(/</g, '\\u003c') + ';';
  var js = data + '\n' + fns + '\nfunction $(id){return document.getElementById(id)}\n' +
    'document.getElementById("mo").onclick=function(e){if(e.target.id==="mo")closeMo()};document.addEventListener("keydown",function(e){if(e.key==="Escape")closeMo()});document.getElementById("inview").innerHTML=inRender(inCur());';
  return '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Cuadrillas internas ' + esc(c.nombre) + ' ' + inMesTxt() + '</title><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">' +
    '<style>' + css + '.xbar{background:#fff;border-bottom:1px solid var(--g2)}.xbar div{max-width:1120px;margin:0 auto;padding:16px 48px;display:flex;justify-content:space-between;align-items:center}.xbar img{height:30px}.xbar button{border:none;background:var(--ink);color:#fff;border-radius:10px;padding:9px 14px;font-weight:700}@media print{.xbar button{display:none}}</style></head><body>' +
    '<div class="xbar"><div><img src="' + LOGO + '" alt="QiORA Conecta"><button onclick="window.print()">Imprimir / PDF</button></div></div>' +
    '<div id="inview"></div><div class="mo" id="mo"><div class="mc" id="mc"></div></div><script>' + js + '<\/script></body></' + 'html>';
}
function inDownloadOne() {
  if (INM === 'pago') { var p = pgCur(); if (p) saveBlob(new Blob([pgExport(p)], { type: 'text/html' }), pgFile(p)); return; }
  var c = inCur(); if (c) saveBlob(new Blob([inExport(c)], { type: 'text/html' }), inFile(c)); }
function inDownloadAll() {
  if (INM === 'pago') { var z = new JSZip(); PG.distritos.forEach(function (c) { z.file(pgFile(c), pgExport(c)); });
    z.generateAsync({ type: 'blob' }).then(function (b) { saveBlob(b, 'Folios_cuadrillas_internas_' + pgTag() + '.zip'); }); return; }
  var zip = new JSZip(); IN.distritos.forEach(function (c) { zip.file(inFile(c), inExport(c)); });
  zip.generateAsync({ type: 'blob' }).then(function (b) { saveBlob(b, 'Cuadrillas_internas_' + IN.monthKey + '.zip'); });
}
document.getElementById('inmes').onchange = inRun;
document.getElementById('inDl1').onclick = inDownloadOne;
document.getElementById('inDlAll').onclick = inDownloadAll;
document.getElementById('inChg').onclick = function () { location.reload(); };

// ===== Preview de pago (pestaña 3, modo "Preview de pago") =====
// Bono semanal de internas tal cual lo calcula el archivo de bonos (hojas Detalle de servicios, Motos y Auxiliares).
// No se recalcula: es para que cada distrital coteje y dé visto bueno al pago de sus cuadrillas.
var INM = 'prod', PG = null, PGR = null;
function pgMoney(n) { n = Math.round(n || 0); return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US'); }
function pgFecha(k) { return (+k.slice(8, 10)) + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][+k.slice(5, 7) - 1]; }
// En crecimiento: antigüedad en semanas = días entre el inicio de la semana y la activación ÷ 7 (igual que la hoja Resultados General)
function pgCrTag(t) { return t.cr ? ' <span class="pgcr" title="Meta base ajustada por antigüedad">En crecimiento</span>' : ''; }
function pgCrTxt(t) {
  if (!t.cr) return '';
  var f = function (k) { return (+k.slice(8, 10)) + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][+k.slice(5, 7) - 1]; };
  return '<div class="pgcrb"><b>En crecimiento</b> · lleva ' + t.cr.antig + ' semana' + (t.cr.antig === 1 ? '' : 's') + ' trabajando. Su meta base es <b>' + t.cr.mb + ' folios</b> (en lugar de ' + t.cr.mbN + '); la media y la alta no cambian. Desde la semana del ' + f(t.cr.sale) + ' tiene la meta base normal.</div>';
}
function pgCrec(u, ini, mb0, N) {
  var t = DATA.tec[u]; if (!N || !t || !t.activ || !ini) return null;
  var d = Math.round((Date.parse(ini + 'T12:00:00Z') - Date.parse(t.activ + 'T12:00:00Z')) / 864e5), ant = Math.floor(d / 7);
  if (ant >= N.sem) return null;
  var e = new Date(Date.parse(t.activ + 'T12:00:00Z') + N.sem * 7 * 864e5), dw = (e.getUTCDay() + 6) % 7;
  if (dw) e = new Date(e.getTime() + (7 - dw) * 864e5); // primer lunes con las semanas cumplidas
  return { mb: Math.max(mb0 - N.menos, N.min), antig: Math.max(ant, 0), sale: e.toISOString().slice(0, 10) };
}
var PGCI = -1, PGW = -1, PG_MANT_ALTA = 24;
function pgCur() { return PG.distritos[INI >= 0 ? INI : PGCI]; }
function pgCompute() {
  var P = DATA.pago;
  if (!P || P.error || !P.det) return { error: P && P.error ? P.error : 'El archivo no trae la hoja "Detalle de servicios" con el bono de internas.' };
  var corte = ''; DATA.rows.forEach(function (r) { if (r[1] > corte) corte = r[1]; });
  var avail = [];
  P.semanas.forEach(function (s, i) { if (s.ini && s.ini <= corte) avail.push({ i: i, n: s.n, ini: s.ini, fin: s.fin, abierta: s.fin > corte }); });
  if (!avail.length) return { error: 'El archivo no trae semanas de bono con datos.' };
  var cerr = avail.filter(function (s) { return !s.abierta; }).length;
  if (!PGR || PGR.b >= avail.length || PGR.a > PGR.b) PGR = { a: 0, b: Math.max(0, (cerr || avail.length) - 1) };
  var pick = avail.slice(PGR.a, PGR.b + 1), idx = pick.map(function (s) { return s.i; }), sem = pick.map(function (s) { return { n: s.n, ini: s.ini, fin: s.fin, abierta: s.abierta }; });
  var RG = P.reglas || { suc: {} };
  function isInt(u, ctr) { var t = DATA.tec[u], c = t ? t.contratista : ctr; return String(c || '').trim().toUpperCase() === 'INTERNO'; }
  var D = {};
  function get(u, suc, nom, tipo) {
    var dd = inDist(suc), k = inNorm(nom || u), g = D[dd.k] || (D[dd.k] = { dist: dd.k, nombre: dd.n, map: {}, tecs: [], auxM: {}, regla: RG.suc[String(suc || '').trim()] || null }), t = g.map[k];
    if (!g.regla && RG.suc[String(suc || '').trim()]) g.regla = RG.suc[String(suc || '').trim()];
    if (!t) { t = g.map[k] = { nombre: String(nom || u).replace(/\s+/g, ' ').trim(), u: [], tipo: tipo || '', metas: null, w: sem.map(function () { return { dias: 0, ord: 0, ordM: 0, extra: 0, base: 0, adic: 0, desc: 0, motoFol: 0, moto: 0, tot: 0, osOrd: 0, osTot: 0, res: 0, man: 0, empF: 0 }; }) }; g.tecs.push(t); }
    if (t.u.indexOf(u) < 0) t.u.push(u);
    return t;
  }
  P.det.forEach(function (x) {
    if (!isInt(x.u, x.ctr)) return;
    var t = get(x.u, x.suc, x.nom, x.tipo); if (x.metas && x.metas[0]) t.metas = x.metas; if (x.coord && !t.coord) t.coord = String(x.coord).replace(/\s+/g, ' ').trim();
    // Motos y Moto Reco se pagan a destajo (hoja Motos): su bono por OS de Detalle no se paga (igual que Resultados).
    var esMoto = /moto/i.test(x.tipo) && !!(P.motos && P.motos[String(x.u).trim()]), rg = RG.suc[String(x.suc || '').trim()];
    idx.forEach(function (i, j) {
      var a = x.w[i], o = t.w[j]; o.dias += a[0]; o.ord += a[1]; o.ordM += a[7] || 0; o.res += a[9] || 0; o.man += a[8] || 0; o.empF += a[10] || 0;
      if (esMoto) { o.esMoto = true; return; }
      // Descuento por inasistencia siempre por regla (Supuestos), aunque en el Excel se haya capturado a mano
      // Bono base como la hoja Resultados: con Min. mantenimiento (Supuestos) o más, la meta alta baja a 24
      var base = a[3];
      if (rg && rg.metas && rg.bonos && rg.metas[0]) {
        // Técnico nuevo (menos de N semanas, hoja Supuestos): meta base menor, con mínimo; media y alta no cambian
        var mB = rg.metas[0], cr = pgCrec(x.u, sem[j].ini, rg.metas[0], RG.nuevo);
        if (cr) { mB = cr.mb; o.cr = cr; if (!t.cr || sem[j].n >= t.cr.sem) t.cr = { mb: cr.mb, mbN: rg.metas[0], antig: cr.antig, sale: cr.sale, sem: sem[j].n }; }
        var R = Math.floor(a[7] + 1e-9), mA = rg.minMan != null && a[8] >= rg.minMan ? PG_MANT_ALTA : rg.metas[2];
        base = R < mB ? 0 : R >= mA ? rg.bonos[2] : R >= rg.metas[1] ? rg.bonos[1] : rg.bonos[0];
        if (mA !== rg.metas[2]) o.mant = true;
        var nv = R < mB ? 0 : R >= mA ? 3 : R >= rg.metas[1] ? 2 : 1; o.niv = Math.max(o.niv == null ? -1 : o.niv, nv);
      }
      var sub = base + a[4], f = pgFactor(a[0], rg), d = -Math.round(sub * f);
      if (Math.abs((sub + d) - a[6]) > 0.5) { o.ajExcel = (o.ajExcel || 0) + a[6]; o.aj = true; }
      o.extra += a[2]; o.base += base; o.adic += a[4]; o.desc += d; o.tot += sub + d; o.osOrd += a[1]; o.osTot += sub + d;
    });
  });
  // Motos: todas las filas de la hoja Motos (para auditar tal cual el Excel); las internas además entran al pago de su distrito
  var motosL = [];
  Object.keys(P.motos || {}).forEach(function (u) {
    var tt = DATA.tec[u] || {}, m = P.motos[u], rg = RG.suc[String(tt.sucursal || '').trim()], F = (DATA.fol || {})[u] || [];
    var sc = m._d || tt.sucursal || '', row = { u: u, nombre: String(m._n || tt.nombre || u).replace(/\s+/g, ' ').trim(), suc: sc, dist: sc ? inDist(sc).n : '—', tipo: m._t || '', int: isInt(u), w: [] };
    sem.forEach(function (s, j) {
      var v = m[s.n] || [0, 0], dd = {}; F.forEach(function (f) { if (f[0] >= s.ini && f[0] <= s.fin) dd[f[0]] = 1; });
      // Hoja Motos con columna Descuentos (desde 29-nov): asistencias y descuento tal cual el Excel (ya aplica la regla); antes, por regla con días con folios
      var dias = v[2] != null ? v[2] : Object.keys(dd).length, d = v[3] != null ? v[3] : v[1] ? -Math.round(v[1] * pgFactor(dias, rg)) : 0;
      row.w.push({ fol: v[0], monto: v[1], dias: dias, desc: d });
    });
    if (row.w.some(function (x) { return x.fol || x.monto; })) motosL.push(row);
    if (!row.int || !DATA.tec[u]) return;
    var t = get(u, tt.sucursal, tt.nombre, 'Moto'); row.t = t;
    row.w.forEach(function (x, j) {
      if (!x.monto) return;
      // Destajo de motos con el mismo descuento por inasistencia (días con folios en la semana)
      var o = t.w[j]; if (!o.dias) o.dias = x.dias;
      o.motoFol += x.fol; o.moto += x.monto; o.desc += x.desc; o.tot += x.monto + x.desc;
    });
  });
  (P.aux || []).forEach(function (a) {
    var tt = DATA.tec[a.u]; if (!tt || !isInt(a.u)) return;
    var g = D[inDist(tt.sucursal).k]; if (!g) return;
    var x = g.auxM[a.aux] || (g.auxM[a.aux] = { nombre: a.aux, tecs: [], m: sem.map(function () { return 0; }) });
    var tn = String(a.tec || a.u).replace(/\s+/g, ' ').trim(); if (x.tecs.indexOf(tn) < 0) x.tecs.push(tn);
    sem.forEach(function (s, j) { x.m[j] += a.m[s.n] || 0; });
  });
  var FO = DATA.fol || {};
  Object.keys(D).forEach(function (k) { D[k].tecs.forEach(function (t) {
    t.f = sem.map(function () { return []; });
    t.u.forEach(function (u) { (FO[u] || []).forEach(function (f) { for (var j = 0; j < sem.length; j++) if (f[0] >= sem[j].ini && f[0] <= sem[j].fin) { t.f[j].push(f); break; } }); });
    t.f.forEach(function (L) { L.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; }); });
  }); });
  var out = Object.keys(D).map(function (k) {
    var g = D[k];
    g.tecs = g.tecs.filter(function (t) { return t.w.some(function (o) { return o.dias || o.tot || o.motoFol; }); });
    g.aux = Object.keys(g.auxM).map(function (n) { var a = g.auxM[n]; a.total = 0; a.m.forEach(function (v, j) { if (!sem[j].abierta) a.total += v; }); return a; }).filter(function (a) { return a.m.some(Boolean); });
    delete g.auxM; delete g.map;
    g.tecs.forEach(function (t) { t.total = 0; t.w.forEach(function (o, j) { if (!sem[j].abierta) t.total += o.tot; }); });
    g.tecs.sort(function (a, b) { return a.total - b.total || titleName(a.nombre).localeCompare(titleName(b.nombre)); });
    g.semTot = sem.map(function (s, j) { var v = 0; g.tecs.forEach(function (t) { v += t.w[j].tot; }); g.aux.forEach(function (a) { v += a.m[j]; }); return v; });
    g.total = 0; g.semTot.forEach(function (v, j) { if (!sem[j].abierta) g.total += v; });
    g.conBono = g.tecs.filter(function (t) { return t.total > 0; }).length;
    return g;
  }).filter(function (g) { return g.tecs.length; });
  out.sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
  // Resultados General (igual que la hoja del Excel): sin contratistas y sin motos
  out.forEach(function (g, ci) {
    g.gen = sem.map(function (s, j) { var r = { act: 0, cob: 0, pag: 0, fol: 0 };
      g.tecs.forEach(function (t) { var o = t.w[j]; if (o.osOrd > 0) { r.act++; r.fol += o.osOrd; } if (o.osTot > 0) { r.cob++; r.pag += o.osTot; } }); return r; });
    g.tecs.forEach(function (t, ti) { t._ci = ci; t._ti = ti; });
  });
  motosL.forEach(function (r) { r.ci = r.t ? r.t._ci : -1; r.ti = r.t ? r.t._ti : -1; delete r.t; r.total = 0; r.fol = 0; r.desc = 0; r.w.forEach(function (x, j) { if (!sem[j].abierta) { r.total += x.monto; r.fol += x.fol; r.desc += x.desc; } }); });
  motosL.sort(function (a, b) { return a.dist.localeCompare(b.dist) || a.nombre.localeCompare(b.nombre); });
  return { corte: corte, avail: avail, semanas: sem, motosL: motosL, distritos: out, vig: RG.vig || null, motos: RG.motos || null, auxR: RG.aux || null };
}
function pgSemTxt() {
  var S = PG.semanas.filter(function (s) { return !s.abierta; });
  if (!S.length) return 'sin semanas completas';
  return (S.length > 1 ? 'Semanas ' + S[0].n + ' a ' + S[S.length - 1].n : 'Semana ' + S[0].n) + ' · del ' + pgFecha(S[0].ini) + ' al ' + pgFecha(S[S.length - 1].fin);
}
function pgTh() {
  return PG.semanas.map(function (s) { return '<th class="r' + (s.abierta ? ' pgop' : '') + '">Sem ' + s.n + '<div class="pgsd">' + pgFecha(s.ini) + ' – ' + pgFecha(s.fin) + (s.abierta ? '<br>en curso' : '') + '</div></th>'; }).join('');
}
function pgResumen() {
  var S = PG.semanas, L = PG.distritos, T = { n: 0, b: 0, t: 0, s: S.map(function () { return 0; }) };
  L.forEach(function (c) { T.n += c.tecs.length; T.b += c.conBono; T.t += c.total; c.semTot.forEach(function (v, j) { T.s[j] += v; }); });
  var h = '<div class="pg wide"><div class="pg-h"><div class="ey">Cuadrillas internas · Preview de pago · ' + pgSemTxt() + '</div><h1>Pago por distrito</h1>';
  h += '<div class="meta"><span><b>' + L.length + '</b> distritos</span><span>Cuadrillas con bono: <b>' + T.b + ' de ' + T.n + '</b></span><span>Total a pagar: <b>' + pgMoney(T.t) + '</b></span><span>Datos al <b>' + pgFecha(PG.corte) + '</b></span></div></div>';
  h += pgGeneral();
  h += '<div class="blk"><div class="blk-h"><span class="t">Total a pagar por semana</span><span class="s">incluye motos y auxiliares</span></div><div class="tw2"><table class="rs"><thead><tr><th>Distrito</th><th class="r">Cuadrillas con bono</th>' + pgTh() + '<th class="r">Total a pagar</th></tr></thead><tbody>';
  L.forEach(function (c, i) {
    h += '<tr class="st" onclick="inPick(' + i + ')"><td class="nm">' + esc(c.nombre) + ' <span style="color:var(--g4);font-weight:500">· ' + c.dist + '</span></td><td class="r">' + c.conBono + ' de ' + c.tecs.length + '</td>' +
      c.semTot.map(function (v, j) { return '<td class="r' + (S[j].abierta ? ' pgop' : '') + '">' + (v ? pgMoney(v) : '—') + '</td>'; }).join('') + '<td class="r"><b>' + pgMoney(c.total) + '</b></td></tr>';
  });
  h += '</tbody><tfoot><tr><td>Total</td><td class="r">' + T.b + ' de ' + T.n + '</td>' + T.s.map(function (v, j) { return '<td class="r' + (S[j].abierta ? ' pgop' : '') + '">' + pgMoney(v) + '</td>'; }).join('') + '<td class="r">' + pgMoney(T.t) + '</td></tr></tfoot></table></div></div>';
  h += '<div class="foot">Montos tal cual los calcula el archivo de bonos (hojas Detalle de servicios, Motos y Auxiliares).' + (S.some(function (s) { return s.abierta; }) ? ' La semana en curso se muestra pero no entra al total.' : '') + '</div></div>';
  return h;
}
function pgRender(c) {
  var S = PG.semanas, open = S.some(function (s) { return s.abierta; }), hasM = c.tecs.some(function (t) { return t.w.some(function (o) { return o.motoFol; }); });
  var h = '<div class="pg wide"><div class="pg-h"><div class="ey">Cuadrillas internas · Preview de pago · ' + pgSemTxt() + '</div><h1>' + esc(c.nombre) + '</h1>';
  h += '<div class="meta"><span>Distrito <b>' + c.dist + '</b></span><span>Cuadrillas con bono: <b>' + c.conBono + ' de ' + c.tecs.length + '</b></span><span>Total a pagar: <b>' + pgMoney(c.total) + '</b></span><span>Datos al <b>' + pgFecha(PG.corte) + '</b></span></div></div>';
  h += '<div class="note a"><b>Preview para revisión, todavía no es el pago final.</b> Revisa que estén todas tus cuadrillas, sus días, sus órdenes y su bono de cada semana. Si algo no cuadra, avísanos con el nombre de la cuadrilla y la semana.</div>';
  h += '<div class="blk"><div class="blk-h"><span class="t">Total por semana</span><span class="s">' + c.tecs.length + ' cuadrillas' + (c.aux.length ? ' · ' + c.aux.length + ' auxiliares' : '') + '</span></div><div class="pgcards">';
  S.forEach(function (s, j) { h += '<div class="ac' + (s.abierta ? ' pgop' : '') + '"><div class="g">' + pgMoney(c.semTot[j]) + '</div><b>Semana ' + s.n + '</b><span>' + pgFecha(s.ini) + ' – ' + pgFecha(s.fin) + (s.abierta ? ' · en curso, no entra al total' : '') + '</span></div>'; });
  h += '<div class="ac ok"><div class="g">' + pgMoney(c.total) + '</div><b>Total a pagar</b><span>' + pgSemTxt().split(' · ')[0] + '</span></div></div></div>';
  h += pgReglas(c, hasM);
  h += '<div class="blk"><div class="blk-h"><span class="t">Bono por cuadrilla</span><span class="s">Clic en el nombre para ver su detalle · clic en una semana para ver sus folios</span></div><div class="tw2"><table class="rs pgt"><thead><tr><th>Cuadrilla</th><th>Skill</th><th>Coordinador</th>' + pgTh() + '<th class="r">Total</th></tr></thead><tbody>';
  c.tecs.forEach(function (t, i) {
    h += '<tr><td class="nm"><a href="javascript:void 0" onclick="pgTec(' + i + ')">' + esc(titleName(t.nombre)) + '</a>' + pgCrTag(t) + '<div class="pgsd">' + esc(t.u.join(' · ')) + '</div></td><td><span class="pgsk">' + esc(t.tipo || '—') + '</span></td><td class="pgco">' + (t.coord ? esc(titleName(t.coord)) : '—') + '</td>';
    t.w.forEach(function (o, j) {
      var sub = o.motoFol ? (o.dias ? o.dias + ' días · ' : '') + o.motoFol + ' folios' : o.dias ? o.dias + ' días · ' + pgOrd(o.ordM) + ' órd.' : 'no trabajó';
      var ck = t.f && t.f[j] && t.f[j].length;
      h += '<td class="r' + (S[j].abierta ? ' pgop' : '') + (!o.tot && o.dias ? ' pgz' : '') + (ck ? ' pgck" onclick="pgFol(' + i + ',' + j + ')" title="Ver folios de la semana' : '') + '">' + (o.tot ? pgMoney(o.tot) : '—') + '<div class="pgsd">' + sub + '</div></td>';
    });
    h += '<td class="r"><b>' + (t.total ? pgMoney(t.total) : '—') + '</b></td></tr>';
  });
  var tt = 0; c.tecs.forEach(function (t) { tt += t.total; });
  h += '</tbody><tfoot><tr><td colspan="3">Total cuadrillas</td>' + S.map(function (s, j) { var v = 0; c.tecs.forEach(function (t) { v += t.w[j].tot; }); return '<td class="r' + (s.abierta ? ' pgop' : '') + '">' + pgMoney(v) + '</td>'; }).join('') + '<td class="r">' + pgMoney(tt) + '</td></tr></tfoot></table></div></div>';
  if (c.aux.length) {
    h += '<div class="blk"><div class="blk-h"><span class="t">Auxiliares</span><span class="s">Bono del auxiliar por las semanas de sus técnicos</span></div><div class="tw2"><table class="rs"><thead><tr><th>Auxiliar</th>' + pgTh() + '<th class="r">Total</th></tr></thead><tbody>';
    c.aux.forEach(function (a) { h += '<tr><td class="nm">' + esc(titleName(a.nombre)) + '<div class="pgsd">con ' + esc(a.tecs.map(titleName).join(', ')) + '</div></td>' + a.m.map(function (v, j) { return '<td class="r' + (S[j].abierta ? ' pgop' : '') + '">' + (v ? pgMoney(v) : '—') + '</td>'; }).join('') + '<td class="r"><b>' + pgMoney(a.total) + '</b></td></tr>'; });
    h += '</tbody></table></div></div>';
  }
  h += '<div class="foot">QiORA Conecta · Cuadrillas internas · Preview de pago de bono para revisión del distrital. Montos tal cual los calcula el archivo de bonos con datos al ' + pgFecha(PG.corte) + '; pueden cambiar si se corrige algo en la revisión.' + (open ? ' La semana en curso no entra al total.' : '') + '</div></div>';
  return h;
}
function pgTec(i) {
  var c = pgCur(), t = c.tecs[i], S = PG.semanas, hasM = t.w.some(function (o) { return o.motoFol; }), hasD = t.w.some(function (o) { return o.dias; });
  var h = '<div class="mh"><div><div class="t">' + esc(titleName(t.nombre)) + '</div><div class="st">' + esc(t.u.join(' · ')) + ' · ' + esc(c.nombre) + (t.tipo ? ' · ' + esc(t.tipo) : '') + (t.coord ? ' · Coord. ' + esc(titleName(t.coord)) : '') + '</div></div><button class="x" onclick="closeMo()">✕</button></div><div class="mb">' + pgCrTxt(t);
  h += '<div class="kp"><div class="k good"><div class="l">Total a pagar</div><div class="v">' + pgMoney(t.total) + '</div><div class="s">' + pgSemTxt().split(' · ')[0] + '</div></div>' +
    (t.metas ? '<div class="k"><div class="l">Metas por semana</div><div class="v">' + t.metas.join(' / ') + '</div><div class="s">órdenes: base / media / alta</div></div>' : '') + '</div>';
  h += '<div class="tw2"><table class="rs"><thead><tr><th>Semana</th>' + (hasD ? '<th class="r">Días</th><th class="r">Órdenes</th><th class="r">Para la meta</th><th class="r">Arriba de meta</th><th class="r">Bono base</th><th class="r">Adicional</th><th class="r">Descuento</th>' : '') + (hasM ? '<th class="r">Folios moto</th><th class="r">Pago moto</th>' : '') + '<th class="r">Total</th></tr></thead><tbody>';
  t.w.forEach(function (o, j) {
    var ck = t.f && t.f[j] && t.f[j].length;
    h += '<tr class="' + (S[j].abierta ? 'pgop' : '') + (ck ? ' pgck" onclick="pgFol(' + i + ',' + j + ')' : '') + '"><td>' + (ck ? '<a href="javascript:void 0">Sem ' + S[j].n + ' ›</a>' : 'Sem ' + S[j].n) + '<div class="pgsd">' + pgFecha(S[j].ini) + ' – ' + pgFecha(S[j].fin) + (S[j].abierta ? ' · en curso' : '') + '</div></td>' +
      (hasD ? '<td class="r' + (o.dias && o.dias <= 5 ? ' bad' : '') + '">' + o.dias + '</td><td class="r">' + o.ord + '</td><td class="r">' + pgOrd(o.ordM) + '</td><td class="r">' + (o.extra || '—') + '</td><td class="r">' + (o.base ? pgMoney(o.base) : '—') + '</td><td class="r">' + (o.adic ? pgMoney(o.adic) : '—') + '</td><td class="r' + (o.desc ? ' bad' : '') + '">' + (o.desc ? pgMoney(o.desc) : '—') + '</td>' : '') +
      (hasM ? '<td class="r">' + (o.motoFol || '—') + '</td><td class="r">' + (o.moto ? pgMoney(o.moto) : '—') + '</td>' : '') + '<td class="r"><b>' + (o.tot ? pgMoney(o.tot) : '—') + '</b></td></tr>';
  });
  h += '</tbody></table></div>';
  h += '<div class="how">Clic en una semana para ver sus folios.</div>';
  if (hasD) h += '<div class="how">Para la meta = órdenes residenciales + mantenimiento + empresariales × ' + ((c.regla && c.regla.fe) || 1.5) + '. Días en rojo: ' + pgDescTxt(c.regla) + '.</div>';
  h += '</div>';
  openMo(h);
}
function pgTag() { var S = PG.semanas.filter(function (s) { return !s.abierta; }); return 'sem' + (S.length ? S[0].n + (S.length > 1 ? '-' + S[S.length - 1].n : '') : ''); }
function pgFile(c) { return 'Folios_' + slug(c.nombre) + '_' + pgTag() + '.html'; }
// Desglose por distrito para gerentes: solo folios, sin montos, sin logo ni marca (los montos los calcula cada gerente)
// Tramo de pago de motos que alcanza la semana: 0 = no llegó (tramo sin pago), 1..n = tramos con pago en orden
function pgTramo(f) {
  var T = PG.motos && PG.motos.tramos || [], n = 0, r = null;
  T.forEach(function (t, i) { if (t[2]) n++; if (f >= t[0] && (i === T.length - 1 || t[1] == null || f <= t[1])) r = t[2] ? n : 0; });
  return r;
}
function pgFolData(c) {
  var fe = (c.regla && c.regla.fe) || 1.5;
  var tecs = c.tecs.map(function (t) {
    var w = t.w.map(function (o) { return { dias: o.dias, ord: o.ord, res: o.res, man: o.man, emp: Math.round(o.empF / fe), empF: o.empF, ordM: o.ordM, motoFol: o.motoFol, niv: o.niv, esM: !!o.esMoto || !!(o.motoFol && !(o.res || o.man || o.emp)), mt: o.esMoto || o.motoFol ? pgTramo(o.motoFol || o.ord) : null }; });
    var n = 0; w.forEach(function (o, j) { if (!PG.semanas[j].abierta) n += o.motoFol || o.ord; });
    return { nombre: t.nombre, u: t.u, tipo: t.tipo, coord: t.coord || '', w: w, n: n, f: t.f, cr: t.cr || null };
  });
  tecs.sort(function (a, b) { return b.n - a.n || titleName(a.nombre).localeCompare(titleName(b.nombre)); });
  return { nombre: c.nombre, dist: c.dist, regla: { fe: fe }, tecs: tecs };
}
// Resumen operativo por nivel de una semana (HTML de gerentes): cuadrillas, activas, folios y asistencia por nivel
function pgResNiv(c, j) {
  var S = PG.semanas[j], nv = function () { return { n: 0, fol: 0, fac: 0, dias: 0 }; };
  // Cuadrillas (bono por meta) y motos (pago por folio) por separado; moto = cuadrilla con alguna semana de moto (igual que la tabla)
  var R = { 3: nv(), 2: nv(), 1: nv(), 0: nv(), z: nv() }, M = { no: nv(), z: nv() }, mk = [];
  c.tecs.forEach(function (t) {
    var o = t.w[j], moto = t.w.some(function (x) { return x.esM; }), fol = moto ? o.motoFol || o.ord : o.ord, r;
    if (moto) { var k = !fol ? 'z' : o.mt ? o.mt : 'no'; if (!M[k]) { M[k] = nv(); mk.push(k); } r = M[k]; }
    else r = R[!fol ? 'z' : o.niv > 0 ? o.niv : 0];
    r.n++; r.fol += fol; r.fac += moto ? fol : o.ordM; r.dias += o.dias || 0;
  });
  var sum = function (O) { var T = nv(); for (var k in O) for (var q in T) T[q] += O[k][q]; return T; };
  var fmt = function (n) { return Math.floor(n + 1e-9).toLocaleString('en-US'); };
  var row = function (lbl, r, T, fac) {
    return '<tr><td>' + lbl + '</td><td class="r"><b>' + r.n + '</b></td><td class="r">' + (T.n ? Math.round(r.n / T.n * 100) : 0) + '%</td><td class="r">' + r.fol.toLocaleString('en-US') + '</td>' + (fac ? '<td class="r">' + fmt(r.fac) + '</td>' : '') + '<td class="r">' + (r.n && r.fol ? (r.fol / r.n).toFixed(1) : '—') + '</td><td class="r">' + (r.n && r.dias ? (r.dias / r.n).toFixed(1) : '—') + '</td></tr>';
  };
  var pill = function (cl, txt) { return '<span class="pgnv' + cl + '">' + txt + '</span>'; };
  var T = sum(R), h = '<div class="blk"><div class="blk-h"><span class="t">Resumen operativo · Semana ' + S.n + '</span><span class="s">' + pgFecha(S.ini) + ' – ' + pgFecha(S.fin) + '</span></div>';
  if (T.n) {
    h += '<div class="meta pgrn"><span>Cuadrillas activas <b>' + (T.n - R.z.n) + ' de ' + T.n + '</b></span><span>Llegaron a meta <b>' + (R[1].n + R[2].n + R[3].n) + '</b></span><span>No llegaron <b>' + R[0].n + '</b></span><span>Folios <b>' + T.fol.toLocaleString('en-US') + '</b></span><span>Folios con empresariales <b>' + fmt(T.fac) + '</b></span></div>';
    h += '<div class="tw2"><table class="rs pgrnt"><thead><tr><th>Nivel</th><th class="r">Cuadrillas</th><th class="r">% del total</th><th class="r">Folios totales</th><th class="r">Folios con empresariales</th><th class="r">Folios por cuadrilla</th><th class="r">Días por cuadrilla</th></tr></thead><tbody>';
    [3, 2, 1, 0].forEach(function (k) { h += row(pill(' n' + k, k ? 'Nivel ' + k : 'No llegó'), R[k], T, 1); });
    if (R.z.n) h += row(pill('', 'Sin folios'), R.z, T, 1);
    h += '</tbody><tfoot>' + row('Total', T, T, 1) + '</tfoot></table></div>';
  }
  var MT = sum(M);
  if (MT.n) {
    h += '<div class="pgrsub">Motos · pago por folio</div>';
    h += '<div class="meta pgrn"><span>Motos activas <b>' + (MT.n - M.z.n) + ' de ' + MT.n + '</b></span><span>Con precio <b>' + (MT.n - M.z.n - M.no.n) + '</b></span><span>No llegaron <b>' + M.no.n + '</b></span><span>Folios <b>' + MT.fol.toLocaleString('en-US') + '</b></span></div>';
    h += '<div class="tw2"><table class="rs pgrnt"><thead><tr><th>Precio</th><th class="r">Motos</th><th class="r">% del total</th><th class="r">Folios totales</th><th class="r">Folios por moto</th><th class="r">Días por moto</th></tr></thead><tbody>';
    mk.sort(function (a, b) { return b - a; }).forEach(function (k) { h += row(pill(' n' + Math.min(k, 3), 'Precio ' + k), M[k], MT); });
    h += row(pill(' n0', 'No llegó'), M.no, MT);
    if (M.z.n) h += row(pill('', 'Sin folios'), M.z, MT);
    h += '</tbody><tfoot>' + row('Total', MT, MT) + '</tfoot></table></div>';
  }
  return h + '</div>';
}
// Orden de la tabla de gerentes: clic en un encabezado; por default apellidos (dos últimas palabras del nombre) A→Z
var PGS = { k: 'ap', d: 1 };
function pgApe(n) { var w = titleName(n).split(' '); return (w.length > 2 ? w.slice(-2).join(' ') + ' ' + w.slice(0, -2).join(' ') : w.slice(-1).concat(w.slice(0, -1)).join(' ')); }
function pgSortF(k) { PGS = PGS.k === k ? { k: k, d: -PGS.d } : { k: k, d: /^(ap|sk|co)$/.test(k) ? 1 : -1 }; var y = window.scrollY; document.getElementById('inview').innerHTML = pgRenderF(pgCur()); window.scrollTo(0, y); }
function pgSth(k, txt, cls, extra) { var on = PGS.k === k; return '<th class="pgso' + (cls ? ' ' + cls : '') + (on ? ' on' : '') + '"' + (extra || '') + ' onclick="pgSortF(\'' + k + '\')" title="Ordenar">' + txt + (on ? (PGS.d > 0 ? ' ▲' : ' ▼') : '') + '</th>'; }
function pgRenderF(c) {
  var S = PG.semanas, fe = c.regla.fe, hasM = c.tecs.some(function (t) { return t.w.some(function (o) { return o.motoFol; }); });
  var sT = S.map(function (s, j) { var v = 0; c.tecs.forEach(function (t) { v += t.w[j].motoFol || t.w[j].ord; }); return v; }), tot = 0;
  sT.forEach(function (v, j) { if (!S[j].abierta) tot += v; });
  var h = '<div class="pg wide"><div class="pg-h"><div class="ey">Cuadrillas internas · Folios por semana · ' + pgSemTxt() + '</div><h1>' + esc(c.nombre) + '</h1>';
  h += '<div class="meta"><span>Distrito <b>' + c.dist + '</b></span><span><b>' + c.tecs.length + '</b> cuadrillas</span><span>Folios: <b>' + tot.toLocaleString('en-US') + '</b></span><span>Datos al <b>' + pgFecha(PG.corte) + '</b></span></div></div>';
  S.forEach(function (s, j) { if (!s.abierta) h += pgResNiv(c, j); });
  if (S.length > 1) {
    h += '<div class="blk"><div class="blk-h"><span class="t">Folios por semana</span><span class="s">todas las cuadrillas del distrito</span></div><div class="pgcards">';
    S.forEach(function (s, j) { h += '<div class="ac' + (s.abierta ? ' pgop' : '') + '"><div class="g">' + sT[j].toLocaleString('en-US') + '</div><b>Semana ' + s.n + '</b><span>' + pgFecha(s.ini) + ' – ' + pgFecha(s.fin) + (s.abierta ? ' · en curso' : '') + '</span></div>'; });
    h += '</div></div>';
  }
  var abierta = S.some(function (s) { return s.abierta; });
  h += '<div class="blk"><div class="blk-h"><span class="t">Folios por cuadrilla</span><span class="s">Clic en el nombre para ver el desglose · clic en una semana para ver sus folios</span></div><div class="tw2"><table class="rs pgt pgfx"><thead><tr>' + pgSth('ap', 'Cuadrilla', '', ' rowspan="2"') + pgSth('sk', 'Skill', '', ' rowspan="2"') + pgSth('co', 'Coordinador', '', ' rowspan="2"');
  S.forEach(function (s) { h += '<th colspan="5" class="pgwk' + (s.abierta ? ' pgop' : '') + '">Sem ' + s.n + '<div class="pgsd">' + pgFecha(s.ini) + ' – ' + pgFecha(s.fin) + (s.abierta ? ' · en curso' : '') + '</div></th>'; });
  h += pgSth('tot', 'Folios<br>totales', 'r pgwk', ' rowspan="2"') + pgSth('fac', 'Folios con<br>empresariales', 'r', ' rowspan="2"') + '</tr><tr>';
  S.forEach(function (s, j) { var op = s.abierta ? ' pgop' : ''; h += pgSth(j + ':res', 'Resid.', 'r pgwk' + op) + pgSth(j + ':man', 'Mtto.', 'r' + op) + pgSth(j + ':emp', 'Empr.', 'r' + op) + pgSth(j + ':dias', 'Asist.', 'r' + op) + pgSth(j + ':niv', 'Nivel', op); });
  h += '</tr></thead><tbody>';
  var G = { s: S.map(function () { return { res: 0, man: 0, emp: 0, moto: 0, dias: 0 }; }), tot: 0, fac: 0 };
  var ord = c.tecs.map(function (t, i) {
    var tot = 0, fac = 0; t.w.forEach(function (o, j) { if (!S[j].abierta) { tot += o.motoFol || o.ord; fac += o.motoFol || o.ordM; } });
    return { t: t, i: i, tot: tot, fac: Math.floor(fac + 1e-9), ap: pgApe(t.nombre) };
  });
  var sv = function (x) {
    var k = PGS.k; if (k === 'ap') return x.ap; if (k === 'sk') return x.t.tipo || ''; if (k === 'co') return x.t.coord ? titleName(x.t.coord) : '~'; if (k === 'tot' || k === 'fac') return x[k];
    var p = k.split(':'), o = x.t.w[+p[0]], m = o.esM;
    if (p[1] === 'niv') return m ? (o.mt == null ? -0.5 : o.mt) : (o.niv == null ? -1 : o.niv);
    if (p[1] === 'res' && m) return o.motoFol || o.ord; return o[p[1]] || 0;
  };
  ord.sort(function (a, b) { var x = sv(a), y = sv(b), r = typeof x === 'string' ? x.localeCompare(y, 'es') : x - y; return r * PGS.d || a.ap.localeCompare(b.ap, 'es'); });
  var esMt = function (x) { return x.t.w.some(function (o) { return o.esM; }); }, motos = ord.filter(esMt);
  ord = ord.filter(function (x) { return !esMt(x); });
  ord.forEach(function (x) {
    var t = x.t, i = x.i;
    h += '<tr><td class="nm"><a href="javascript:void 0" onclick="pgTecF(' + i + ')">' + esc(titleName(t.nombre)) + '</a>' + pgCrTag(t) + '<div class="pgsd">' + esc(t.u.join(' · ')) + '</div></td><td><span class="pgsk">' + esc(t.tipo || '—') + '</span></td><td class="pgco">' + (t.coord ? esc(titleName(t.coord)) : '—') + '</td>';
    var tot = 0, fac = 0;
    t.w.forEach(function (o, j) {
      var ck = t.f && t.f[j] && t.f[j].length, op = S[j].abierta ? ' pgop' : '', g = G.s[j];
      var at = ck ? ' pgck" onclick="pgFol(' + i + ',' + j + ')" title="Ver folios de la semana' : '';
      var v = function (n) { return n ? n : '—'; };
      if (o.motoFol && !(o.res || o.man || o.emp)) {
        h += '<td colspan="3" class="r pgwk' + op + at + '"><b>' + o.motoFol + '</b> <span class="pgsd" style="display:inline">moto</span></td>';
        g.moto += o.motoFol;
      } else {
        h += '<td class="r pgwk' + op + at + '">' + v(o.res) + '</td><td class="r' + op + at + '">' + v(o.man) + '</td><td class="r' + op + at + '">' + v(o.emp) + '</td>';
        g.res += o.res; g.man += o.man; g.emp += o.emp;
      }
      h += '<td class="r pgas' + op + at + '">' + v(o.dias) + '</td><td class="' + op + at + '">' + pgNiv(o) + '</td>';
      g.dias += o.dias || 0;
      if (!S[j].abierta) { tot += o.motoFol || o.ord; fac += o.motoFol || o.ordM; }
    });
    fac = Math.floor(fac + 1e-9);
    G.tot += tot; G.fac += fac;
    h += '<td class="r pgwk"><b>' + tot.toLocaleString('en-US') + '</b></td><td class="r"><b>' + fac.toLocaleString('en-US') + '</b></td></tr>';
  });
  h += '</tbody><tfoot><tr><td colspan="3">Total' + (abierta ? ' <span class="pgsd" style="display:inline">(totales sin semana en curso)</span>' : '') + '</td>';
  G.s.forEach(function (g, j) {
    var op = S[j].abierta ? ' pgop' : '';
    h += '<td class="r pgwk' + op + '">' + (g.res + g.moto).toLocaleString('en-US') + '</td><td class="r' + op + '">' + g.man.toLocaleString('en-US') + '</td><td class="r' + op + '">' + g.emp.toLocaleString('en-US') + '</td><td class="r pgas' + op + '">' + g.dias.toLocaleString('en-US') + '</td><td class="' + op + '"></td>';
  });
  h += '<td class="r pgwk">' + G.tot.toLocaleString('en-US') + '</td><td class="r">' + G.fac.toLocaleString('en-US') + '</td></tr></tfoot></table></div></div>';
  if (motos.length) {
    var M = { s: S.map(function () { return { fol: 0, dias: 0 }; }), tot: 0 };
    h += '<div class="blk"><div class="blk-h"><span class="t">Motos · pago por folio</span><span class="s">Otro esquema: se paga cada folio según los folios de la semana (precio 1, 2, 3…)</span></div><div class="tw2"><table class="rs pgt pgfx"><thead><tr>' + pgSth('ap', 'Moto', '', ' rowspan="2"') + pgSth('sk', 'Skill', '', ' rowspan="2"');
    S.forEach(function (s) { h += '<th colspan="3" class="pgwk' + (s.abierta ? ' pgop' : '') + '">Sem ' + s.n + '<div class="pgsd">' + pgFecha(s.ini) + ' – ' + pgFecha(s.fin) + (s.abierta ? ' · en curso' : '') + '</div></th>'; });
    h += pgSth('tot', 'Folios<br>totales', 'r pgwk', ' rowspan="2"') + '</tr><tr>';
    S.forEach(function (s, j) { var op = s.abierta ? ' pgop' : ''; h += pgSth(j + ':res', 'Folios', 'r pgwk' + op) + pgSth(j + ':dias', 'Asist.', 'r' + op) + pgSth(j + ':niv', 'Precio', op); });
    h += '</tr></thead><tbody>';
    motos.forEach(function (x) {
      var t = x.t, i = x.i;
      h += '<tr><td class="nm"><a href="javascript:void 0" onclick="pgTecF(' + i + ')">' + esc(titleName(t.nombre)) + '</a>' + pgCrTag(t) + '<div class="pgsd">' + esc(t.u.join(' · ')) + '</div></td><td><span class="pgsk">' + esc(t.tipo || '—') + '</span></td>';
      t.w.forEach(function (o, j) {
        var ck = t.f && t.f[j] && t.f[j].length, op = S[j].abierta ? ' pgop' : '', f = o.motoFol || o.ord;
        var at = ck ? ' pgck" onclick="pgFol(' + i + ',' + j + ')" title="Ver folios de la semana' : '';
        h += '<td class="r pgwk' + op + at + '"><b>' + (f || '—') + '</b></td><td class="r pgas' + op + at + '">' + (o.dias || '—') + '</td><td class="' + op + at + '">' + pgNiv(o) + '</td>';
        M.s[j].fol += f; M.s[j].dias += o.dias || 0;
      });
      M.tot += x.tot;
      h += '<td class="r pgwk"><b>' + x.tot.toLocaleString('en-US') + '</b></td></tr>';
    });
    h += '</tbody><tfoot><tr><td colspan="2">Total</td>' + M.s.map(function (g, j) { var op = S[j].abierta ? ' pgop' : ''; return '<td class="r pgwk' + op + '">' + g.fol.toLocaleString('en-US') + '</td><td class="r pgas' + op + '">' + g.dias + '</td><td class="' + op + '"></td>'; }).join('') + '<td class="r pgwk">' + M.tot.toLocaleString('en-US') + '</td></tr></tfoot></table></div></div>';
  }
  h += '</div>';
  return h;
}
function pgNiv(o) {
  if (o.esM) return o.mt == null ? '<span class="pgnv">Destajo</span>' : o.mt ? '<span class="pgnv n' + Math.min(o.mt, 3) + '">Precio ' + o.mt + '</span>' : '<span class="pgnv n0">No llegó</span>';
  if (o.niv == null || o.niv < 0) return o.dias ? '—' : '';
  return o.niv ? '<span class="pgnv n' + o.niv + '">Nivel ' + o.niv + '</span>' : '<span class="pgnv n0">No llegó</span>';
}
function pgTecF(i) {
  var c = pgCur(), t = c.tecs[i], S = PG.semanas, fe = c.regla.fe, hasM = t.w.some(function (o) { return o.motoFol; }), hasD = t.w.some(function (o) { return o.ord; });
  var h = '<div class="mh"><div><div class="t">' + esc(titleName(t.nombre)) + '</div><div class="st">' + esc(t.u.join(' · ')) + ' · ' + esc(c.nombre) + (t.tipo ? ' · ' + esc(t.tipo) : '') + (t.coord ? ' · Coord. ' + esc(titleName(t.coord)) : '') + '</div></div><button class="x" onclick="closeMo()">✕</button></div><div class="mb">' + pgCrTxt(t);
  h += '<div class="tw2"><table class="rs"><thead><tr><th>Semana</th><th class="r">Días</th>' + (hasD ? '<th class="r">Resid.</th><th class="r">Mant.</th><th class="r">Empr.</th><th class="r">Empr. ×' + fe + '</th><th class="r">Para la meta</th><th class="r">Totales</th>' : '') + (hasM ? '<th class="r">Moto</th>' : '') + '<th>Nivel</th></tr></thead><tbody>';
  var T = { dias: 0, res: 0, man: 0, emp: 0, empF: 0, ordM: 0, ord: 0, motoFol: 0 };
  t.w.forEach(function (o, j) {
    var ck = t.f && t.f[j] && t.f[j].length;
    if (!S[j].abierta) for (var k in T) T[k] += o[k];
    h += '<tr class="' + (S[j].abierta ? 'pgop' : '') + (ck ? ' pgck" onclick="pgFol(' + i + ',' + j + ')' : '') + '"><td>' + (ck ? '<a href="javascript:void 0">Sem ' + S[j].n + ' ›</a>' : 'Sem ' + S[j].n) + '<div class="pgsd">' + pgFecha(S[j].ini) + ' – ' + pgFecha(S[j].fin) + (S[j].abierta ? ' · en curso' : '') + '</div></td><td class="r">' + (o.dias || '—') + '</td>' +
      (hasD ? '<td class="r">' + o.res + '</td><td class="r">' + o.man + '</td><td class="r">' + o.emp + '</td><td class="r">' + pgOrd(o.empF) + '</td><td class="r">' + pgOrd(o.ordM) + '</td><td class="r"><b>' + o.ord + '</b></td>' : '') +
      (hasM ? '<td class="r"><b>' + (o.motoFol || '—') + '</b></td>' : '') + '<td>' + pgNiv(o) + '</td></tr>';
  });
  h += '</tbody><tfoot><tr><td>Total' + (S.some(function (s) { return s.abierta; }) ? ' (sin semana en curso)' : '') + '</td><td class="r">' + T.dias + '</td>' + (hasD ? '<td class="r">' + T.res + '</td><td class="r">' + T.man + '</td><td class="r">' + T.emp + '</td><td class="r">' + pgOrd(T.empF) + '</td><td class="r">' + pgOrd(T.ordM) + '</td><td class="r">' + T.ord + '</td>' : '') + (hasM ? '<td class="r">' + T.motoFol + '</td>' : '') + '<td></td></tr></tfoot></table></div>';
  h += '<div class="how">Clic en una semana para ver sus folios día por día.' + (hasM ? ' Moto = folios a pagar de la hoja de motos (son los mismos folios de residenciales/mantenimiento).' : '') + (hasD ? ' Para la meta = residenciales + mantenimiento + empresariales × ' + fe + '.' : '') + '</div></div>';
  openMo(h);
}
function pgExport(c) {
  var css = document.querySelector('style').textContent;
  var fns = [esc, titleName, pgFecha, pgOrd, pgCls, pgFol, pgCur, pgSemTxt, pgTh, pgRenderF, pgResNiv, pgCrTag, pgCrTxt, pgTecF, pgNiv, pgApe, pgSortF, pgSth, openMo, closeMo].map(function (f) { return f.toString(); }).join('\n') + '\n' + pgFolKF.toString().replace('pgFolKF', 'pgFolK');
  var data = 'var INI=0;window.PGF=1;var PGS={k:"ap",d:1};var PG=' + JSON.stringify({ corte: PG.corte, semanas: PG.semanas, distritos: [pgFolData(c)] }).replace(/</g, '\\u003c') + ';';
  var js = data + '\n' + fns + '\nfunction $(id){return document.getElementById(id)}\n' +
    'document.getElementById("mo").onclick=function(e){if(e.target.id==="mo")closeMo()};document.addEventListener("keydown",function(e){if(e.key==="Escape")closeMo()});document.getElementById("inview").innerHTML=pgRenderF(pgCur());';
  return '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Folios cuadrillas internas ' + esc(c.nombre) + '</title><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">' +
    '<style>' + css + '.xbar{background:#fff;border-bottom:1px solid var(--g2)}.xbar div{max-width:1120px;margin:0 auto;padding:12px 48px;display:flex;justify-content:flex-end;align-items:center}.xbar button{border:none;background:var(--ink);color:#fff;border-radius:10px;padding:9px 14px;font-weight:700}@media print{.xbar{display:none}}</style></head><body>' +
    '<div id="inview"></div><div class="mo" id="mo"><div class="mc" id="mc"></div></div><script>' + js + '<\/script></body></' + 'html>';
}
function inMode(m) {
  var cur = INI >= 0 ? (INM === 'pago' ? PG.distritos : IN.distritos)[INI] : null;
  INM = m; INI = -1;
  if (cur) { var L = m === 'pago' ? (PG.distritos || []) : IN.distritos; for (var i = 0; i < L.length; i++) if (L[i].dist === cur.dist) INI = i; }
  inDraw(); window.scrollTo(0, 0);
}

function pgOrd(n) { n = Math.round(n * 10) / 10; return n % 1 ? n.toFixed(1) : String(n); }
function pgDescTxt(r) {
  var d = r && r.desc && r.desc.length ? r.desc : [[5, 0.5], [4, 1]];
  return d.map(function (x, i) { return (i === d.length - 1 ? 'con ' + x[0] + ' días o menos ' : 'con ' + x[0] + ' días ') + (x[1] >= 1 ? 'no hay bono' : 'el bono baja ' + Math.round(x[1] * 100) + '%'); }).join(' y ');
}
function pgReglas(c, hasM) {
  var r = c.regla, h = '<div class="blk"><div class="blk-h"><span class="t">Reglas y montos de la semana</span><span class="s">' + (PG.vig ? 'Vigentes desde el ' + pgFecha(PG.vig) + ' · ' : '') + 'aplican igual a cada semana</span></div><div class="pgrg">';
  if (r) {
    var lv = ['Meta base', 'Meta media', 'Meta alta'];
    h += '<div class="pgrc"><div class="pgrt">Bono por semana (lunes a domingo)</div><table class="tt"><tr><th></th><th class="r">Órdenes</th><th class="r">Bono</th></tr>' +
      lv.map(function (l, i) { return '<tr><td>' + l + '</td><td class="r">' + r.metas[i] + ' o más</td><td class="r"><b>' + pgMoney(r.bonos[i]) + '</b></td></tr>'; }).join('') +
      '<tr><td>Menos de ' + r.metas[0] + '</td><td class="r">—</td><td class="r">Sin bono</td></tr></table></div>';
    h += '<div class="pgrc"><div class="pgrt">Extras y descuentos</div><ul>' +
      '<li><b>+' + pgMoney(r.adic) + '</b> por cada orden arriba de ' + r.metas[2] + '.</li>' +
      '<li>Las órdenes <b>empresariales cuentan ×' + r.fe + '</b> para llegar a la meta.</li>' +
      (r.minMan != null && r.minMan < 1000 ? '<li>Con <b>' + r.minMan + ' mantenimientos o más</b> en la semana, la meta alta baja a <b>24</b> órdenes.</li>' : '') +
      '<li>Faltas: ' + pgDescTxt(r) + '.</li></ul></div>';
  }
  if (hasM && PG.motos && PG.motos.tramos.length) {
    var T = PG.motos.tramos;
    h += '<div class="pgrc"><div class="pgrt">Motos (pago por folio)</div><table class="tt"><tr><th>Folios en la semana</th><th class="r">Por folio</th></tr>' +
      T.map(function (t, i) { return '<tr><td>' + (i === T.length - 1 ? t[0] + ' o más' : t[0] + ' a ' + t[1]) + '</td><td class="r">' + (t[2] ? '<b>' + pgMoney(t[2]) + '</b>' : 'Sin pago') + '</td></tr>'; }).join('') +
      '</table><div class="pgsd" style="white-space:normal;margin-top:6px">' + (PG.motos.tope ? 'Tope: ' + pgMoney(PG.motos.tope) + ' por semana. ' : '') + 'Faltas: mismo descuento que las cuadrillas.</div></div>';
  }
  if (c.aux.length && PG.auxR) h += '<div class="pgrc"><div class="pgrt">Auxiliares</div><ul><li>El auxiliar gana <b>' + pgMoney(PG.auxR.bono / 4) + '</b> por cada semana que su técnico gana el bono de <b>' + pgMoney(PG.auxR.tope) + '</b>.</li></ul></div>';
  if (!r) h += '<div class="pgrc"><div class="pgrt">Bono por semana</div><ul><li>Según la meta de órdenes que alcanza la cuadrilla en la semana (base, media o alta).</li><li>Faltas: ' + pgDescTxt(null) + '.</li></ul></div>';
  return h + '</div></div>';
}
function pgRange() {
  var a = +document.getElementById('pgA').value, b = +document.getElementById('pgB').value;
  if (this && this.id === 'pgA' && a > b) b = a; if (this && this.id === 'pgB' && b < a) a = b;
  var cur = INI >= 0 && PG.distritos[INI] ? PG.distritos[INI].dist : null;
  PGR = { a: a, b: b }; PGW = -1; PG = pgCompute(); PG._d = DATA; INI = -1;
  if (cur) PG.distritos.forEach(function (c, i) { if (c.dist === cur) INI = i; });
  inDraw();
}
document.getElementById('pgA').onchange = pgRange;
document.getElementById('pgB').onchange = pgRange;

// Drill down: folios de una cuadrilla en una semana (hoja Cierre Iguala)
function pgCls(sv) {
  var x = String(sv || '').toUpperCase();
  if (x === 'MANTENIMIENTO MAYOR' || x === 'MANTENIMIENTO') return ['Mantenimiento', 1];
  if (x === 'SOPORTE EMPRESARIAL' || x === 'INSTALACION EMPRESARIAL') return ['Empresarial', 0];
  return ['Residencial', 1];
}
function pgFol(i, j) {
  var c = pgCur(), t = c.tecs[i], s = PG.semanas[j], o = t.w[j], L = (t.f && t.f[j]) || [], fe = (c.regla && c.regla.fe) || 1.5;
  var DN = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'], cnt = { Residencial: 0, Mantenimiento: 0, Empresarial: 0 }, porDia = {}, days = [];
  L.forEach(function (f) { cnt[pgCls(f[5])[0]]++; porDia[f[0]] = (porDia[f[0]] || 0) + 1; });
  for (var d = new Date(s.ini + 'T12:00:00'), k = 0; k < 7; k++, d.setDate(d.getDate() + 1)) days.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'));
  var mx = Math.max.apply(null, days.map(function (x) { return porDia[x] || 0; }).concat([1])), meta = cnt.Residencial + cnt.Mantenimiento + cnt.Empresarial * fe;
  var h = '<div class="mh"><div><div class="t">' + esc(titleName(t.nombre)) + '</div><div class="st">Semana ' + s.n + ' · ' + pgFecha(s.ini) + ' – ' + pgFecha(s.fin) + ' · ' + esc(t.u.join(' · ')) + (t.tipo ? ' · ' + esc(t.tipo) : '') + '</div></div><button class="x" onclick="closeMo()">✕</button></div><div class="mb pf">';
  h += '<button class="pgback" onclick="' + (window.PGF ? 'pgTecF' : 'pgTec') + '(' + i + ')">‹ Todas las semanas</button>';
  h += '<div class="pfsum"><div class="pfk"><span>Folios</span><b>' + L.length + '</b><small>' + Object.keys(porDia).length + ' días con folios</small></div>' +
    '<div class="pfk"><span>Para la meta</span><b>' + pgOrd(meta) + '</b><small>' + (t.metas ? 'metas ' + t.metas.join(' / ') : 'órdenes que cuentan') + '</small></div>' +
    pgFolK(o) + '</div>';
  h += '<div class="pfweek">' + days.map(function (x) {
    var n = porDia[x] || 0, dd = new Date(x + 'T12:00:00');
    return '<a class="pfd' + (n ? '' : ' z') + (x > PG.corte ? ' fut' : '') + '"' + (n ? ' href="#pf' + x + '"' : '') + '><i style="height:' + Math.max(4, Math.round(n / mx * 46)) + 'px"></i><b>' + (x > PG.corte ? '·' : n) + '</b><span>' + DN[dd.getDay()].slice(0, 3) + ' ' + dd.getDate() + '</span></a>';
  }).join('') + '</div>';
  if (L.length) {
    var tot = L.length;
    h += '<div class="pfmix"><div class="pfbar">' + ['Residencial', 'Mantenimiento', 'Empresarial'].map(function (k) { return cnt[k] ? '<i class="c' + k.charAt(0) + '" style="width:' + (cnt[k] / tot * 100) + '%"></i>' : ''; }).join('') + '</div><div class="pflg">' +
      '<span><i class="cR"></i>Residencial <b>' + cnt.Residencial + '</b></span><span><i class="cM"></i>Mantenimiento <b>' + cnt.Mantenimiento + '</b></span><span><i class="cE"></i>Empresarial <b>' + cnt.Empresarial + '</b> <small>(cuentan ×' + fe + ')</small></span></div></div>';
    var by = {}; L.forEach(function (f) { (by[f[0]] || (by[f[0]] = [])).push(f); });
    Object.keys(by).sort().forEach(function (x) {
      var dd = new Date(x + 'T12:00:00');
      h += '<div class="pfday" id="pf' + x + '"><div class="pfdh"><b>' + DN[dd.getDay()] + ' ' + pgFecha(x) + '</b><span>' + by[x].length + ' folio' + (by[x].length > 1 ? 's' : '') + '</span></div>';
      by[x].forEach(function (f) {
        var cl = pgCls(f[5])[0];
        h += '<div class="pfr"><div class="pft"><b>' + esc(f[3] || '—') + '</b><span>' + esc(f[4] || '') + '</span></div><div class="pfid"><span>OS</span>' + esc(f[1] || '—') + '<span>OT</span>' + esc(f[2] || '—') + '</div><div class="pfc c' + cl.charAt(0) + '">' + cl + (cl === 'Empresarial' ? ' ×' + fe : '') + '</div></div>';
      });
      h += '</div>';
    });
  } else h += '<div class="note a">No hay folios de esta cuadrilla en esta semana.</div>';
  h += (window.PGF ? '' : '<div class="how">Folios con fecha de término en la semana (hoja Cierre Iguala). Si falta un folio o hay uno que no es de esta cuadrilla, avísanos.</div>') + '</div>';
  openMo(h);
  var mo = document.getElementById('mo');
  Array.prototype.forEach.call(mo.querySelectorAll('.pfd[href]'), function (a) { a.onclick = function (e) { e.preventDefault(); var el = document.getElementById(a.getAttribute('href').slice(1)); if (el) mo.scrollTo({ top: el.offsetTop - 70, behavior: 'smooth' }); }; });
}

function pgFolK(o) { return '<div class="pfk ' + (o.tot ? 'ok' : 'no') + '"><span>Bono de la semana</span><b>' + (o.tot ? pgMoney(o.tot) : '$0') + '</b><small>' + (o.motoFol ? o.motoFol + ' folios de moto' : o.dias + ' días trabajados') + '</small></div>'; }
function pgFolKF(o) { return '<div class="pfk"><span>Días trabajados</span><b>' + (o.dias || 0) + '</b><small>' + (o.motoFol ? o.motoFol + ' folios de moto' : 'en la semana') + '</small></div>'; }
// Factor de descuento por inasistencia (Supuestos: con 4 días o menos 100%, con 5 días 50%)
function pgFactor(dias, rg) {
  var L = (rg && rg.desc && rg.desc.length ? rg.desc : [[5, 0.5], [4, 1]]).slice().sort(function (a, b) { return a[0] - b[0]; });
  for (var k = 0; k < L.length; k++) if (dias <= L[k][0]) return L[k][1];
  return 0;
}

// ----- Resultados General (hoja del Excel): una semana, sin contratistas y sin motos -----
function pgWk() { var S = PG.semanas; if (PGW >= 0 && PGW < S.length) return PGW; for (var j = S.length - 1; j >= 0; j--) if (!S[j].abierta) return j; return S.length - 1; }
function pgSetW(j) { PGW = j; inDraw(); }
function pgPct(n) { return Math.round(n * 100) + '%'; }
function pgGeneral() {
  var S = PG.semanas, j = pgWk(), s = S[j], L = PG.distritos, T = { act: 0, cob: 0, pag: 0, fol: 0 };
  var R = L.map(function (c, i) { var r = c.gen[j]; T.act += r.act; T.cob += r.cob; T.pag += r.pag; T.fol += r.fol; return { i: i, c: c, r: r }; }).filter(function (x) { return x.r.act; });
  var mT = 0, mF = 0, mN = 0; (PG.motosL || []).forEach(function (m) { var x = m.w[j]; if (x.fol) mN++; mT += x.monto + x.desc; mF += x.fol; });
  var auxT = 0; L.forEach(function (c) { c.aux.forEach(function (a) { auxT += a.m[j]; }); });
  function kpi(c) { var r = c.r; return { cobz: r.act ? r.cob / r.act : 0, prod: r.act ? r.fol / r.act / 6 : 0, prom: r.cob ? r.pag / r.cob : 0, cpf: r.fol ? r.pag / r.fol : 0 }; }
  var KT = kpi({ r: T });
  var h = '<div class="blk"><div class="blk-h"><span class="t">Resultados general · Semana ' + s.n + '</span><span class="s">' + pgFecha(s.ini) + ' – ' + pgFecha(s.fin) + (s.abierta ? ' · en curso' : '') + ' · sin contratistas y sin motos</span></div>';
  if (S.length > 1) h += '<div class="rgw">' + S.map(function (x, k) { return '<button class="' + (k === j ? 'on' : '') + '" onclick="pgSetW(' + k + ')">Sem ' + x.n + (x.abierta ? ' · en curso' : '') + '</button>'; }).join('') + '</div>';
  h += '<div class="rgk"><div><span>Bono pagado</span><b>' + pgMoney(T.pag) + '</b><small>+ motos ' + pgMoney(mT) + (auxT ? ' · aux ' + pgMoney(auxT) : '') + '</small></div>' +
    '<div><span>Cobertura de bono</span><b>' + pgPct(KT.cobz) + '</b><small>' + T.cob + ' de ' + T.act + ' cuadrillas</small></div>' +
    '<div><span>Productividad</span><b>' + KT.prod.toFixed(2) + '</b><small>folios por cuadrilla al día</small></div>' +
    '<div><span>Bono promedio</span><b>' + pgMoney(KT.prom) + '</b><small>por cuadrilla que cobró</small></div>' +
    '<div><span>Costo por folio</span><b>' + pgMoney(KT.cpf) + '</b><small>' + inN(T.fol) + ' folios</small></div>' +
    '<div><span>Motos</span><b>' + mN + '</b><small>' + inN(mF) + ' folios · ' + pgMoney(mT) + '</small></div></div>';
  h += '<table class="rs rgt"><thead><tr><th>Distrito</th><th class="r">Activas</th><th class="r">Cobraron</th><th class="r">Cobertura</th><th class="r">Bono pagado</th><th class="r">Folios</th><th class="r">Productividad</th><th class="r">Bono prom.</th><th class="r">Costo / folio</th></tr></thead><tbody>';
  R.forEach(function (x) { var r = x.r, k = kpi(x);
    h += '<tr class="st" onclick="inPick(' + x.i + ')"><td class="nm">' + esc(x.c.nombre) + '</td><td class="r">' + r.act + '</td><td class="r">' + r.cob + '</td><td class="r ' + (k.cobz < KT.cobz - 0.1 ? 'bad' : '') + '">' + pgPct(k.cobz) + '</td><td class="r"><b>' + pgMoney(r.pag) + '</b></td><td class="r">' + inN(r.fol) + '</td><td class="r">' + k.prod.toFixed(2) + '</td><td class="r">' + pgMoney(k.prom) + '</td><td class="r ' + (k.cpf > KT.cpf * 1.2 ? 'bad' : '') + '">' + pgMoney(k.cpf) + '</td></tr>'; });
  h += '</tbody><tfoot><tr><td>Total</td><td class="r">' + T.act + '</td><td class="r">' + T.cob + '</td><td class="r">' + pgPct(KT.cobz) + '</td><td class="r">' + pgMoney(T.pag) + '</td><td class="r">' + inN(T.fol) + '</td><td class="r">' + KT.prod.toFixed(2) + '</td><td class="r">' + pgMoney(KT.prom) + '</td><td class="r">' + pgMoney(KT.cpf) + '</td></tr></tfoot></table>';
  h += '<div class="foot">Igual que la hoja "Resultados General": activas = cuadrillas con folios en la semana; productividad = folios ÷ activas ÷ 6; bono promedio = bono pagado ÷ cuadrillas que cobraron; costo por folio = bono pagado ÷ folios. En rojo: cobertura 10 pts abajo del total o costo por folio 20% arriba.</div></div>';
  return h + pgTrend();
}
// ----- Tendencia por semana (como el DASHBOARD de Bonos General): pilar = bono pagado, líneas = métricas -----
var PGT = { d: -1, on: { cobz: 1, prod: 1, cpf: 1 } };
function pgTMdef() { return [
  { k: 'act', n: 'Cuadrillas activas', c: '#6e6e6e', f: function (v) { return inN(v); } },
  { k: 'cobz', n: '% cobertura de bono', c: '#2563eb', f: pgPct },
  { k: 'fol', n: '# folios', c: '#0f8b8d', f: function (v) { return inN(v); } },
  { k: 'prod', n: 'Productividad', c: '#7c3aed', f: function (v) { return v.toFixed(2); } },
  { k: 'prom', n: 'Bono promedio', c: '#db2777', f: pgMoney },
  { k: 'cpf', n: 'Costo por folio', c: '#d97706', f: pgMoney }]; }
var PGT_M = pgTMdef();
function pgTSet(k) { if (k === 'd') PGT.d = +document.getElementById('pgTd').value; else PGT.on[k] = !PGT.on[k]; var e = document.getElementById('pgTrend'); if (e) e.outerHTML = pgTrend(); }
function pgTrend() {
  var S = PG.semanas, L = PG.distritos, sel = PGT.d >= 0 && L[PGT.d] ? [L[PGT.d]] : L;
  var D = S.map(function (s, j) { var r = { act: 0, cob: 0, pag: 0, fol: 0 }; sel.forEach(function (c) { var g = c.gen[j]; r.act += g.act; r.cob += g.cob; r.pag += g.pag; r.fol += g.fol; });
    r.cobz = r.act ? r.cob / r.act : 0; r.prod = r.act ? r.fol / r.act / 6 : 0; r.prom = r.cob ? r.pag / r.cob : 0; r.cpf = r.fol ? r.pag / r.fol : 0; r.s = s; return r; });
  var h = '<div class="blk" id="pgTrend"><div class="blk-h"><span class="t">Tendencia por semana</span><span class="s"><select id="pgTd" class="rgsel" onchange="pgTSet(\'d\')"><option value="-1">Todos los distritos</option>' + L.map(function (c, i) { return '<option value="' + i + '"' + (i === PGT.d ? ' selected' : '') + '>' + esc(c.nombre) + '</option>'; }).join('') + '</select></span></div>';
  h += '<div class="rgc"><div class="rgl"><span class="on"><i style="background:var(--qg)"></i>Bono pagado</span>' + PGT_M.map(function (m) { return '<button class="' + (PGT.on[m.k] ? 'on' : '') + '" onclick="pgTSet(\'' + m.k + '\')"><i style="background:' + m.c + '"></i>' + m.n + '</button>'; }).join('') + '</div>';
  var M = PGT_M.filter(function (m) { return PGT.on[m.k]; }), n = D.length;
  var W = Math.max(560, n * 150), bandH = 52, BZ = 150, l = 16, r = 16, t = 8, b = 46, LZ = M.length * bandH, H = t + LZ + 12 + BZ + b, ih = H - t - b, bw = (W - l - r) / n;
  var mx = Math.max.apply(null, D.map(function (d) { return d.pag; })) || 1;
  var g = '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + (t + ih) + '" y2="' + (t + ih) + '" stroke="var(--g2)"/>';
  D.forEach(function (d, k) { var x = l + k * bw, cx = x + bw / 2, bh = d.pag / mx * BZ, y = t + ih - bh;
    g += '<rect x="' + (x + bw * 0.22) + '" y="' + y + '" width="' + (bw * 0.56) + '" height="' + bh + '" rx="4" fill="var(--qg)" opacity="' + (d.s.abierta ? 0.45 : 1) + '"/>' +
      '<text x="' + cx + '" y="' + (t + ih - 10) + '" text-anchor="middle" class="bv">' + pgMoney(d.pag) + '</text>' +
      '<text x="' + cx + '" y="' + (H - b + 18) + '" text-anchor="middle" class="ax lb">Sem ' + d.s.n + (d.s.abierta ? ' *' : '') + '</text><text x="' + cx + '" y="' + (H - b + 33) + '" text-anchor="middle" class="ax">' + pgFecha(d.s.ini) + ' – ' + pgFecha(d.s.fin) + '</text>'; });
  // cada línea en su propia franja (arriba de los pilares) para que no se encimen
  var top = t;
  M.forEach(function (m, mi) { var V = D.map(function (d) { return d[m.k]; }), lo = Math.min.apply(null, V), hi = Math.max.apply(null, V), y0 = top + mi * bandH + 16, y1 = top + (mi + 1) * bandH - 4;
    var pts = D.map(function (d, k) { var cx = l + k * bw + bw / 2, cy = hi === lo ? (y0 + y1) / 2 : y1 - (d[m.k] - lo) / (hi - lo) * (y1 - y0); return [cx, cy, d[m.k]]; });
    g += '<polyline points="' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '" fill="none" stroke="' + m.c + '" stroke-width="2"/>' +
      pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" fill="#fff" stroke="' + m.c + '" stroke-width="2"/><text x="' + p[0] + '" y="' + (p[1] - 7) + '" text-anchor="middle" class="pv" fill="' + m.c + '">' + m.f(p[2]) + '</text>'; }).join(''); });
  h += '<div class="rgsv"><svg viewBox="0 0 ' + W + ' ' + H + '">' + g + '</svg></div></div>';
  return h + '<div class="foot">Cada pilar es una semana (bono pagado, sin contratistas y sin motos). Cada métrica va en su propia franja con su escala, así no se enciman; prende o apaga las que quieras arriba.' + (S.some(function (s) { return s.abierta; }) ? ' * semana en curso.' : '') + ' Cambia el rango de semanas en el menú de la izquierda.</div></div>';
}
// ----- Motos: auditoría tal cual la hoja Motos -----
function pgMotoFol(ci, ti, j) { PGCI = ci; pgFol(ti, j); }
function pgMotos() {
  var S = PG.semanas, L = PG.motosL || [], M = PG.motos, open = S.some(function (s) { return s.abierta; });
  var T = { fol: 0, monto: 0, desc: 0, s: S.map(function () { return [0, 0]; }) };
  L.forEach(function (r) { T.fol += r.fol; T.monto += r.total; T.desc += r.desc; r.w.forEach(function (x, j) { T.s[j][0] += x.fol; T.s[j][1] += x.monto; }); });
  var h = '<div class="pg wide"><div class="pg-h"><div class="ey">Cuadrillas internas · Preview de pago · ' + pgSemTxt() + '</div><h1>Motos · esquema de destajo</h1>';
  h += '<div class="meta"><span><b>' + L.length + '</b> motos con folios</span><span>Folios a pagar: <b>' + inN(T.fol) + '</b></span><span>Monto a pagar: <b>' + pgMoney(T.monto) + '</b></span>' + (T.desc ? '<span>Descuento por faltas: <b>' + pgMoney(T.desc) + '</b></span>' : '') + '</div></div>';
  if (M && M.tramos) h += '<div class="blk"><div class="pgrg"><div class="pgrc"><div class="pgrt">Metas (hoja Motos)</div><table class="tt"><thead><tr><th>De</th><th>A</th><th class="r">$ por folio</th></tr></thead><tbody>' +
    M.tramos.map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + (x[1] != null ? x[1] : 'en adelante') + '</td><td class="r">' + pgMoney(x[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    '<div class="pgrc"><div class="pgrt">Cómo se paga</div><ul><li>Folios de la semana × $ del tramo que alcanza.</li><li>Tope por semana: <b>' + pgMoney(M.tope) + '</b>.</li><li>No cobran el bono por OS de Detalle de servicios.</li><li>En el pago se aplica el descuento por faltas (' + pgDescTxt(null) + ').</li></ul></div></div></div>';
  h += '<div class="blk"><div class="tw2"><table class="rs"><thead><tr><th>Usuario FFM</th><th>Técnico</th><th>Distrito</th><th>Tipo</th>' +
    S.map(function (s) { return '<th class="r' + (s.abierta ? ' pgop' : '') + '">Folios<br>sem ' + s.n + '</th>'; }).join('') + S.map(function (s) { return '<th class="r' + (s.abierta ? ' pgop' : '') + '">Monto<br>sem ' + s.n + '</th>'; }).join('') +
    '<th class="r">Monto total</th><th class="r">Desc. faltas</th><th class="r">A pagar</th></tr></thead><tbody>';
  L.forEach(function (r) {
    h += '<tr><td class="pgsd" style="white-space:nowrap">' + esc(r.u) + '</td><td class="nm">' + esc(titleName(r.nombre)) + (r.int ? '' : ' <span class="pgsk">no interno</span>') + '</td><td>' + esc(r.dist) + '</td><td>' + esc(r.tipo || '—') + '</td>' +
      r.w.map(function (x, j) { var ck = r.ci >= 0 && x.fol; return '<td class="r' + (S[j].abierta ? ' pgop' : '') + (ck ? ' pgck" onclick="pgMotoFol(' + r.ci + ',' + r.ti + ',' + j + ')" title="Ver folios' : '') + '">' + (x.fol || '—') + '</td>'; }).join('') +
      r.w.map(function (x, j) { return '<td class="r' + (S[j].abierta ? ' pgop' : '') + (x.fol && !x.monto ? '" style="color:var(--g4)' : '') + '" title="' + x.dias + ' días con folios">' + (x.monto ? pgMoney(x.monto) : x.fol ? '$0' : '—') + '</td>'; }).join('') +
      '<td class="r">' + pgMoney(r.total) + '</td><td class="r">' + (r.desc ? pgMoney(r.desc) : '—') + '</td><td class="r"><b>' + pgMoney(r.total + r.desc) + '</b></td></tr>';
  });
  h += '</tbody><tfoot><tr><td colspan="4">Total</td>' + T.s.map(function (v, j) { return '<td class="r' + (S[j].abierta ? ' pgop' : '') + '">' + inN(v[0]) + '</td>'; }).join('') + T.s.map(function (v, j) { return '<td class="r' + (S[j].abierta ? ' pgop' : '') + '">' + pgMoney(v[1]) + '</td>'; }).join('') +
    '<td class="r">' + pgMoney(T.monto) + '</td><td class="r">' + pgMoney(T.desc) + '</td><td class="r">' + pgMoney(T.monto + T.desc) + '</td></tr></tfoot></table></div></div>';
  return h + '<div class="foot">Folios y montos tal cual la hoja Motos (folios de Cierre Iguala por semana). Da clic en los folios para ver el detalle. Desc. faltas: días con folios en la semana, misma regla que las cuadrillas.' + (open ? ' La semana en curso no entra al total.' : '') + '</div></div>';
}

// ----- HTML completo para CFO: resumen, tendencia, motos, todos los distritos y drill downs -----
function pgExportCFO() {
  var css = document.querySelector('style').textContent;
  var fns = [esc, titleName, inN, pgMoney, pgFecha, pgOrd, pgPct, pgCls, pgFol, pgFolK, pgDescTxt, pgReglas, pgCur, pgSemTxt, pgTh, pgRender, pgTec, pgResumen, pgGeneral, pgWk, pgSetW, pgTMdef, pgTSet, pgTrend, pgMotos, pgMotoFol, openMo, closeMo].map(function (f) { return f.toString(); }).join('\n');
  var data = 'var INI=-1,PGCI=-1,PGW=' + PGW + ';var PGT=' + JSON.stringify(PGT) + ';var PGT_M=pgTMdef();var PG=' + JSON.stringify({ corte: PG.corte, semanas: PG.semanas, distritos: PG.distritos, motosL: PG.motosL, vig: PG.vig, motos: PG.motos, auxR: PG.auxR }).replace(/</g, '\\u003c') + ';';
  var app = 'function $(id){return document.getElementById(id)}' +
    'function inDraw(){var v=$("inview");v.innerHTML=INI===-2?pgMotos():INI<0?pgResumen():pgRender(pgCur());' +
    '$("xr").className=INI===-1?"on":"";$("xm").className=INI===-2?"on":"";$("xd").value=INI>=0?INI:"";}' +
    'function inPick(i){INI=i;inDraw();window.scrollTo(0,0)}' +
    '$("xd").innerHTML="<option value=\\"\\">Ir a un distrito…</option>"+PG.distritos.map(function(c,i){return "<option value=\\""+i+"\\">"+esc(c.nombre)+"</option>"}).join("");' +
    '$("xd").onchange=function(){if(this.value!=="")inPick(+this.value)};' +
    '$("mo").onclick=function(e){if(e.target.id==="mo")closeMo()};document.addEventListener("keydown",function(e){if(e.key==="Escape")closeMo()});inDraw();';
  var js = data + '\n' + fns + '\n' + app;
  return '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Pago cuadrillas internas · ' + esc(pgSemTxt()) + '</title><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">' +
    '<style>' + css + '.xbar{position:sticky;top:0;z-index:20;background:#fff;border-bottom:1px solid var(--g2)}.xbar>div{max-width:1180px;margin:0 auto;padding:12px 32px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}.xbar img{height:28px;margin-right:auto}.xbar button,.xbar select{border:1px solid var(--g2);background:#fff;color:var(--ink);border-radius:10px;padding:8px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}.xbar button.on{background:var(--ink);border-color:var(--ink);color:#fff}@media print{.xbar{display:none}}</style></head><body>' +
    '<div class="xbar"><div><img src="' + LOGO + '" alt="QiORA Conecta"><button id="xr" onclick="inPick(-1)">Resumen</button><button id="xm" onclick="inPick(-2)">Motos · destajo</button><select id="xd"></select><button onclick="window.print()">Imprimir / PDF</button></div></div>' +
    '<div id="inview"></div><div class="mo" id="mo"><div class="mc" id="mc"></div></div><script>' + js + '<\/script></body></' + 'html>';
}
function pgDownloadCFO() { saveBlob(new Blob([pgExportCFO()], { type: 'text/html' }), 'Pago_internas_CFO_' + pgTag() + '.html'); }
document.getElementById('inDlCFO').onclick = pgDownloadCFO;
