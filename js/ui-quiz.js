/* Interfaz del quiz.
 *
 * Qué se pregunta y con qué opciones lo decide js/quiz.js; aquí sólo se pinta
 * y se recoge la respuesta. Tres pantallas: la portada (nivel y tipos de
 * ejercicio), la ronda y el resumen.
 *
 * Pensada para tinta electrónica como el resto: nada se anima, lo acertado y
 * lo fallado se distingue por la forma (borde grueso con ✓, borde de trazos
 * con ✗ y texto tachado) y no sólo por el color, y el botón de seguir aparece
 * justo debajo de las opciones para no tener que ir a buscarlo. */
window.UIQuiz = (function () {
  'use strict';

  var $ = function (sel) { return document.querySelector(sel); };
  var crear = function (e, c, t) { return window.Ficha.crear(e, c, t); };

  var el = {};
  var ronda = null;       // { preguntas, i, aciertos, primeras, falladas, reforzadas, tipo }
  var cuantas = 10;

  function guardarOpcion(clave, valor) {
    try { localStorage.setItem('leerchino.' + clave, valor); } catch (e) { /* bloqueado */ }
  }
  function leerOpcion(clave) {
    try { return localStorage.getItem('leerchino.' + clave); } catch (e) { return null; }
  }
  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  function mostrar(cual) {
    el.portada.classList.toggle('oculta', cual !== 'portada');
    el.juego.classList.toggle('oculta', cual !== 'juego');
    el.fin.classList.toggle('oculta', cual !== 'fin');
  }

  function boton(texto, clase, alPulsar) {
    var b = crear('button', clase || 'boton', texto);
    b.type = 'button';
    b.addEventListener('click', alPulsar);
    return b;
  }

  function nombreTipo(id) {
    for (var i = 0; i < window.Quiz.TIPOS.length; i++) {
      if (window.Quiz.TIPOS[i].id === id) return window.Quiz.TIPOS[i].nombre;
    }
    return id;
  }

  /* ------------------------------- portada ------------------------------- */

  function pintarPortada() {
    var est = window.Quiz.estado();
    el.nivel.textContent = '';
    el.tipos.textContent = '';

    if (est.nivel.numero < 1) {
      var vacio = crear('div', 'quiz-vacio');
      vacio.appendChild(crear('p', '',
        'El quiz se hace con las palabras que ya sabes, así que primero hay que aprender unas ' +
        'pocas en las tarjetas. Hace falta acertar al menos ' + window.Quiz.NIVELES[0].minimo +
        ' palabras; ahora llevas ' + est.conocidas + '.'));
      vacio.appendChild(boton('Ir a las tarjetas', 'boton boton-grande', irATarjetas));
      el.nivel.appendChild(vacio);
      return;
    }

    var caja = crear('div', 'quiz-nivel-caja');
    var cab = crear('div', 'quiz-nivel-cab');
    cab.appendChild(crear('span', 'quiz-nivel-num', 'Nivel ' + est.nivel.numero + ' de ' + est.maximo));
    cab.appendChild(crear('span', 'quiz-nivel-nombre', est.nivel.nombre));
    caja.appendChild(cab);
    caja.appendChild(crear('p', 'quiz-nivel-texto',
      'Conoces ' + plural(est.conocidas, 'palabra', 'palabras') +
      (est.vistas > est.conocidas ? ' (de ' + est.vistas + ' empezadas)' : '') + '. ' +
      'Las preguntas salen sólo de ellas, y más de las que tienes flojas.'));

    if (est.siguiente) {
      var hechas = est.conocidas - est.nivel.minimo;
      var tramo = est.siguiente.minimo - est.nivel.minimo;
      var barra = crear('div', 'quiz-barra');
      var relleno = crear('div', 'quiz-barra-relleno');
      relleno.style.width = Math.max(2, Math.min(100, Math.round(100 * hechas / tramo))) + '%';
      barra.appendChild(relleno);
      caja.appendChild(barra);
      caja.appendChild(crear('p', 'quiz-nivel-sig',
        'Te faltan ' + plural(est.siguiente.faltan, 'palabra', 'palabras') + ' para el nivel ' +
        est.siguiente.numero + ' (' + est.siguiente.nombre + '): ' +
        (est.siguiente.abre.length ? 'abre «' + est.siguiente.abre.join('» y «') + '», y ' : '') +
        'las frases se alargan, las ayudas bajo lo que ya sabes se quitan y las opciones falsas se parecen más a la buena.'));
    } else {
      caja.appendChild(crear('p', 'quiz-nivel-sig', 'Es el nivel más alto: todo abierto y sin ayudas bajo lo que ya sabes.'));
    }
    if (est.rondas.length) {
      caja.appendChild(crear('p', 'quiz-historial', 'Últimas rondas: ' +
        est.rondas.slice(-6).reverse().map(function (r) { return r[1] + '/' + r[2]; }).join(' · ')));
    }
    el.nivel.appendChild(caja);

    var acciones = crear('div', 'acciones-tarjeta quiz-empezar');
    acciones.appendChild(boton('Empezar ronda', 'boton boton-grande', function () { empezar(null); }));
    el.nivel.appendChild(acciones);

    el.tipos.appendChild(crear('h3', 'quiz-tipos-titulo', 'O sólo un tipo de ejercicio'));
    est.tipos.forEach(function (t) {
      var fila = crear('div', 'quiz-tipo' + (t.abierto ? '' : ' quiz-tipo-cerrado'));
      var texto = crear('div', 'quiz-tipo-texto');
      texto.appendChild(crear('div', 'quiz-tipo-nombre', t.nombre));
      texto.appendChild(crear('div', 'quiz-tipo-desc', t.descripcion));
      var hechas = t.aciertos + t.fallos;
      texto.appendChild(crear('div', 'quiz-tipo-cuenta', !t.abierto
        ? 'Se abre en el nivel ' + t.nivel + '.'
        : hechas ? Math.round(100 * t.aciertos / hechas) + ' % de aciertos en ' + plural(hechas, 'pregunta', 'preguntas') + '.'
                 : 'Aún no lo has probado.'));
      fila.appendChild(texto);
      if (t.abierto) fila.appendChild(boton('Practicar', 'boton-plano', function () { empezar(t.id); }));
      el.tipos.appendChild(fila);
    });
  }

  function irATarjetas() {
    var pestana = document.querySelector('.modo[data-modo="tarjetas"]');
    if (pestana) pestana.click();
  }

  /* -------------------------------- ronda -------------------------------- */

  function empezar(tipo) {
    var r = window.Quiz.ronda({ cuantas: cuantas, tipo: tipo });
    if (!r.preguntas.length) {
      el.nivel.insertBefore(crear('p', 'quiz-aviso',
        'No hay preguntas de este tipo con tu vocabulario de ahora. Prueba con otro, o con la ronda mezclada.'),
        el.nivel.firstChild);
      return;
    }
    ronda = {
      preguntas: r.preguntas, i: 0, tipo: tipo,
      primeras: r.preguntas.length, aciertos: 0, falladas: [], reforzadas: {}
    };
    el.titulo.textContent = tipo ? nombreTipo(tipo) : 'Quiz · nivel ' + r.nivel.numero;
    mostrar('juego');
    pintarPregunta();
  }

  function actual() { return ronda && ronda.preguntas[ronda.i]; }

  function pintarPregunta() {
    var q = actual();
    q.respondida = false;
    el.progreso.textContent = (ronda.i + 1) + ' de ' + ronda.preguntas.length;
    var c = el.pregunta;
    c.textContent = '';
    c.appendChild(crear('div', 'quiz-consigna', consigna(q) + (q.refuerzo ? ' · otra vez' : '')));

    var enun = crear('div', 'quiz-enunciado quiz-en-' + q.tipo);
    pintarEnunciado(q, enun);
    c.appendChild(enun);

    if (q.tipo === 'ordenar') pintarOrdenar(q, c);
    else pintarOpciones(q, c);

    el.pista.textContent = q.tipo === 'ordenar'
      ? 'Toca las piezas en orden; toca una ya puesta para quitarla.'
      : (sinRaton() ? '' : 'Teclas 1–4 para elegir, Intro para seguir.');
    if (c.getBoundingClientRect().top < 0) el.juego.scrollIntoView({ block: 'start' });
  }

  function sinRaton() {
    return !(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  }

  function consigna(q) {
    switch (q.tipo) {
      case 'significado': return '¿Qué significa?';
      case 'hanzi': return '¿Cómo se escribe?';
      case 'pinyin': return q.porTono ? '¿Con qué tono se pronuncia?' : '¿Cómo se pronuncia?';
      case 'hueco': return q.pistaTipo === 'pinyin'
        ? '¿Qué palabra falta? Pista: cómo suena.' : '¿Qué palabra falta? Pista: qué significa.';
      case 'ordenar': return 'Ordena la frase';
      case 'parecidos': return '¿Cuál es? Se parecen.';
    }
    return '';
  }

  function pintarEnunciado(q, enun) {
    var e = q.enunciado;
    if (q.tipo === 'significado' || q.tipo === 'pinyin') {
      enun.appendChild(crear('div', 'quiz-han-grande zh', e.hanzi));
    } else if (q.tipo === 'hanzi') {
      enun.appendChild(crear('div', 'quiz-es-grande', e.es));
      if (e.en) enun.appendChild(crear('div', 'quiz-en', e.en));
    } else if (q.tipo === 'parecidos') {
      enun.appendChild(crear('div', 'quiz-py-grande', e.py));
      enun.appendChild(crear('div', 'quiz-es-grande', e.es));
    } else if (q.tipo === 'hueco') {
      enun.appendChild(frase(e.frase, { pista: e.pista, pistaTipo: q.pistaTipo }));
    }
  }

  /** Una frase pieza a pieza, con la ayuda que toque debajo de cada una. */
  function frase(piezas, o) {
    o = o || {};
    var caja = crear('div', 'desglose quiz-frase');
    piezas.forEach(function (p) {
      var b = crear('div', 'dg-bloque' + (p.hueco ? ' quiz-hueco' : ''));
      if (p.hueco) {
        b.appendChild(crear('span', 'dg-han quiz-hueco-caja', o.relleno || '？'));
        b.appendChild(crear('span', o.pistaTipo === 'pinyin' ? 'dg-py quiz-pista-hueco' : 'dg-es quiz-pista-hueco', o.pista));
      } else {
        b.appendChild(crear('span', 'dg-han', p.t));
        var ayuda = o.todo ? 'todo' : p.ayuda;
        if ((ayuda === 'todo' || ayuda === 'pinyin') && p.py) b.appendChild(crear('span', 'dg-py', p.py));
        if (ayuda === 'todo' && p.es) b.appendChild(crear('span', 'dg-es', p.es));
      }
      caja.appendChild(b);
    });
    return caja;
  }

  function pintarOpciones(q, c) {
    var largas = q.opciones.some(function (o) { return !o.han && o.texto.length > 18; });
    var lista = crear('div', 'quiz-opciones' + (largas ? ' quiz-opciones-largas' : ''));
    q.opciones.forEach(function (o, i) {
      var b = crear('button', 'quiz-opcion' + (o.han ? ' quiz-opcion-han' : '') + (o.py ? ' quiz-opcion-py' : ''));
      b.type = 'button';
      b.dataset.indice = i;
      b.appendChild(crear('span', 'quiz-tecla', String(i + 1)));
      b.appendChild(crear('span', 'quiz-opcion-texto' + (o.han ? ' zh' : ''), o.texto));
      b.addEventListener('click', function () { elegir(i); });
      lista.appendChild(b);
    });
    c.appendChild(lista);
    el.opciones = lista;
  }

  function elegir(i) {
    var q = actual();
    if (!q || q.respondida || q.tipo === 'ordenar') return;
    q.respondida = true;
    var bien = window.Quiz.responder(q, i);
    Array.prototype.forEach.call(el.opciones.querySelectorAll('.quiz-opcion'), function (b, k) {
      b.disabled = true;
      if (k === q.correcta) b.classList.add('quiz-correcta');
      else if (k === i) b.classList.add('quiz-fallada');
    });
    if (q.tipo === 'hueco') {
      // El hueco se rellena con la buena, para leer la frase entera.
      var caja = el.pregunta.querySelector('.quiz-hueco-caja');
      if (caja) caja.textContent = q.palabra;
    }
    resolver(q, bien);
  }

  /* --- ordenar --- */

  function pintarOrdenar(q, c) {
    var puestas = [];
    var zona = crear('div', 'quiz-orden-respuesta');
    var piezas = crear('div', 'quiz-orden-piezas');
    var comprobar = boton('Comprobar', 'boton boton-grande', function () {
      if (q.respondida || puestas.length !== q.enunciado.piezas.length) return;
      q.respondida = true;
      var textos = puestas.map(function (k) { return q.enunciado.piezas[k].t; });
      var bien = window.Quiz.responder(q, textos);
      Array.prototype.forEach.call(c.querySelectorAll('.quiz-pieza'), function (b) { b.disabled = true; });
      zona.classList.add(bien ? 'quiz-correcta' : 'quiz-fallada');
      // Ya no quedan piezas sueltas: la caja vacía sólo empujaría lo de abajo.
      piezas.parentNode.removeChild(piezas);
      comprobar.parentNode.parentNode.removeChild(comprobar.parentNode);
      resolver(q, bien);
    });
    comprobar.disabled = true;

    function pieza(k, enZona) {
      var p = q.enunciado.piezas[k];
      var b = crear('button', 'quiz-pieza');
      b.type = 'button';
      b.appendChild(crear('span', 'dg-han', p.t));
      if ((p.ayuda === 'todo' || p.ayuda === 'pinyin') && p.py) b.appendChild(crear('span', 'dg-py', p.py));
      if (p.ayuda === 'todo' && p.es) b.appendChild(crear('span', 'dg-es', p.es));
      b.addEventListener('click', function () {
        if (q.respondida) return;
        if (enZona) puestas.splice(puestas.indexOf(k), 1);
        else puestas.push(k);
        repintar();
      });
      return b;
    }

    function repintar() {
      zona.textContent = '';
      piezas.textContent = '';
      if (!puestas.length) zona.appendChild(crear('span', 'quiz-orden-vacio', 'Tu frase va aquí'));
      puestas.forEach(function (k) { zona.appendChild(pieza(k, true)); });
      q.enunciado.piezas.forEach(function (p, k) {
        if (puestas.indexOf(k) < 0) piezas.appendChild(pieza(k, false));
      });
      comprobar.disabled = puestas.length !== q.enunciado.piezas.length;
    }

    c.appendChild(zona);
    c.appendChild(piezas);
    var acciones = crear('div', 'acciones-tarjeta');
    acciones.appendChild(comprobar);
    c.appendChild(acciones);
    q._comprobar = function () { comprobar.click(); };
    repintar();
  }

  /* --- después de responder --- */

  function resolver(q, bien) {
    if (!q.refuerzo) {
      if (bien) ronda.aciertos++;
      else ronda.falladas.push(q);
    }
    // Lo fallado vuelve al final de la ronda, preguntado de otra manera.
    if (!bien && !ronda.reforzadas[q.palabra]) {
      ronda.reforzadas[q.palabra] = true;
      var otra = window.Quiz.refuerzo(q);
      if (otra) ronda.preguntas.push(otra);
      el.progreso.textContent = (ronda.i + 1) + ' de ' + ronda.preguntas.length;
    }

    var c = el.pregunta;
    var veredicto = crear('div', 'quiz-veredicto ' + (bien ? 'quiz-veredicto-bien' : 'quiz-veredicto-mal'),
      bien ? '✓ Bien' : '✗ No era esa');
    c.appendChild(veredicto);

    var acciones = crear('div', 'acciones-tarjeta quiz-seguir');
    var ultima = ronda.i >= ronda.preguntas.length - 1;
    var seguir = boton(ultima ? 'Ver el resumen' : 'Siguiente', 'boton boton-grande', siguiente);
    acciones.appendChild(seguir);
    c.appendChild(acciones);

    c.appendChild(repaso(q));
    if (!sinRaton()) seguir.focus({ preventScroll: true });
  }

  /** Lo que conviene leer tras responder: la palabra entera y, si había frase,
   *  la frase completa con todas las ayudas. */
  function repaso(q) {
    var r = q.repaso;
    var caja = crear('div', 'quiz-repaso');
    var cab = crear('div', 'quiz-repaso-cab');
    cab.appendChild(crear('span', 'quiz-repaso-han zh', r.hanzi));
    var datos = crear('div', 'quiz-repaso-datos');
    if (r.py) datos.appendChild(crear('div', 'f-py', r.py + (r.tonos ? '  ·  ' + describirTonos(r.tonos) : '')));
    if (r.es) datos.appendChild(crear('div', 'f-es', r.es));
    if (r.en) datos.appendChild(crear('div', 'f-en', r.en));
    cab.appendChild(datos);
    caja.appendChild(cab);

    if (r.frase) {
      var sec = crear('div', 'dorso-seccion');
      sec.appendChild(crear('div', 'f-cat', 'La frase'));
      sec.appendChild(frase(r.frase, { todo: true }));
      caja.appendChild(sec);
    }
    if (r.opciones) {
      var sec2 = crear('div', 'dorso-seccion');
      sec2.appendChild(crear('div', 'f-cat', 'Las cuatro'));
      var lista = crear('div', 'compuestos');
      r.opciones.forEach(function (o) {
        var fila = crear('div', 'compuesto');
        fila.appendChild(crear('span', 'c-han', o.hanzi));
        fila.appendChild(crear('span', 'c-py', o.py || ''));
        fila.appendChild(crear('span', 'c-es', o.es || ''));
        lista.appendChild(fila);
      });
      sec2.appendChild(lista);
      caja.appendChild(sec2);
    }
    return caja;
  }

  var NOMBRES_TONO = ['', '1.º, alto y plano', '2.º, sube', '3.º, baja y sube', '4.º, cae', 'neutro'];
  function describirTonos(tonos) {
    if (tonos.length === 1) return 'tono ' + NOMBRES_TONO[tonos[0]];
    return 'tonos ' + tonos.map(function (t) { return t === 5 ? 'neutro' : t; }).join(' + ');
  }

  function siguiente() {
    if (!ronda) return;
    var q = actual();
    if (!q || !q.respondida) return;
    if (ronda.i >= ronda.preguntas.length - 1) { terminar(); return; }
    ronda.i++;
    pintarPregunta();
  }

  function terminar() {
    if (!ronda) return;
    var respondidas = ronda.preguntas.filter(function (q) { return q.respondida && !q.refuerzo; }).length;
    window.Quiz.cerrarRonda(ronda.aciertos, respondidas);
    pintarResumen(respondidas);
    mostrar('fin');
  }

  function pintarResumen(respondidas) {
    var c = el.resumen;
    c.textContent = '';
    var tipo = ronda.tipo;
    if (!respondidas) {
      c.appendChild(crear('p', 'aviso-vista', 'Ronda terminada sin responder ninguna pregunta.'));
    } else {
      c.appendChild(crear('div', 'quiz-nota', ronda.aciertos + ' de ' + respondidas + ' a la primera'));
      c.appendChild(crear('p', 'quiz-nota-texto',
        ronda.aciertos === respondidas ? 'Todas bien a la primera.'
          : 'Las falladas salen más en las próximas rondas, hasta que las aciertes.'));
    }
    if (ronda.falladas.length) {
      var sec = crear('div', 'dorso-seccion');
      sec.appendChild(crear('div', 'f-cat', 'Para repasar'));
      var lista = crear('div', 'compuestos');
      var vistas = {};
      ronda.falladas.forEach(function (q) {
        if (vistas[q.palabra]) return;
        vistas[q.palabra] = true;
        var fila = crear('div', 'compuesto');
        fila.appendChild(crear('span', 'c-han', q.repaso.hanzi));
        fila.appendChild(crear('span', 'c-py', q.repaso.py || ''));
        fila.appendChild(crear('span', 'c-es', q.repaso.es || ''));
        lista.appendChild(fila);
      });
      sec.appendChild(lista);
      c.appendChild(sec);
    }
    var acciones = crear('div', 'acciones-tarjeta');
    acciones.appendChild(boton('Otra ronda', 'boton boton-grande', function () { empezar(tipo); }));
    acciones.appendChild(boton('Volver', 'boton-plano boton-grande', irAPortada));
    c.appendChild(acciones);
    ronda = null;
  }

  function irAPortada() {
    ronda = null;
    pintarPortada();
    mostrar('portada');
  }

  /* ------------------------------- teclado ------------------------------- */

  function alPulsarTecla(e) {
    if (!ronda || el.juego.classList.contains('oculta')) return;
    var modo = $('#modo-quiz');
    if (modo && modo.classList.contains('oculta')) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    var q = actual();
    if (!q) return;
    if (!q.respondida && q.tipo !== 'ordenar' && /^[1-4]$/.test(e.key)) {
      e.preventDefault();
      elegir(+e.key - 1);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      // Intro sobre un botón ya lo pulsa el navegador: no repetirlo.
      if (e.target && e.target.tagName === 'BUTTON') return;
      e.preventDefault();
      if (q.respondida) siguiente();
      else if (q.tipo === 'ordenar' && q._comprobar) q._comprobar();
    }
  }

  /* ------------------------------- montaje ------------------------------- */

  function montar() {
    el = {
      portada: $('#quiz-portada'),
      juego: $('#quiz-juego'),
      fin: $('#quiz-fin'),
      nivel: $('#quiz-nivel'),
      tipos: $('#quiz-tipos'),
      titulo: $('#quiz-titulo'),
      progreso: $('#quiz-progreso'),
      pregunta: $('#quiz-pregunta'),
      pista: $('#quiz-pista'),
      resumen: $('#quiz-resumen')
    };
    if (!el.portada || !window.Quiz) return false;
    window.Quiz.iniciar();

    var guardada = leerOpcion('quiz.cuantas');
    if (guardada) cuantas = +guardada || 10;
    var sel = $('#op-quiz-n');
    sel.value = String(cuantas);
    sel.addEventListener('change', function () { cuantas = +this.value; guardarOpcion('quiz.cuantas', this.value); });
    $('#btn-quiz-terminar').addEventListener('click', terminar);
    document.addEventListener('keydown', alPulsarTecla);
    irAPortada();
    return true;
  }

  /** Al volver a la pestaña: si hay una ronda a medias se respeta; si no, se
   *  recalcula la portada (puede haber subido el nivel). */
  function refrescar() {
    if (ronda) return;
    pintarPortada();
    mostrar('portada');
  }

  return { montar: montar, refrescar: refrescar };
})();
