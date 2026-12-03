/* Quiz: ejercicios hechos con el vocabulario que ya estás estudiando.
 *
 * No hay un banco de preguntas fijo: cada ronda se fabrica en el momento a
 * partir de las palabras que tienes empezadas en las tarjetas, de sus frases
 * de ejemplo (que vienen desglosadas palabra a palabra) y de los datos de los
 * caracteres. Así el quiz crece contigo sin que nadie tenga que escribirlo.
 *
 * La dificultad se ajusta en dos escalas:
 *
 *   - Nivel global, por cuántas palabras conoces. Cada nivel abre tipos de
 *     ejercicio nuevos, alarga las frases, quita ayudas (el pinyin y la glosa
 *     bajo las palabras que ya sabes) y elige opciones falsas más parecidas a
 *     la buena: de la misma categoría, con el mismo sonido salvo el tono, o
 *     con la misma forma.
 *   - Cada palabra, por lo asentada que está. Una palabra recién vista sale
 *     en ejercicios de reconocer (¿qué significa?); una que ya aguanta semanas
 *     entre repasos, en los de producir (frase con hueco, tono, ordenar).
 *
 * Qué palabras salen lo decide lo flojas que están: las que tocan repaso hoy,
 * las que fallas en las tarjetas y las que fallas aquí salen más.
 *
 * Toda pregunta tiene una única respuesta posible: las opciones falsas nunca
 * comparten significado con la buena (天 «día» y 日 «día» no salen juntas), ni
 * pinyin cuando la pista es el pinyin.
 *
 * El quiz no toca la planificación de las tarjetas: lleva sus propias cuentas
 * y sólo las usa para decidir qué preguntar. Este módulo no toca el DOM. */
window.Quiz = (function () {
  'use strict';

  var CLAVE = 'leerchino.quiz';
  var azar = Math.random;

  var TIPOS = [
    { id: 'significado', nivel: 1, nombre: '¿Qué significa?',
      descripcion: 'Una palabra en chino: eliges su significado.' },
    { id: 'hanzi', nivel: 1, nombre: '¿Cómo se escribe?',
      descripcion: 'Un significado, en español y en inglés: eliges los hanzi.' },
    { id: 'pinyin', nivel: 2, nombre: '¿Cómo se pronuncia?',
      descripcion: 'Eliges el pinyin. Desde el nivel 3, las opciones sólo se distinguen por el tono.' },
    { id: 'hueco', nivel: 2, nombre: 'Frase con hueco',
      descripcion: 'A una frase le falta una palabra: eliges cuál va.' },
    { id: 'ordenar', nivel: 3, nombre: 'Ordenar la frase',
      descripcion: 'Las palabras de una frase, desordenadas: las pones en su sitio.' },
    { id: 'parecidos', nivel: 4, nombre: 'No confundir',
      descripcion: 'Caracteres que se parecen a la vista: eliges el que corresponde.' }
  ];

  /* «Conocida» = una palabra que has acertado en las tarjetas y que no has
   * vuelto a fallar desde entonces (intervalo de un día o más). */
  var NIVELES = [
    { numero: 1, minimo: 4,   nombre: 'Primeras palabras' },
    { numero: 2, minimo: 30,  nombre: 'Primeras frases' },
    { numero: 3, minimo: 80,  nombre: 'Construir frases' },
    { numero: 4, minimo: 200, nombre: 'Afinar la vista' },
    { numero: 5, minimo: 400, nombre: 'Leer de corrido' }
  ];

  /** Qué cambia con el nivel. */
  function parametros(n) {
    return {
      // Opciones falsas de la misma categoría gramatical: ya no basta con
      // descartar lo que «no pega».
      mismaCategoria: n >= 3,
      // En «¿cómo se escribe?», opciones falsas con la misma forma.
      formasParecidas: n >= 4,
      // En el pinyin, opciones que sólo cambian el tono.
      tonos: n >= 3,
      // La pista del hueco: el significado al principio, luego el sonido.
      pistaHueco: n <= 2 ? 'significado' : n === 3 ? 'mezcla' : 'pinyin',
      // Frases: largo máximo y cuántas palabras desconocidas se admiten (van
      // siempre con su pinyin y su glosa debajo).
      maxPalabras: [0, 0, 6, 8, 10, 12][n],
      desconocidas: n >= 5 ? 1 : 2,
      piezasOrdenar: [null, null, null, [3, 5], [4, 7], [5, 9]][n],
      // Ayudas bajo las palabras que ya conoces.
      ayudaConocidas: n <= 2 ? 'todo' : n === 3 ? 'pinyin' : 'nada'
    };
  }

  /* --------------------------- almacenamiento --------------------------- */

  /** { p: { palabra: [aciertos, fallos, díaÚltimoFallo] },
   *    t: { tipo: [aciertos, fallos] },
   *    s: [[día, aciertos, total], ...] } */
  var cuentas = { p: {}, t: {}, s: [] };

  function cargar() {
    cuentas = { p: {}, t: {}, s: [] };
    try {
      var crudo = localStorage.getItem(CLAVE);
      if (!crudo) return;
      var g = JSON.parse(crudo);
      if (g && typeof g === 'object') {
        cuentas.p = g.p || {};
        cuentas.t = g.t || {};
        cuentas.s = Array.isArray(g.s) ? g.s : [];
      }
    } catch (e) { /* bloqueado o corrupto: se empieza de cero */ }
  }

  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(cuentas)); }
    catch (e) { /* sin espacio o bloqueado */ }
  }

  /* ------------------------------ utilidades ---------------------------- */

  function hoy() { return window.Tarjetas.hoy(); }

  function barajar(lista) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(azar() * (i + 1));
      var x = a[i]; a[i] = a[j]; a[j] = x;
    }
    return a;
  }

  function unoDe(lista) { return lista[Math.floor(azar() * lista.length)]; }

  /** Elige con probabilidad proporcional al peso. */
  function sortear(items, peso) {
    var total = 0, pesos = items.map(function (x) {
      var p = Math.max(0, peso(x));
      total += p;
      return p;
    });
    if (!total) return null;
    var r = azar() * total;
    for (var i = 0; i < items.length; i++) {
      r -= pesos[i];
      if (r < 0) return items[i];
    }
    return items[items.length - 1];
  }

  var HAN = /[㐀-鿿豈-﫿]/;
  var PUNTUACION = /^[\s。，、？！：；“”‘’「」『』（）《》〈〉【】…—～·.,!?;:'"()\[\]\-]+$/;

  function caracteres(w) { return Array.from(w); }

  /* ----------------------------- significados --------------------------- */

  /* Las glosas de los mazos a veces explican la forma («tierra (土+也)») o
   * citan otras palabras en chino: en una opción eso delata la respuesta. Se
   * quita todo lo que lleve hanzi. */
  var LECTURA = /[āēīōūǖǎěǐǒǔǚàèìòùǜ]/;   // pinyin con tono: el español no los usa

  function limpiarSignificado(es) {
    if (!es) return '';
    // Fuera los trozos que citan otra lectura («zhòng: acertar») o palabras
    // en chino; y como mucho dos acepciones, que una opción se lee de un golpe.
    var trozos = es.split(/\s*;\s*/).filter(function (t) {
      return !LECTURA.test(t) && !HAN.test(t.replace(/\([^)]*\)|«[^»]*»/g, ''));
    }).slice(0, 2);
    var s = (trozos.length ? trozos.join('; ') : es)
      .replace(/\s*\([^)]*[㐀-鿿][^)]*\)/g, '')
      .replace(/\s*«[^»]*[㐀-鿿][^»]*»/g, '')
      .replace(/\s+/g, ' ').trim();
    if (HAN.test(s) || LECTURA.test(s)) return '';
    if (s.length > 60) {
      var corte = s.slice(0, 60).search(/[,;\/][^,;\/]*$/);
      s = corte > 15 ? s.slice(0, corte) : s.slice(0, 57) + '…';
    }
    return s;
  }

  function significadoDe(w) {
    var f = window.Tarjetas.ficha(w);
    var s = f ? limpiarSignificado(f.es) : '';
    if (s) return s;
    var e = window.Lexico.buscar(w);
    return e && e.es ? limpiarSignificado(e.es) : '';
  }

  /* El inglés sale del diccionario general, que no sabe qué lectura usa el
   * mazo: en un polifónico podría hablar de otra palabra (行 xíng «ir» frente
   * a háng «fila»). Sólo se da cuando la lectura coincide. */
  function inglesDe(w) {
    var e = window.Lexico.buscar(w);
    if (!e || !e.en) return '';
    var sil = silabasDe(w);
    var dic = e.py ? e.py.split(' / ')[0] : '';
    if (!sil || sinTono(sil.join(' ')) !== sinTono(dic) || e.py.indexOf(' / ') >= 0) return '';
    var sentidos = e.en.split(/;\s*/).filter(function (x) {
      return x && !HAN.test(x) && !/^(abbr|surname|variant|old variant|see |used in|CL:)/i.test(x) && x.length <= 40;
    });
    var en = '';
    for (var i = 0; i < sentidos.length && i < 3; i++) {
      if ((en + '; ' + sentidos[i]).length > 50 && en) break;
      en = en ? en + '; ' + sentidos[i] : sentidos[i];
    }
    return en;
  }

  /** Para explicar una opción que puede no estar en los mazos: lo que haya,
   *  aunque sea en inglés. */
  function glosaCualquiera(w) {
    var s = significadoDe(w);
    if (s) return s;
    var e = window.Lexico.buscar(w);
    if (!e || !e.en) return '';
    var en = e.en.split(/;\s*/).filter(function (x) { return x && !HAN.test(x); }).slice(0, 2).join('; ');
    return en ? en + ' (inglés)' : '';
  }

  var VACIAS = { de: 1, del: 1, la: 1, el: 1, los: 1, las: 1, un: 1, una: 1, unos: 1, unas: 1,
                 con: 1, por: 1, para: 1, que: 1, en: 1, al: 1, y: 1, o: 1, se: 1, su: 1, sus: 1,
                 a: 1, lo: 1, the: 1, to: 1, of: 1, cl: 1, pos: 1, part: 1 };

  /** Cada acepción como conjunto de palabras con contenido. */
  function acepciones(es) {
    return (es || '').toLowerCase()
      .replace(/\([^)]*\)|«[^»]*»|\[[^\]]*\]/g, ' ')
      .split(/[,;\/]| o /)
      .map(function (a) {
        return a.split(/[^a-záéíóúüñ]+/).filter(function (p) { return p.length > 1 && !VACIAS[p]; });
      })
      .filter(function (a) { return a.length; });
  }

  /** ¿Comparten alguna acepción? «cada» y «cada vez» sí; «día» y «sol / día»
   *  también. Si comparten, no pueden salir juntas como opciones. */
  function seSolapan(a, b) {
    var A = acepciones(a), B = acepciones(b);
    function dentro(x, y) { return x.every(function (p) { return y.indexOf(p) >= 0; }); }
    for (var i = 0; i < A.length; i++) {
      for (var j = 0; j < B.length; j++) {
        if (dentro(A[i], B[j]) || dentro(B[j], A[i])) return true;
      }
    }
    return false;
  }

  /* -------------------------------- pinyin ------------------------------ */

  var MARCA = ['̄', '́', '̌', '̀'];
  var NUMERO_TONO = { '̄': 1, '́': 2, '̌': 3, '̀': 4 };

  function separarTono(silaba) {
    var tono = 5;
    var base = silaba.normalize('NFD').replace(/[̄́̌̀]/g, function (m) {
      tono = NUMERO_TONO[m];
      return '';
    }).normalize('NFC').toLowerCase();
    return { base: base, tono: tono };
  }

  /** Pone la marca de tono en la vocal que toca (a/e primero, luego la o de
   *  «ou», si no la última vocal). */
  function marcar(base, tono) {
    if (tono === 5) return base;
    var i = base.search(/[ae]/);
    if (i < 0) i = base.indexOf('ou');
    if (i < 0) {
      for (var k = base.length - 1; k >= 0; k--) {
        if ('iouü'.indexOf(base[k]) >= 0) { i = k; break; }
      }
    }
    if (i < 0) return base;
    return (base.slice(0, i + 1) + MARCA[tono - 1]).normalize('NFC') + base.slice(i + 1);
  }

  function sinTono(py) {
    return (py || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '').toLowerCase();
  }

  /** Sílabas de una palabra, o null si no se puede asegurar la lectura (los
   *  polifónicos y los nombres propios no entran en el ejercicio de pinyin). */
  function silabasDe(w) {
    var n = caracteres(w).length;
    var f = window.Tarjetas.ficha(w);
    var py = f && f.py ? f.py.trim() : '';
    if (/[·\/,;]/.test(py)) return null;
    var partes = py ? py.split(/\s+/) : [];
    if (partes.length !== n) {
      var e = window.Lexico.buscar(w);
      var dic = e && e.py ? e.py.split(' / ')[0].trim() : '';
      if (e && e.py && e.py.indexOf(' / ') >= 0 && n === 1) return null;
      partes = dic ? dic.split(/\s+/) : [];
    }
    if (partes.length !== n) return null;
    if (partes.some(function (s) { return /[A-Z]/.test(s) || !/^[a-züÀ-ɏ̀-ͯ]+$/i.test(s.normalize('NFC')); })) return null;
    return partes.map(function (s) { return s.normalize('NFC'); });
  }

  /** Variantes del pinyin que sólo cambian tonos. */
  function variantesDeTono(silabas) {
    var partes = silabas.map(separarTono);
    var correcto = silabas.join(' ');
    var simples = [], dobles = [];
    partes.forEach(function (p, i) {
      if (p.tono === 5) return;
      [1, 2, 3, 4].forEach(function (t) {
        if (t === p.tono) return;
        var v = partes.map(function (q, k) { return marcar(q.base, k === i ? t : q.tono); }).join(' ');
        if (v !== correcto) simples.push(v);
      });
    });
    if (partes.length >= 2 && partes[0].tono !== 5 && partes[1].tono !== 5) {
      [1, 2, 3, 4].forEach(function (t1) {
        [1, 2, 3, 4].forEach(function (t2) {
          if (t1 === partes[0].tono || t2 === partes[1].tono) return;
          var v = partes.map(function (q, k) { return marcar(q.base, k === 0 ? t1 : k === 1 ? t2 : q.tono); }).join(' ');
          dobles.push(v);
        });
      });
    }
    var fuera = [];
    barajar(simples).concat(barajar(dobles)).forEach(function (v) {
      if (fuera.indexOf(v) < 0 && v !== correcto) fuera.push(v);
    });
    return fuera;
  }

  /* -------------------------------- frases ------------------------------ */

  var frases = null;        // [{ id, palabra, texto, piezas: [{t, py, es}], interna }]
  var porPalabra = null;    // palabra -> [índices de frases donde es una pieza]

  function prepararFrases() {
    if (frases) return;
    frases = [];
    porPalabra = {};
    window.Tarjetas.vocabulario().forEach(function (w) {
      var f = window.Tarjetas.ficha(w);
      if (!f || !f.dg || !f.dg.length) return;
      var piezas = [], interna = false;
      f.dg.forEach(function (d, i) {
        if (!d[0]) return;
        if (PUNTUACION.test(d[0])) {
          if (i < f.dg.length - 1) interna = true;
          return;
        }
        piezas.push({ t: d[0], py: d[1] || '', es: d[2] || '' });
      });
      if (piezas.length < 2) return;
      var indice = frases.length;
      frases.push({ id: w, palabra: w, texto: f.fr || piezas.map(function (p) { return p.t; }).join(''),
                    piezas: piezas, interna: interna });
      var vistos = {};
      piezas.forEach(function (p) {
        if (vistos[p.t]) return;
        vistos[p.t] = true;
        (porPalabra[p.t] = porPalabra[p.t] || []).push(indice);
      });
    });
  }

  /* ------------------------- lo que sabes ahora -------------------------- */

  function fuerzaDe(d, w) {
    var base = d.intervalo > 0 ? Math.min(1, Math.log(1 + d.intervalo) / Math.log(31)) : 0.05;
    var q = cuentas.p[w];
    if (q) {
      base += Math.min(0.15, q[0] * 0.03);
      if (q[2] && hoy() - q[2] <= 7) base -= 0.25;
    }
    return Math.max(0, Math.min(1, base));
  }

  /** Foto de lo que sabes, para fabricar una ronda. */
  function contexto() {
    var estudiadas = window.Tarjetas.estudiadas();
    var dia = hoy();
    var objetivos = [], fuerza = {}, conocidas = {}, nConocidas = 0;
    estudiadas.forEach(function (d) {
      var w = d.palabra;
      fuerza[w] = fuerzaDe(d, w);
      if (d.intervalo >= 1) { conocidas[w] = true; nConocidas++; }
      objetivos.push({ palabra: w, fuerza: fuerza[w], vence: d.vence <= dia, fallos: d.fallos });
    });
    var nivel = nivelPara(nConocidas);
    return {
      objetivos: objetivos, fuerza: fuerza, conocidas: conocidas, nConocidas: nConocidas,
      vistas: estudiadas.length, nivel: nivel, p: parametros(nivel.numero || 1)
    };
  }

  function nivelPara(n) {
    var actual = null;
    NIVELES.forEach(function (nv) { if (n >= nv.minimo) actual = nv; });
    return actual || { numero: 0, minimo: 0, nombre: 'Aún sin empezar' };
  }

  /** Una pieza de frase se da por conocida si la palabra lo es, o si lo son
   *  todos sus caracteres. */
  function piezaConocida(t, c) {
    if (c.conocidas[t]) return true;
    var cs = caracteres(t).filter(function (x) { return HAN.test(x); });
    return cs.length > 0 && cs.every(function (x) { return c.conocidas[x]; });
  }

  /** Las piezas de una frase con la ayuda que lleva cada una debajo. */
  function piezasConAyuda(frase, c, hueco) {
    return frase.piezas.map(function (p, i) {
      var conocida = piezaConocida(p.t, c);
      return {
        t: p.t, py: p.py, es: p.es, conocida: conocida, hueco: i === hueco,
        ayuda: conocida ? c.p.ayudaConocidas : 'todo'
      };
    });
  }

  function desconocidasEn(frase, c, salvo) {
    var n = 0;
    frase.piezas.forEach(function (p, i) { if (i !== salvo && !piezaConocida(p.t, c)) n++; });
    return n;
  }

  /* ---------------------------- opciones falsas -------------------------- */

  function categoria(w) {
    var e = window.Lexico.buscar(w);
    return e && e.pos ? e.pos.charAt(0) : '';
  }

  /** Formas que se parecen a la de un carácter: los «no confundir» de la
   *  fuente, los de su misma pieza de sonido y los que la llevan. */
  function formasParecidas(ch) {
    if (!window.Hanzi || caracteres(ch).length !== 1) return [];
    var fuera = [];
    function anadir(x) { if (x && x !== ch && fuera.indexOf(x) < 0) fuera.push(x); }
    window.Hanzi.parecidos(ch).forEach(anadir);
    var fi = window.Hanzi.ficha(ch);
    if (fi) {
      (fi.daSonidoA || []).forEach(function (s) { anadir(s.caracter); });
      (fi.serie || []).forEach(function (s) { anadir(s.caracter); });
      if (fi.fonetico && fi.fonetico.length === 1) anadir(fi.fonetico);
    }
    return fuera;
  }

  /**
   * Tres opciones falsas para una palabra.
   *   o.significado  significados con los que no puede solaparse
   *   o.pinyin       pinyin que no puede repetir (sin tono)
   *   o.formas       empezar por caracteres de forma parecida
   */
  function distractores(w, c, o) {
    o = o || {};
    var n = caracteres(w).length;
    var prohibidos = (o.significado || []).filter(Boolean);
    var vetoPy = o.pinyin ? sinTono(o.pinyin) : null;
    var cat = c.p.mismaCategoria ? categoria(w) : '';

    function valido(x) {
      if (!x || x === w || caracteres(x).length !== n) return false;
      if (caracteres(x).some(function (ch) { return !HAN.test(ch); })) return false;
      var sx = significadoDe(x);
      if (!sx) return false;
      for (var i = 0; i < prohibidos.length; i++) if (seSolapan(sx, prohibidos[i])) return false;
      if (vetoPy) {
        var sil = silabasDe(x);
        var pyx = sil ? sil.join(' ') : ((window.Lexico.buscar(x) || {}).py || '');
        if (sinTono(pyx) === vetoPy) return false;
      }
      return true;
    }

    var elegidos = [];
    function tomar(lista, cuantos) {
      for (var i = 0; i < lista.length && elegidos.length < cuantos; i++) {
        var x = lista[i];
        if (elegidos.indexOf(x) >= 0 || !valido(x)) continue;
        // Tampoco pueden solaparse entre sí: dos opciones falsas que
        // significan lo mismo se descartan solas.
        var sx = significadoDe(x);
        if (elegidos.some(function (y) { return seSolapan(sx, significadoDe(y)); })) continue;
        elegidos.push(x);
      }
    }

    if (o.formas) tomar(barajar(formasParecidas(w)), 2);

    var conocidas = barajar(Object.keys(c.fuerza));
    if (cat) {
      tomar(conocidas.filter(function (x) { return categoria(x) === cat; }), 3);
    }
    tomar(conocidas, 3);
    if (elegidos.length < 3) {
      // Con poco vocabulario aún: palabras frecuentes de los mazos.
      tomar(barajar(window.Tarjetas.vocabulario().slice(0, 400)), 3);
    }
    if (elegidos.length < 3 && n > 1) {
      prepararFrases();
      var piezas = [];
      for (var k = 0; k < frases.length && piezas.length < 400; k++) {
        frases[k].piezas.forEach(function (p) { if (caracteres(p.t).length === n) piezas.push(p.t); });
      }
      tomar(barajar(piezas), 3);
    }
    return elegidos.length === 3 ? elegidos : null;
  }

  /* ------------------------------ preguntas ------------------------------ */

  var contadorId = 0;

  function repasoDe(w) {
    var f = window.Tarjetas.ficha(w) || {};
    var sil = silabasDe(w);
    return { hanzi: w, py: sil ? sil.join(' ') : (f.py || ''), es: significadoDe(w), en: inglesDe(w) };
  }

  function conOpciones(base, correcta, falsas, mostrar) {
    var todas = barajar([correcta].concat(falsas));
    base.opciones = todas.map(mostrar);
    base.correcta = todas.indexOf(correcta);
    base.id = ++contadorId;
    return base;
  }

  var FABRICAS = {
    significado: function (w, c) {
      var es = significadoDe(w);
      if (!es) return null;
      var falsas = distractores(w, c, { significado: [es] });
      if (!falsas) return null;
      return conOpciones({
        tipo: 'significado', palabra: w,
        enunciado: { hanzi: w },
        repaso: repasoDe(w)
      }, w, falsas, function (x) { return { texto: significadoDe(x), hanzi: x }; });
    },

    hanzi: function (w, c) {
      var es = significadoDe(w);
      if (!es) return null;
      var falsas = distractores(w, c, { significado: [es], formas: c.p.formasParecidas });
      if (!falsas) return null;
      return conOpciones({
        tipo: 'hanzi', palabra: w,
        enunciado: { es: es, en: inglesDe(w) },
        repaso: repasoDe(w)
      }, w, falsas, function (x) { return { texto: x, han: true }; });
    },

    pinyin: function (w, c) {
      var sil = silabasDe(w);
      if (!sil) return null;
      var correcto = sil.join(' ');
      var falsas = [];
      var porTono = c.p.tonos && sil.some(function (s) { return separarTono(s).tono !== 5; });
      if (porTono) falsas = variantesDeTono(sil).slice(0, 3);
      if (falsas.length < 3) {
        // Pinyin de otras palabras con el mismo número de sílabas.
        var vistos = {};
        vistos[sinTono(correcto)] = true;
        falsas.forEach(function (f) { vistos[sinTono(f) + '|' + f] = true; });
        var otras = barajar(Object.keys(c.fuerza)).concat(barajar(window.Tarjetas.vocabulario().slice(0, 400)));
        for (var i = 0; i < otras.length && falsas.length < 3; i++) {
          if (otras[i] === w || caracteres(otras[i]).length !== sil.length) continue;
          var s = silabasDe(otras[i]);
          if (!s) continue;
          var py = s.join(' ');
          if (vistos[sinTono(py)] || falsas.indexOf(py) >= 0) continue;
          vistos[sinTono(py)] = true;
          falsas.push(py);
        }
      }
      if (falsas.length < 3) return null;
      var tonosDe = sil.map(function (s) { return separarTono(s).tono; });
      var q = conOpciones({
        tipo: 'pinyin', palabra: w, porTono: porTono,
        enunciado: { hanzi: w },
        repaso: repasoDe(w)
      }, correcto, falsas, function (x) { return { texto: x, py: true }; });
      q.repaso.tonos = tonosDe;
      return q;
    },

    hueco: function (w, c) {
      prepararFrases();
      var candidatas = (porPalabra[w] || []).map(function (i) { return frases[i]; }).filter(function (f) {
        var hueco = huecoEn(f, w);
        return f.piezas.length >= 3 && f.piezas.length <= c.p.maxPalabras &&
               desconocidasEn(f, c, hueco) <= c.p.desconocidas;
      });
      if (!candidatas.length) return null;
      // Mejor las frases con menos palabras desconocidas.
      candidatas.sort(function (a, b) {
        return desconocidasEn(a, c, huecoEn(a, w)) - desconocidasEn(b, c, huecoEn(b, w));
      });
      var frase = unoDe(candidatas.slice(0, 4));
      var hueco = huecoEn(frase, w);
      var pieza = frase.piezas[hueco];
      var modo = c.p.pistaHueco === 'mezcla' ? (azar() < 0.5 ? 'significado' : 'pinyin') : c.p.pistaHueco;
      if (modo === 'pinyin' && !pieza.py) modo = 'significado';
      var es = significadoDe(w);
      var pista = modo === 'pinyin' ? pieza.py : (pieza.es || es);
      if (!pista) return null;
      var falsas = distractores(w, c, modo === 'pinyin'
        ? { pinyin: pieza.py, significado: [] }
        : { significado: [pieza.es, es] });
      if (!falsas) return null;
      return conOpciones({
        tipo: 'hueco', palabra: w, pistaTipo: modo,
        enunciado: { frase: piezasConAyuda(frase, c, hueco), pista: pista },
        repaso: (function () {
          var r = repasoDe(w);
          r.frase = frase.piezas;
          r.texto = frase.texto;
          return r;
        })()
      }, w, falsas, function (x) { return { texto: x, han: true }; });
    },

    ordenar: function (w, c) {
      if (!c.p.piezasOrdenar) return null;
      prepararFrases();
      var min = c.p.piezasOrdenar[0], max = c.p.piezasOrdenar[1];
      var candidatas = (porPalabra[w] || []).map(function (i) { return frases[i]; }).filter(function (f) {
        if (f.interna || f.piezas.length < min || f.piezas.length > max) return false;
        if (desconocidasEn(f, c, -1) > c.p.desconocidas) return false;
        // Todas iguales no hay nada que ordenar.
        return f.piezas.some(function (p) { return p.t !== f.piezas[0].t; });
      });
      if (!candidatas.length) return null;
      var frase = unoDe(candidatas);
      var piezas = piezasConAyuda(frase, c, -1);
      var solucion = piezas.map(function (p) { return p.t; }).join('');
      var mezcla;
      for (var intento = 0; intento < 12; intento++) {
        mezcla = barajar(piezas);
        if (mezcla.map(function (p) { return p.t; }).join('') !== solucion) break;
      }
      return {
        id: ++contadorId,
        tipo: 'ordenar', palabra: w,
        enunciado: { piezas: mezcla },
        solucion: solucion,
        repaso: (function () {
          var r = repasoDe(w);
          r.frase = frase.piezas;
          r.texto = frase.texto;
          return r;
        })()
      };
    },

    parecidos: function (w, c) {
      if (caracteres(w).length !== 1) return null;
      var es = significadoDe(w);
      var sil = silabasDe(w);
      if (!es || !sil) return null;
      var falsas = [];
      formasParecidas(w).forEach(function (x) {
        if (falsas.length >= 3 || !HAN.test(x)) return;
        var sx = significadoDe(x);
        var sx2 = silabasDe(x);
        // Si significa lo mismo, o suena exactamente igual, la pregunta tendría
        // dos respuestas.
        if (sx && seSolapan(sx, es)) return;
        if (sx2 && sx2.join(' ') === sil.join(' ')) return;
        falsas.push(x);
      });
      // Al menos dos de forma parecida de verdad; la tercera puede venir de
      // la forma de las otras.
      if (falsas.length < 2) return null;
      if (falsas.length < 3) {
        var mas = [];
        falsas.forEach(function (x) { formasParecidas(x).forEach(function (y) { mas.push(y); }); });
        for (var i = 0; i < mas.length && falsas.length < 3; i++) {
          var y = mas[i];
          if (y === w || falsas.indexOf(y) >= 0 || !HAN.test(y)) continue;
          var sy = significadoDe(y);
          if (sy && seSolapan(sy, es)) continue;
          falsas.push(y);
        }
      }
      if (falsas.length < 3) return null;
      var q = conOpciones({
        tipo: 'parecidos', palabra: w,
        enunciado: { py: sil.join(' '), es: es },
        repaso: repasoDe(w)
      }, w, falsas, function (x) { return { texto: x, han: true }; });
      // En el repaso se explica cada opción: qué es y cómo suena.
      q.repaso.opciones = q.opciones.map(function (o) {
        var s = silabasDe(o.texto);
        return { hanzi: o.texto, py: s ? s.join(' ') : window.Lexico.pinyinDeCaracter(o.texto),
                 es: glosaCualquiera(o.texto) };
      });
      return q;
    }
  };

  function huecoEn(frase, w) {
    for (var i = 0; i < frase.piezas.length; i++) if (frase.piezas[i].t === w) return i;
    return -1;
  }

  /* Qué tipo de ejercicio le va a cada palabra según lo asentada que está:
   * reconocer al principio, producir cuando ya la sabes. */
  function pesoTipo(tipo, fuerza) {
    switch (tipo) {
      case 'significado': return fuerza < 0.35 ? 3 : 1;
      case 'hanzi':       return fuerza < 0.2 ? 1.5 : 2;
      case 'pinyin':      return fuerza < 0.2 ? 0.5 : 2;
      case 'hueco':       return fuerza < 0.25 ? 0.7 : 3;
      case 'ordenar':     return fuerza < 0.3 ? 0.4 : 2;
      case 'parecidos':   return fuerza < 0.35 ? 0.3 : 2;
    }
    return 1;
  }

  /** Lo flojas que están: las que tocan hoy y las falladas, antes. */
  function pesoObjetivo(o) {
    var q = cuentas.p[o.palabra];
    var fallada = q && q[2] && hoy() - q[2] <= 7;
    return 0.35 + (1 - o.fuerza) + (o.vence ? 0.5 : 0) + (fallada ? 0.8 : 0) + Math.min(0.4, (o.fallos || 0) * 0.1);
  }

  function desbloqueados(c) {
    return TIPOS.filter(function (t) { return c.nivel.numero >= t.nivel; }).map(function (t) { return t.id; });
  }

  /**
   * Fabrica una ronda.
   *   opciones.cuantas  número de preguntas (10 por defecto)
   *   opciones.tipo     sólo ese tipo de ejercicio (si está abierto)
   */
  function ronda(opciones) {
    opciones = opciones || {};
    var c = contexto();
    var cuantas = opciones.cuantas || 10;
    if (c.nivel.numero < 1) {
      return { preguntas: [], nivel: c.nivel, faltan: NIVELES[0].minimo - c.nConocidas };
    }
    var abiertos = desbloqueados(c);
    var tipos = opciones.tipo && abiertos.indexOf(opciones.tipo) >= 0 ? [opciones.tipo] : abiertos;
    var pendientes = c.objetivos.slice();
    var preguntas = [];
    var ultimos = [];
    var intentos = 0;

    while (preguntas.length < cuantas && pendientes.length && intentos < cuantas * 30) {
      intentos++;
      var o = sortear(pendientes, pesoObjetivo);
      if (!o) break;
      // Que no salga el mismo tipo tres veces seguidas si hay donde elegir.
      var posibles = tipos.filter(function (t) {
        return tipos.length < 3 || !(ultimos.length >= 2 && ultimos[0] === t && ultimos[1] === t);
      });
      var q = null, probados = [];
      while (!q && probados.length < posibles.length) {
        var restantes = posibles.filter(function (t) { return probados.indexOf(t) < 0; });
        var t = sortear(restantes, function (t) { return pesoTipo(t, o.fuerza); });
        probados.push(t);
        q = FABRICAS[t](o.palabra, c);
      }
      pendientes.splice(pendientes.indexOf(o), 1);
      if (!q) continue;
      q.nivel = c.nivel.numero;
      preguntas.push(q);
      ultimos.unshift(q.tipo);
      ultimos.length = Math.min(ultimos.length, 2);
    }
    return { preguntas: preguntas, nivel: c.nivel };
  }

  /** Otra pregunta sobre una palabra fallada, de un tipo distinto y más fácil
   *  si se puede: vuelve al final de la ronda, como en las tarjetas. */
  function refuerzo(pregunta) {
    var c = contexto();
    var orden = ['significado', 'hanzi', 'pinyin', 'hueco'].filter(function (t) {
      return t !== pregunta.tipo && desbloqueados(c).indexOf(t) >= 0;
    });
    for (var i = 0; i < orden.length; i++) {
      var q = FABRICAS[orden[i]](pregunta.palabra, c);
      if (q) { q.nivel = c.nivel.numero; q.refuerzo = true; return q; }
    }
    return null;
  }

  /* ------------------------------ respuestas ----------------------------- */

  function esCorrecta(pregunta, respuesta) {
    if (pregunta.tipo === 'ordenar') {
      return (Array.isArray(respuesta) ? respuesta.join('') : String(respuesta)) === pregunta.solucion;
    }
    return respuesta === pregunta.correcta;
  }

  /** Apunta el resultado y devuelve si era correcta. */
  function responder(pregunta, respuesta) {
    var bien = esCorrecta(pregunta, respuesta);
    var p = cuentas.p[pregunta.palabra] || [0, 0, 0];
    if (bien) p[0]++;
    else { p[1]++; p[2] = hoy(); }
    cuentas.p[pregunta.palabra] = p;
    var t = cuentas.t[pregunta.tipo] || [0, 0];
    t[bien ? 0 : 1]++;
    cuentas.t[pregunta.tipo] = t;
    guardar();
    return bien;
  }

  /** Apunta una ronda terminada (para el historial de la portada). */
  function cerrarRonda(aciertos, total) {
    if (!total) return;
    cuentas.s.push([hoy(), aciertos, total]);
    if (cuentas.s.length > 60) cuentas.s = cuentas.s.slice(-60);
    guardar();
  }

  /* -------------------------------- portada ------------------------------ */

  /** Nivel, qué está abierto y qué falta para el siguiente. */
  function estado() {
    var c = contexto();
    var n = c.nivel.numero;
    var sig = null;
    for (var i = 0; i < NIVELES.length; i++) {
      if (NIVELES[i].numero === n + 1) {
        var abre = TIPOS.filter(function (t) { return t.nivel === n + 1; }).map(function (t) { return t.nombre; });
        sig = { numero: NIVELES[i].numero, nombre: NIVELES[i].nombre, minimo: NIVELES[i].minimo,
                faltan: NIVELES[i].minimo - c.nConocidas, abre: abre };
      }
    }
    return {
      nivel: c.nivel, conocidas: c.nConocidas, vistas: c.vistas, siguiente: sig,
      maximo: NIVELES[NIVELES.length - 1].numero,
      tipos: TIPOS.map(function (t) {
        var cu = cuentas.t[t.id] || [0, 0];
        return { id: t.id, nombre: t.nombre, descripcion: t.descripcion, nivel: t.nivel,
                 abierto: n >= t.nivel, aciertos: cu[0], fallos: cu[1] };
      }),
      rondas: cuentas.s.slice(-10)
    };
  }

  function iniciar() { cargar(); }

  return {
    iniciar: iniciar,
    estado: estado,
    ronda: ronda,
    refuerzo: refuerzo,
    responder: responder,
    esCorrecta: esCorrecta,
    cerrarRonda: cerrarRonda,
    TIPOS: TIPOS,
    NIVELES: NIVELES,
    // Para las pruebas.
    _azar: function (f) { azar = f || Math.random; },
    _interno: {
      limpiarSignificado: limpiarSignificado, seSolapan: seSolapan, marcar: marcar,
      separarTono: separarTono, variantesDeTono: variantesDeTono, silabasDe: silabasDe,
      parametros: parametros, nivelPara: nivelPara
    }
  };
})();
