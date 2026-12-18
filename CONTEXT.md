# CONTEXT — Avance de Contratistas (QiORA Conecta)

> Leer esto al retomar el proyecto. Última actualización: 2026-12-09.

## Qué es
Página web estática (GitHub Pages) para que la **coordinadora de contratistas** vea cómo va cada contratista en el mes bajo el **nuevo esquema "destajo con póliza"** y descargue un HTML individual por contratista para mandárselo (WhatsApp, captura).

- Repo: `github.com/gprimucci-qiora/contratistas` (público) · Pages: https://gprimucci-qiora.github.io/contratistas/
- Repo local oficial: `~/contratistas` (no en el Escritorio: la Terminal no tiene permiso para Desktop).
- Prototipo histórico: `~/Desktop/QiORA/2026/INSTALACIONES/PROYECTOS/BI Contratistas/spike-avance/` (index-v1, index-v2 = diseños descartados). La copia `BI Contratistas/avance-contratistas/` quedó desactualizada; usar `~/contratistas`.
- Push: lo hace Giacomo desde Terminal (`cd ~/contratistas` → `git push`, user `gprimucci-qiora`, password = token). No hay token guardado en la máquina.

## Principios (decididos con Giacomo)
- **Sin el archivo no hay datos.** La página no guarda nada; el Excel se lee en el navegador y no se sube a ningún lado. El link puede circular sin exponer información.
- **El HTML descargado de cada contratista lleva solo SUS datos** (resumen, técnicos, calendario). Sin Excel, sin lista ni HC de otros contratistas. Funciona offline y se ve bien en celular y computadora.
- **Narrativa de estado, no de incentivo:** "así vas / cómo vas contra tu meta". No mostrar montos de "lo que podrías ganar" (evitar que el costo a contratistas suba por sobre-motivación).
- Lenguaje muy simple: el lector final es personal operativo (muchos sin preparatoria).
- Montos siempre con asterisco: *antes de descuentos, estimados, no oficiales ni garantizados*.
- Diseño: marca QiORA (logo, verde #3f873f, negro), tipografía Plus Jakarta Sans; limpio, ordenado por importancia.

## Datos de entrada
Archivo de cálculo de bonos (ej. `Archivo de cálculo esqumea OS v7.xlsx`, `...al 11 de Octubre OS v6.xlsx`), ~25–50 MB. Hojas usadas:
- **Cierre Iguala**: `Fecha Termino`, `Usuario para pago`, `Servicio`.
- **Tecnicos**: fila de encabezado con `USUARIO FFM`, `SUCURSAL`, `NOMBRE DEL TÉCNICO`, `Contratista` ("Interno" o nombre), `Tipo` (A/B).
El contratista se cruza por "Usuario para pago" ↔ `USUARIO FFM`. Encabezados de Tecnicos se leen sin importar mayúsculas (el archivo de cálculo trae `CONTRATISTA` y `Tipo distrito`). El Cierre Iguala NO trae columna Contratista.

## Reglas de cálculo (calc.js)
- **Periodo mensual**: del día 1 al último día del mes por `Fecha Termino`. Folios de otros meses nunca cuentan, aunque la semana de bonos cruce meses. Corte = última fecha del mes presente en el archivo. Meses que no empiezan en día ≤3 se marcan "incompleto".
- Días trabajados por técnico = días distintos con ≥1 folio (validado al 100% vs hoja Resultados de sep-2026, 136 cuadrillas).
- Folios: excluyen día festivo; soporte y recolección se separan. Festivo: folios a precio (sin descuento soporte) + bono $350 si ≥3 folios (sin recolecciones).
- Asistencia contratista = floor(Σ días / HC autorizado). Productividad = floor1(Σ folios / HC / 26).
- Precio Tipo A: normal 480, piso 450, techo 520. 24 días −15, ≤23 −30. +20 por cada 0.1 arriba de 3.5 (hasta 3.8), con tope techo. Tipo B = A − 40 (410/440/480). López Mateos = A + 50 (500/530/570).
- **Fuente de verdad del precio = hoja `Resultados` del archivo de cálculo mensual** (`CONTRATISTAS/Cálculos contratistas/oct-26 Contratistas archivo cálculo.xlsx`). Validado 2026-11-09: oct-26 cuadra al peso en los 12 contratistas salvo Irapuato (ver pendientes).
- Tipo por distrito (= hoja Glosario): GLM → LM; GBA/GES/GPR/**TEP/COL** → A; resto B (`tipoDist`). Ya no se usa la columna Tipo de la hoja Tecnicos (dice B para Tepic/Colima). El precio se calcula **por contratista** (un ajuste) y se aplica por tipo de distrito de cada técnico.
- Pantallas muestran días/cuadrilla y folios/día **truncados** (entero y 1 decimal), los mismos valores que entran a la tabla de precio; antes se mostraban redondeados y no cuadraban con el precio.
- Soporte = precio − 40. Recolección = $150.
- **Pronóstico**: días hábiles = lunes–sábado del mes (octubre 2026 = 27). Cada técnico sigue su ritmo: días_proy = d + (d/días_pasados)·días_restantes (tope total del mes); folios/día trabajado constante.
- Grupos técnico: **Debajo de la meta** (máx posible < 25 días), **Cerca de la meta**, **En meta** (≥24.5 días proy y ≥3.5 folios/día sobre 26).
- **Marco Anaya = 4 contratistas por distrito** (2026-11-09, igual que la hoja Resultados; reemplaza la decisión del 02-nov de un solo contratista): `MA_TEP` Tepic HC 21, `MA_COL` Colima HC 9, `MA_GDL` Guadalajara (GES/GPR/GBA/GLM) HC 4, `MA_LON` León HC 14. Se asigna por nombre MARCO ANAYA + distrito de la sucursal (`matchC(nombre, dist)`). Cada uno tiene su propio ajuste de asistencia/productividad.
- **En pantalla Marco Anaya aparece como UN contratista** (`grupo: 'MA'` en CONTRATISTAS; `agrupar()` en calc.js): suma HC, cuadrillas, folios y montos; precio = promedio ponderado por folios; `partes` trae cada distrito con su HC, días, folios/día, ajustes y precio. Resumen: fila Marco Anaya + sub-filas por distrito. Vista contratista: tarjeta de precio por distrito + bloque **Por distrito** (también en el HTML descargado). HC y precio base se capturan por distrito (MA_TEP, MA_COL, MA_GDL, MA_LON).
- **Mes cerrado** = no quedan días hábiles después del corte (`cerrado`): se ocultan folios/costos estimados y solo se muestran los realizados.
- Festivos 2026 en `FESTIVOS`.

## HC autorizado
- Vive en **`hc.json`** (`{"2026-09": {"OMAR":17,...}, ...}`). Herencia por contratista: mes sin valor usa el último mes anterior definido.
- Valores sep-26 = oct-26: OMAR 17, CARLOS 13, MGG 11, ESM 10, ELI 10, ORT 8, MIG 5, JPV 4, MA_TEP 21, MA_COL 9, MA_GDL 4, MA_LON 14 (OMAR oct estaba en 18 y se regresó a 17 como el Excel).
- Pantalla **"HC autorizado"**: matriz sep-26…dic-27 editable; recalcula al instante; cambios en localStorage ("sin publicar"); botón **Publicar en GitHub** (PUT a contents API con token del usuario, opcionalmente recordado en ese navegador); descargar / descartar.
- En `file://` no puede leer hc.json → usa los valores embebidos en `calc.js` (`HC_MES`), mantenerlos sincronizados.
- Nombres: `CONTRATISTAS` en calc.js con regex, porque cada archivo los escribe distinto (p.ej. "CARLOS MARTINEZ PALACI" vs "...PALACIO / ALEJANDRO DEL VALLE"). **Agustín Valencia Casillas + Juan Pablo Valencia se agrupan como "Grupo Onwars" (HC 4)** — pendiente confirmar con Giacomo.

## Precio base por distrito
- Vive en **`precios.json`** (`{"2026-10": {"MA|TEP": 480}}`, llave = id contratista | código de distrito). Herencia igual que HC: mes vacío usa el último mes anterior capturado.
- Reemplaza el precio normal de tabla de ese distrito (A 480 / B 440 / LM 530); los ajustes de asistencia y productividad del contratista se suman encima (precio = base + (precioA − 480)). Soporte = precio − 40.
- Pantalla **"$ Precio base por distrito"**: matriz contratista·distrito × mes (filas según el archivo cargado), cambios en localStorage (`pbLocal`), publicar a GitHub igual que HC.
- Si un contratista tiene precio especial, su "precio por folio" es el promedio ponderado por folios y la tabla por sucursal marca "especial" (también en el HTML descargado).

## Estado de cuenta (pestaña 2, `estado.js`)
- La página tiene dos pestañas arriba: **Avance de póliza** (archivo de bonos) y **Estado de cuenta** (cierre del mes).
- **Solo visualiza, no recalcula** (decisión de Giacomo 2026-11-11): el Excel `COMISIONES CONTRATISTA <MES> CIERRE` trae ajustes manuales, así que los montos se muestran tal cual.
- De cada hoja se lee: (1) la **tabla por distrito** a la derecha del resumen (empieza en "Ingreso Bruto"; encabezados de distrito en la fila de arriba; conceptos como rally, pendientes, prontos pagos, material, arrendamiento; "Total de descuento y ADD", Subtotal, IVA y retenciones, Total; se omite "Pago promedio por OS"); (2) la tabla de cuadrillas del nuevo esquema (`Usuario para pago`, `Precio base`…) para precio por folio y detalle por cuadrilla.
- Hojas con el mismo nombre de contratista se juntan (Marco Anaya: la hoja GDL trae la tabla de todos sus distritos; Tepic/Colima/León aportan cuadrillas). Hoja sin tabla por distrito y no cubierta por otra: usa su resumen de la izquierda. Columnas y conceptos en cero se ocultan.
- Hojas sin tabla por distrito ni cuadrillas nuevas (formato estrellas) se omiten y se listan. JP Valencia entra solo con tabla por distrito.
- Revisiones internas (solo en pantalla, etiqueta "revisar"): ingreso + conceptos ≠ subtotal, subtotal + IVA ≠ total, suma de cuadrillas ≠ ingreso bruto. Oct-26: Agustín Valencia (rally 3,250 no sumado; cuadrillas 204,340 vs ingreso 141,490).
- Nombres de técnicos: del archivo de bonos si se cargó en la misma sesión; si no, usuario FFM.
- Se pueden subir varios archivos a la vez o ir agregando ("+ Agregar otro archivo"); todos los contratistas quedan en el sidebar. Si un contratista viene en dos archivos, gana el último cargado.
- Descargas: HTML por contratista (`Estado_de_cuenta_<nombre>_<YYYY-MM>.html`, imprimible) y .zip.

## Cuadrillas internas (pestaña 3, `interno.js`)
- Decidido 2026-11-19: mismo archivo de bonos que Avance (técnicos con Contratista = "Interno"), **una ficha por distrito**, **solo productividad, sin montos**, en este mismo sitio.
- El lector del archivo ya no descarta los Internos; `Calc.compute`, HC, precios y activos los siguen filtrando (avance de contratistas sin cambios, verificado oct-26).
- Distrito desde la sucursal `CTA-TPI-<TIPO>-<COD> <NOMBRE>`: INT → código (GBA…); otros tipos → `TIPO-COD` (ej. `MLT-GDL` · MLT Guadalajara).
- Técnicos con el mismo nombre en un distrito = una cuadrilla (se juntan sus usuarios y días).
- Métricas por distrito sobre los técnicos que trabajaron (no hay HC autorizado interno): días/técnico y folios al día proyectados, metas 25 y 3.5, semáforo r/a/g con las mismas reglas que contratistas.
- Vistas: Resumen por distrito, ficha por distrito (metas, tabla por técnico, equipo en semáforo, calendario por técnico). Descarga HTML por distrito y zip.
- **Preview de pago** (2026-11-27): interruptor Productividad / Preview de pago en el sidebar. Muestra el **bono semanal** de cada cuadrilla interna para que el distrital lo coteje y dé visto bueno. **No recalcula**: lee tal cual las hojas `Detalle de servicios` (asistencias, órdenes, bono base, adicional, descuento, bono total por semana; columnas por encabezado de la fila de grupos), `Motos` (monto a pagar) y `Auxiliares` (monto ganado para auxiliar, asignado al distrito del técnico). Semanas = las del archivo con inicio ≤ corte; la semana que termina después del corte se muestra en gris y no entra al total. Cuadrillas con mismo nombre en el distrito se juntan. Filtra Contratista = Interno.
  - HTML por distrito `Pago_internas_<distrito>_sem44-47.html` / zip `Pago_cuadrillas_internas_sem44-47.zip`: total por semana, tabla por cuadrilla ordenada de menor a mayor bono total (columnas Skill = tipo de cuadrilla y Coordinador, de Detalle de servicios; bono + días/órdenes por semana), detalle por semana al clic, auxiliares, reglas y montos. Sin bloque de visto bueno ni casillas Revisar (Giacomo lo quitó 2026-11-27): el distrital avisa por fuera.
  - **Selector de semanas** (desde / hasta) en el sidebar; por default todas las semanas cerradas. Totales, tabla y descargas usan solo las semanas elegidas (archivo `..._sem47.html` si es una).
  - **Reglas y montos** por distrito, leídos del archivo: hoja `Supuestos` (fila de la sucursal: metas base/media/alta, bono base/medio/alto, OS adicional, factor empresarial, descuento por inasistencia; "vigente desde"), tramos y tope de `Motos`, bono/tope de `Auxiliares`. Órdenes "para la meta" = residenciales + mantenimiento + empresariales × factor (igual que la fórmula de Detalle).
  - **Drill down de folios** (2026-11-27): clic en la celda de una semana (tabla) o en la semana dentro del detalle de la cuadrilla → lista de folios de esa semana (día, OS, OT, Tipo, SubTipo, "cuenta como": Residencial / Mantenimiento (Mantenimiento mayor, Mantenimiento) / Empresarial ×factor (Soporte empresarial, Instalacion empresarial), igual que BV/CB/CH de Detalle). El lector guarda `DATA.fol[usuario]` solo para Internos. Validado: folios y órdenes "para la meta" cuadran en las 3,017 semanas-cuadrilla del 22-nov. Va incluido en el HTML descargado (León sem47 ≈ 360 KB).
  - **Corrección 2026-11-30** (Giacomo): (1) Motos/Moto Reco se pagan SOLO a destajo (hoja Motos); su bono por OS de Detalle se ignora (Resultados también lo excluye; eran $199,800 de más en sem 44–47). (2) El descuento por inasistencia se calcula siempre por regla de Supuestos (≤4 días 100 %, 5 días 50 %) sobre base + adicional, porque en el Excel hay celdas DL..DP capturadas a mano en 0 (9 semanas al 22-nov: AGST0181, OTET0108, LEOT0457, GDLT1518, MERT0230, TGZT0340, VERT0170 ×2, XALT0153). (3) Giacomo confirmó que el destajo de motos también lleva el descuento por inasistencia (días con folios en la semana, misma regla); en el Excel no lo traía (desde el archivo del 29-nov la hoja Motos ya lo trae; ver 2026-12-07). Total sem 44–47 al 22-nov: $3,675,995 = OS 3,616,050 + Motos 52,145 (56,090 − 3,945 de descuento) + Aux 7,800.
  - Hallazgo en el Excel: en `Auxiliares` la semana 1 (col I) busca la columna CV (semana 3) en vez de CT; el preview lo muestra tal cual.

## Pantallas
1. **Carga**: arrastrar Excel. Lectura en Web Worker embebido (blob) con fallback al hilo principal; ~6 s para 52 MB.
2. **Resumen del mes** (landing): costo estimado del mes, costo a la fecha, precio promedio ponderado, días/cuadrilla, folios/día, folios vs póliza, tabla por contratista con totales.
3. **Contratista**: encabezado (HC, trabajando X de HC, tipo, días restantes) · "Así vas" (cobrado a la fecha; estimado al cierre secundario) · precio por folio con ajustes · "Cómo vas contra tu meta" (cuadrillas, días, folios) · su equipo en 3 columnas · pop-up por técnico (KPIs, folios por tipo, calendario diario) · pop-up Reglas (póliza, ajustes, tabla A/B/LM con casilla actual, soporte/reco/festivo, vigencia 3 meses).
4. **HC autorizado**: matriz editable.
   Resumen incluye: folios realizados MTD (y estimados si el mes no ha cerrado), **Alertas** (cuadrillas vs HC: vacantes y exceso; técnicos sin actividad ≥3 días hábiles seguidos sin folios al corte; productividad muy alta ≥6 folios por día trabajado — umbrales en `ALERTA` de index.html) y **Ranking** top 10 mejores / peores técnicos de todos los contratistas por folios al día sobre 26 (`prodT`). Clic en un técnico abre su detalle.
   Contratista con 2+ sucursales: bloque **Por sucursal** (filtro por sucursal + tabla tipo dinámica sucursal → técnicos con días, folios, folios/día, monto a la fecha y estimado). El filtro también acota "Su equipo". Las vacantes solo se muestran en "Todas". Funciona igual en el HTML descargado.
Descargas: "Descargar este contratista" (HTML) y "Descargar todos (.zip)" (JSZip).

## Archivos
- `index.html` — UI, lector Excel embebido (`#wsrc`), vistas, exportación.
- `estado.js` — pestaña Estado de cuenta (lector del Excel de comisiones, vista y exportación).
- `interno.js` — pestaña Cuadrillas internas (cálculo de productividad por distrito, vista y exportación).
- `calc.js` — motor de cálculo, CONTRATISTAS, HC_MES por defecto, FESTIVOS.
- `hc.json` — HC autorizado por mes (fuente en Pages).
- CDNs: SheetJS 0.18.5, JSZip 3.10.1 (cdnjs), Google Fonts.

## Pendientes / preguntas abiertas
- **Irapuato**: no está en Glosario del Excel → la hoja Resultados lo paga como A ($450) aunque es B ($410). La herramienta lo deja B. Diferencia oct-26: $7,400 (María Gpe González). Confirmar con Giacomo.
- Asistencia de Miguel Esquivel (28 vs 29) y Colima MA (25 vs 26) difieren del Excel porque el Excel usa la hoja Detalle de servicios; no cambia el precio en oct-26.
- HC sep-26 de MA se puso igual que oct-26 (el Excel de sep no los incluía).
- Confirmar agrupación Agustín Valencia + JP Valencia (HC 4).
- Omar (18 de 17) y Esmeralda (11 de 10) traen más cuadrillas que HC en octubre: ¿correcto o cambió el HC?
- Octubre tiene 27 días hábiles lun–sáb; productividad se mide sobre 26. Confirmar criterio.
- Pronóstico: ritmo de todo el mes vs más peso a última semana (no decidido; hoy = todo el mes).
- Logo en alta resolución/SVG (hoy recorte de PNG de la hoja de marca).
- Hallazgos del Excel de cálculo de sep-2026 (columna "Real" desalineada en Glosario, recolecciones en festivo no pagadas, fila Total hasta 162, flotantes sin ROUND) — ver memoria del proyecto.

### 2026-12-01 · Resultados general y Motos (tab interno, Preview de pago)
- "Pago por distrito" abre con **Resultados general** (réplica de la hoja "Resultados General"): selector de semana, KPIs, gráfica (barras = bono pagado con % de cobertura; línea = costo por folio) y tabla por distrito. Sin contratistas y sin motos; activas = folios > 0; productividad = folios ÷ activas ÷ 6.
- Nueva vista **Motos · destajo**: tal cual la hoja Motos (usuario, técnico, distrito y tipo de la propia hoja; folios y monto por semana; tramos y tope), más el descuento por faltas y lo que se paga. Al dar clic en los folios se abre el drilldown. Se ignora la fila "Insertar arriba" (totales).
- **Bono base calculado como la hoja Resultados (fuente correcta según Giacomo):** si mantenimientos de la semana ≥ "Min. Mantenimiento" de Supuestos, la meta alta baja a 24 (24 está fijo en la fórmula del Excel; `PG_MANT_ALTA`). Las sucursales sin esa regla traen 10,000 en Supuestos. Detalle de servicios NO aplica esta regla, por eso ya no se toma su bono base. El adicional sigue igual (órdenes totales − meta alta original).
- Validado con el archivo del 29-nov (versión de las 14:53), semana 47: $856,450, igual que Resultados General; motos $14,325 / 769 folios. Único caso de la regla en sem 44–47: MEGE3GDLT1445 (GES), que cobra $2,500 en lugar de $1,000. GPR difiere solo en activas y folios (el Excel cuenta una fila "Moto" con 15 folios).
- 2026-12-01 (2): tabla de Resultados general compacta (sin scroll) y gráfica "Tendencia por semana" estilo DASHBOARD de Bonos General.xlsx: pilar = bono pagado por semana; líneas por métrica (activas, cobertura, folios, productividad, bono promedio, costo por folio), cada una en su franja con su escala; chips para prender/apagar y filtro por distrito. "Alcance promedio" del DASHBOARD no está replicado.
- 2026-12-01 (3): botón "HTML completo (CFO)" en Preview de pago → `Pago_internas_CFO_<sem>.html` (un archivo, ~7.7 MB con sem 44–48): barra superior con Resumen / Motos / selector de distrito; incluye Resultados general, tendencia, todas las cuadrillas y drill downs. `pgExportCFO()` en interno.js; si se agregan funciones usadas por estas vistas, sumarlas a su lista `fns`.

## Desglose por distrito para gerentes = solo folios (dic 2026)
- "Folios de este distrito (gerente)" / "Folios de todos los distritos (.zip)" en Preview de pago ya NO llevan montos, logo ni la marca: `pgExport(c)` usa `pgFolData(c)` (datos saneados: días, res, man, emp, empF, ordM, ord, motoFol y folios; sin tot/metas/bonos/reglas) + `pgRenderF` / `pgTecF`. Los gerentes calculan sus montos.
- Worker Detalle: semana trae además idx 9 = residenciales, idx 10 = empresariales con factor; emp crudo = round(empF / fe) (cuadra con OS totales en 3,641 de 3,641).
- Motos: se muestra motoFol (hoja Motos) en lugar de ord, no se suman (son los mismos folios).
- `pgFol` es compartido: la tarjeta de la derecha sale de `pgFolK` (bono, app/CFO) o `pgFolKF` (días, se inyecta como pgFolK en el export de gerentes). `window.PGF` cambia el botón de regreso a `pgTecF`.
- El HTML del CFO sigue con montos y logo.
- 2026-12-01 (4): tabla por cuadrilla con columnas por semana (Resid. · Mtto. · Empr. · Asist. · Nivel) y al final Folios totales y Folios con empresariales (res + man + emp × factor, redondeado hacia abajo). Sin nota al pie, sin botón de imprimir y sin la nota del drill down.
- Nivel por semana (`o.niv`, mismo cálculo que el bono base, con la regla de mantenimiento): No llegó / Nivel 1 (base) / 2 (media) / 3 (alta). No considera faltas (≤4 días = 100 % de descuento): pendiente si se marca "sin pago por faltas".
- Arriba, "Resumen operativo · Semana N" (`pgResNiv`) por semana cerrada, en dos tablas: **cuadrillas** (activas X de Y, llegaron / no llegaron, folios, folios con empresariales; filas Nivel 3/2/1, No llegó, Sin folios con cuadrillas, %, folios, folios con empresariales, folios y días por cuadrilla) y **Motos · pago por folio** (motos activas, con precio, no llegaron, folios; filas Precio N de mayor a menor, No llegó, Sin folios). Cada % es sobre su propio total. Las tarjetas "Folios por semana" solo salen con 2+ semanas.
- Motos (cuadrilla con alguna semana `esM`; `esM` = tipo Moto y está en la hoja Motos): en Nivel se muestra el **tramo** alcanzado de la hoja Motos (`pgTramo`; se muestra como "Precio 1..n" = tramos con pago; tramo sin pago = No llegó), sin el $ por folio. Las motos (tipo Moto/Moto Reco) van en su propia tabla "Motos · pago por folio" (folios, asistencia y precio por semana); Tramos en el archivo del 29-nov: 0–29 sin pago, 30–39 $30, 40–49 $35, 50–59 $40; tope $2,100/semana. El tramo se calcula con motoFol (o ord si la hoja Motos no trae monto).
- Tabla ordenable (clic en encabezado, `PGS`/`pgSortF`); default apellidos A→Z (`pgApe`: dos últimas palabras del nombre). Texto A→Z, números de mayor a menor; segundo clic invierte.
- En el Excel, varias cuadrillas traen Coordinador = 0 en Detalle de servicios (CBA, VRZ, PUE); se muestran con "—". El nombre del coordinador se parte en dos líneas para no encimarse con la semana.
- Descarga: `Folios_<distrito>_sem<NN>.html`; sin logo, sin montos, sin botón de imprimir.

### 2026-12-07 · Cuadre con Resultados General del 29-nov (sem 48)
- La hoja Motos (desde 29-nov) trae Folios a pagar · Asistencias · Subtotal · Descuentos · Monto a pagar, y el Excel ya aplica el descuento por faltas (validado: 0 diferencias vs la regla en sem 44–48). Con columna Descuentos el lector toma Subtotal como monto y asistencias/descuento tal cual del Excel; sin ella (archivos viejos), Monto a pagar + descuento por regla. El KPI Motos de Resultados general es neto de descuentos (sem 48: $11,365).
- Una cuadrilla es moto solo si su tipo dice Moto **y** está en la hoja Motos. Caso: MEGE3GDLT2331 (GPR) trae tipo "Moto  " en Detalle, no está en Motos, y el Excel le paga bono por OS ($2,600, 26 folios); ahora la herramienta hace lo mismo.
- Resultados general sem 48 esperado tras el arreglo (igual que la hoja Resultados General): 704 activas, 458 cobraron, bono $895,500, motos $11,365, 14,355 folios. Falta que Giacomo lo confirme en la página.

### Pendientes (dic 2026)
- Confirmar si MEGE3GDLT2331 es error de captura en el Excel (tipo "Moto  " con póliza Planta Interna): si sí es moto, el Excel le paga un bono por OS que no le toca.
- Nivel en el HTML de gerentes no considera faltas (≤4 días = 100 % de descuento): ¿marcar "Nivel N · sin pago por faltas"?
- Coordinadores en 0 en Detalle de servicios (avisar a quien arma el Excel).

### 2026-12-09 · Cuadre de folios noviembre y cambios de usuario
- Diferencia 10,510 (herramienta) vs 10,883 (Resultados nov): 7 técnicos estaban como "Interno" en la hoja Tecnicos del archivo de bonos y con contratista en el de cálculo (373 folios). Giacomo corrigió la hoja Tecnicos.
- **Carlos Martínez cambió de nombre de contratista a "YESENIA GUZMAN / ALEJANDRO DEL VALLE"**: mismo id `CARLOS` (HC y precios se conservan), se muestra como Yesenia Guzmán / Alejandro del Valle.
- **Técnico con dos usuarios FFM en el mes = una sola cuadrilla** (`nomKey`: mismo nombre sin importar orden/acentos + contratista + distrito). Días = unión de fechas; se muestra el usuario más reciente y `t.usuarios` trae todos (usuario, folios, desde–hasta). Bloque "Cambio de usuario en el mes" bajo Alertas y popup del técnico con `viejo → nuevo`. Caso nov: Tepic MEGM4TEPT0101→MEGE3TEPT0206 (Cervantes) y MEGM4TEPT0100→MEGE3TEPT0205 (Flores) el 2-nov. El Excel los paga como 2 filas; los folios no cambian.
- Verificado con el archivo de cálculo nov: 10,883 folios, HC 132, 9 contratistas.
- Montos nov aún difieren del Excel (ELI, Yesenia, MA, MGG-Irapuato): pendiente revisar (asistencias del Excel vienen de Detalle de servicios).
- **Arreglo 2026-12-09 (días con domingos):** `dProj` estaba topado a los días hábiles lun–sáb del mes (nov = 25); las cuadrillas que trabajan domingos (26–27 días) perdían días y bajaba la asistencia del contratista. Ahora dProj = días trabajados + proyección. Con eso nov cuadra al peso con Resultados en 11 de 12 contratistas; solo queda Irapuato ($8,360, Excel lo paga como A).
- Festivo 16-nov validado vs Resultados: 375 folios, 83 bonos de $350, días trabajados iguales en todas las cuadrillas; las recolecciones del festivo SÍ se pagan a $150 (Giacomo 2026-12-09; `festReco`, no cuentan para bono ni productividad). El Excel no las paga (nov: 4 = $600: GDLT1941 Omar, GDLT2313 Esmeralda, TEPT0177 MA Tepic, VERT0685 Ortiz) → hay que corregir el Excel.
- **PENDIENTE (Giacomo 2026-12-09): los folios del día festivo SÍ deben sumar para la productividad mensual** (hoy se excluyen, igual que el Excel). Se siguen pagando como festivo (precio sin descuento de soporte + bono $350 si ≥3). Al cambiarlo, en nov-26 suben de escalón Omar (3.7→3.8), Yesenia y Esmeralda (3.5→3.6): ≈ +$44k vs hoy. Hay que corregir también el Excel (hoja Resultados: Productividad = Folios total ÷ 26 sin la col. Día Festivo). Confirmar con Giacomo: ¿cuentan también en "Folios realizados" y póliza? ¿y las recolecciones del festivo?
- **HTML completo (CFO) en Avance de póliza** (2026-12-09): botón en el sidebar → `Contratistas_CFO_<YYYY-MM>_al<DD>.html` (~1.2 MB nov-26). Sidebar con Resumen + todos los contratistas; resumen, alertas, ranking, cambio de usuario, detalle por contratista/sucursal/distrito, popup de técnico y reglas. `buildExportCFO()`; si se agregan funciones a esas vistas, sumarlas a su lista `fns`.
- **Folios por técnico**: el lector ya guarda `DATA.fol[usuario]` para todos (no solo internos); `addFolios()` en `run()` pone `t.folios` (mes, todos sus usuarios). El popup del técnico tiene "Ver los N folios del mes" (día, OS, OT, Tipo, SubTipo, se paga como, monto; + bono festivo). Validado: suma folio a folio = monto del técnico en las 131 cuadrillas de nov. También sale en el HTML individual del contratista.
- **Solo el editor cambia HC / precios base / activos** (2026-12-09): `EDITOR` se activa solo si el token de GitHub guardado (o el que se captura en "Entrar como editor") tiene `permissions.push` en el repo (`checkEditor`, GET /repos/...). Sin eso las 3 pantallas salen en solo lectura (`roView`: inputs disabled, barra "Solo lectura" + botón Entrar como editor; activos conserva Descargar PDF), `editHC/PB/Act` no hacen nada y los cambios locales (localStorage) no se aplican si no hay token. Es una página estática: alguien con conocimientos podría cambiar valores en SU navegador, pero no publicarlos.

### 2026-12-18 · Regla de antigüedad: "En crecimiento" (archivo v15, 13-dic)
- **Regla (hoja Supuestos, bloque "Ajuste meta base técnicos nuevos"; confirmada contra las fórmulas de Resultados General):** técnico con **menos de 12 semanas** → Meta Base = `MAX(meta base del distrito − 2, 18)`. Meta media y alta no cambian. Antigüedad = `INT((inicio de la semana − Fecha Activacion) / 7)` (hoja Tecnicos, columna "Fecha Activacion"; si está vacía NO es nuevo; activación a mitad de semana cuenta como nuevo).
- Código: el lector guarda `Fecha Activacion` en `DATA.tec[u].activ` (index.html, worker) y lee el bloque de Supuestos en `reglas.nuevo` (`leerReglas`). `pgCrec` (interno.js) calcula la meta base ajustada por técnico y por semana; `pgCompute` la usa para el bono base y el nivel. Etiqueta "En crecimiento" (`pgCrTag`, `pgCrTxt`) en tablas, detalle del técnico y HTML de distritales.
- Cuadre con el v15 (sem 49): bono base, meta base y total pagado/cuadrillas con bono coinciden con Resultados General para todos los técnicos nuevos. Sin la regla cambiaba el nivel de 2 técnicos.
- Si el Excel trae Supuestos sin ese bloque, la regla no se aplica (no hay etiqueta).
