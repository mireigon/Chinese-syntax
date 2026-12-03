/* Comprobaciones del motor. Fijan el comportamiento en los casos que más
 * cuesta acertar y que ya se han roto alguna vez: segmentación de palabras
 * cortas, elección de lectura en los polifónicos, cambios de tono, reparto de
 * papeles y detección de construcciones.
 *
 *   node tests/comprobar.js        (sale con código 1 si algo falla)
 */
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var raiz = path.join(__dirname, '..');
var ctx = {
  console: console, Promise: Promise, Set: Set, Map: Map, Math: Math, JSON: JSON,
  document: { createElement: function () { return {}; }, head: { appendChild: function () {} } }
};
ctx.window = ctx;
vm.createContext(ctx);
['data/lexicon-core.js', 'data/chars.js', 'data/es-lexicon.js', 'data/meta.js',
 'data/mazos.js', 'data/hanzi.js', 'data/confusables.js',
 'js/lexico.js', 'js/glosa.js', 'js/pinyin.js', 'js/segmentador.js', 'js/etiquetas.js',
 'js/patrones.js', 'js/construcciones.js', 'js/construcciones-2.js',
 'js/construcciones-3.js', 'js/analisis.js', 'js/traduccion.js', 'js/tarjetas.js',
 'js/hanzi.js', 'js/quiz.js'
].forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(raiz, f), 'utf8'), ctx, { filename: f });
});
ctx.localStorage = {
  _d: {},
  getItem: function (k) { return this._d[k] || null; },
  setItem: function (k, v) { this._d[k] = v; },
  removeItem: function (k) { delete this._d[k]; }
};
ctx.Lexico.iniciar();

var fallos = 0, pruebas = 0;

function comprobar(descripcion, condicion, detalle) {
  pruebas++;
  if (condicion) return;
  fallos++;
  console.error('FALLA  ' + descripcion + (detalle ? '\n       ' + detalle : ''));
}

function analizar(texto) { return ctx.Analisis.analizar(texto); }
function palabras(r) {
  return r.tokens.filter(function (t) { return t.tipo === 'hanzi'; })
          .map(function (t) { return t.texto; });
}
function tokenDe(r, texto) {
  return r.tokens.filter(function (t) { return t.texto === texto; })[0];
}
function reglas(r) { return r.marcas.map(function (m) { return m.reglaId; }); }

/* --------------------------- segmentación --------------------------- */

[['你好', ['你好']],
 ['三本书', ['三', '本', '书']],
 ['我买了三本书', ['我', '买', '了', '三', '本', '书']],
 ['他不能来', ['他', '不', '能', '来']],
 ['中国人', ['中国', '人']],
 ['这个字', ['这个', '字']]
].forEach(function (caso) {
  var got = palabras(analizar(caso[0]));
  comprobar('se segmenta ' + caso[0] + ' como ' + caso[1].join('/'),
    got.join('/') === caso[1].join('/'), 'sale: ' + got.join('/'));
});

/* --------------------------- pinyin --------------------------- */

[['你吃饭了吗？', '吗', 'ma'],
 ['我看不懂', '看', 'kàn'],
 ['他还在家', '还', 'hái'],
 ['书在桌子上', '上', 'shàng'],
 ['我想说', '说', 'shuō'],
 ['他正在看书呢', '呢', 'ne'],
 ['我买的书', '的', 'de'],
 ['他跑得很快', '得', 'de'],
 ['他站着说话', '着', 'zhe']
].forEach(function (caso) {
  var t = tokenDe(analizar(caso[0]), caso[1]);
  comprobar('«' + caso[1] + '» se lee «' + caso[2] + '» en ' + caso[0],
    t && t.py === caso[2], t ? 'sale: ' + t.py : 'no aparece el token');
});

comprobar('no se queda ninguna palabra sin pinyin', (function () {
  var faltan = [];
  ['他把手机忘在出租车上了。', '净含量：500克。保质期：12个月。',
   '越来越多的年轻人选择一个人生活。'].forEach(function (f) {
    analizar(f).tokens.forEach(function (t) {
      if (t.tipo === 'hanzi' && (!t.py || t.py.indexOf('?') >= 0)) faltan.push(t.texto);
    });
  });
  if (faltan.length) comprobar._detalle = faltan.join(', ');
  return !faltan.length;
})(), comprobar._detalle);

/* --------------------------- cambios de tono --------------------------- */

var sandhiBu = analizar('不错').sandhi;
comprobar('不 ante cuarto tono se marca como «bú»',
  sandhiBu.length === 1 && sandhiBu[0].dicho === 'bú',
  JSON.stringify(sandhiBu.map(function (s) { return s.escrito + '>' + s.dicho; })));

comprobar('不 ante segundo tono NO cambia', analizar('不难').sandhi.length === 0);

var sandhi33 = analizar('语法').sandhi;
comprobar('dos terceros tonos seguidos se marcan',
  sandhi33.length === 1 && sandhi33[0].dicho === 'yú',
  JSON.stringify(sandhi33.map(function (s) { return s.escrito + '>' + s.dicho; })));

/* --------------------------- papeles --------------------------- */

function papelDe(texto, palabra) {
  var t = tokenDe(analizar(texto), palabra);
  return t ? t.papel : '(no aparece)';
}
[['我把书放在桌子上了。', '把', 'coverbo'],
 ['我把书放在桌子上了。', '放', 'verbo'],
 ['他不是学生。', '不', 'negacion'],
 ['他不是学生。', '是', 'verbo'],
 ['我会说中文。', '会', 'modal'],
 ['书在桌子上。', '在', 'verbo'],
 ['你吃饭了吗？', '吗', 'final'],
 ['这个字我看不懂。', '我', 'sujeto'],
 ['我是昨天来的。', '是', 'foco']
].forEach(function (caso) {
  var got = papelDe(caso[0], caso[1]);
  comprobar('en «' + caso[0] + '», ' + caso[1] + ' es ' + caso[2],
    got === caso[2], 'sale: ' + got);
});

/* --------------------------- construcciones --------------------------- */

[['我把门关上了。', 'ba'],
 ['我的手机被偷了。', 'bei-pasiva'],
 ['妈妈让我回家。', 'causativa'],
 ['他比我高。', 'bi-comparativo'],
 ['我是昨天来的。', 'shi-de'],
 ['这个字我看不懂。', 'potencial'],
 ['你是学生吗？', 'pregunta-ma'],
 ['你去不去？', 'pregunta-a-no-a'],
 ['虽然很贵，但是我买了。', 'correlativos'],
 ['他连汉字都会写。', 'lian-dou'],
 ['我给你打电话。', 'coverbo'],
 ['三本书', 'clasificador'],
 ['我没去过北京。', 'guo-experiencial'],
 ['他正在看书。', 'zai-progresivo'],
 ['越学越有意思。', 'yue-yue'],
 ['我学了三年中文。', 'duracion'],
 ['你看看。', 'reduplicacion-verbal'],
 ['同学们好。', 'sufijo-men'],
 ['我很好。', 'hen-adjetivo'],
 ['他慢慢地走。', 'de-adverbial'],
 ['他跑得很快。', 'de-complemento'],
 ['我看懂了。', 'resultativo'],
 ['他走进来了。', 'direccional'],
 ['我跟他一样高。', 'comparativo-igualdad'],
 ['我没有他高。', 'meiyou-comparativo'],
 ['我一到家就给你打电话。', 'yi-jiu']
].forEach(function (caso) {
  var got = reglas(analizar(caso[0]));
  comprobar('«' + caso[0] + '» dispara la regla ' + caso[1],
    got.indexOf(caso[1]) >= 0, 'salen: ' + (got.join(', ') || 'ninguna'));
});

/* ------------------- falsos positivos que ya aparecieron ------------------- */

comprobar('«我叫李明» no se analiza como pasiva',
  reglas(analizar('我叫李明。')).indexOf('bei-pasiva') < 0);
comprobar('«我给你打电话» no se analiza como pasiva',
  reglas(analizar('我给你打电话。')).indexOf('bei-pasiva') < 0);
comprobar('«住了» no se explica como complemento de resultado',
  reglas(analizar('我在北京住了三年。')).indexOf('resultativo') < 0);
comprobar('un conector no entra en el modificador de 的', (function () {
  var m = analizar('虽然中文的语法不难。').marcas.filter(function (x) {
    return x.reglaId === 'de-atributivo';
  })[0];
  return m && m.tokens[0].texto !== '虽然';
})());
comprobar('un sintagma en mitad de la frase no se toma por tema',
  reglas(analizar('我在北京住了三年，中文说得还不错。')).indexOf('tema') < 0);

/* --------------------------- traducción --------------------------- */

function es(texto) { return ctx.Traduccion.literal(analizar(texto)).texto; }

[['我叫李明。', 'Lǐ Míng'],
 ['我住在北京。', 'Pekín'],
 ['桌子上有一本书。', 'hay'],
 ['他有两个孩子。', 'dos niños'],
 ['我买了三本书。', 'tres libros'],
 ['我在家里看书。', 'en casa'],
 ['他把手机忘在出租车上了。', 'en taxi'],
 ['我给你打电话。', 'a ti'],
 ['你看看。', 'un poco'],
 ['他也不会说中文。', 'tampoco']
].forEach(function (caso) {
  var got = es(caso[0]);
  comprobar('«' + caso[0] + '» se traduce con «' + caso[1] + '»',
    got.indexOf(caso[1]) >= 0, 'sale: ' + got);
});

/* --------------------------- tarjetas --------------------------- */

comprobar('los mazos se cargan', ctx.Tarjetas.iniciar() > 3000,
  'tarjetas: ' + ctx.Tarjetas.iniciar());

var grupos = ctx.Tarjetas.grupos();
var frecuencia = grupos.filter(function (g) { return g.nombre === 'Frecuencia'; })[0];
comprobar('hay 28 mazos de frecuencia', frecuencia && frecuencia.mazos.length === 28,
  frecuencia ? 'salen ' + frecuencia.mazos.length : 'no existe el grupo');
comprobar('los mazos de frecuencia llevan 100 tarjetas salvo el último',
  frecuencia && frecuencia.mazos.slice(0, 27).every(function (m) { return m.total === 100; }));
comprobar('el grupo de frecuencia va primero', grupos[0] && grupos[0].nombre === 'Frecuencia');

var ficha了 = ctx.Tarjetas.ficha('了');
comprobar('las fichas traen pinyin, glosa, compuestos y desglose',
  ficha了 && ficha了.py && ficha了.es && ficha了.cp && ficha了.dg && ficha了.fr,
  JSON.stringify(Object.keys(ficha了 || {})));

comprobar('una palabra gramatical enlaza con sus construcciones',
  ctx.Tarjetas.construccionesDe('把').length >= 1 &&
  ctx.Tarjetas.construccionesDe('了').length >= 2);
comprobar('una palabra corriente no enlaza con ninguna',
  ctx.Tarjetas.construccionesDe('水').length === 0);

// El planificador: aciertos seguidos espacian, fallar reinicia.
var intervalos = [];
for (var rep = 0; rep < 4; rep++) intervalos.push(ctx.Tarjetas.responder('水', 2).dias);
comprobar('los intervalos crecen al acertar', intervalos.join(',') === '1,3,8,20',
  'salen ' + intervalos.join(','));
comprobar('fallar reinicia el intervalo y la tarjeta vuelve en la sesión',
  ctx.Tarjetas.responder('水', 0).enSesion === true &&
  ctx.Tarjetas.datosDe('水').intervalo === 0);
comprobar('la previsión no toca el estado guardado', (function () {
  var antes = JSON.stringify(ctx.Tarjetas.datosDe('水'));
  ctx.Tarjetas.previsiones('水');
  return JSON.stringify(ctx.Tarjetas.datosDe('水')) === antes;
})());
comprobar('reiniciar borra el progreso', (function () {
  ctx.Tarjetas.reiniciar(['水']);
  return ctx.Tarjetas.datosDe('水') === null;
})());

/* ----------------------------- quiz ----------------------------- */

(function () {
  var Q = ctx.Quiz, T = ctx.Tarjetas, I = Q._interno;
  // Azar repetible: las comprobaciones no pueden depender de la suerte.
  var semilla = 12345;
  Q._azar(function () { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; });
  Q.iniciar();

  comprobar('las marcas de tono van en su vocal',
    I.marcar('hao', 3) === 'hǎo' && I.marcar('liu', 2) === 'liú' && I.marcar('gou', 4) === 'gòu' &&
    I.marcar('lü', 4) === 'lǜ' && I.marcar('xue', 2) === 'xué' && I.marcar('de', 5) === 'de',
    [I.marcar('hao', 3), I.marcar('liu', 2), I.marcar('gou', 4), I.marcar('lü', 4), I.marcar('xue', 2)].join(' '));
  var var每 = I.variantesDeTono(['měi']);
  comprobar('las variantes de tono de měi son los otros tres tonos',
    var每.slice().sort().join(' ') === 'mèi méi mēi', var每.join(' '));
  comprobar('las opciones no delatan la forma del carácter',
    I.limpiarSignificado('tierra, suelo (土+也)') === 'tierra, suelo' &&
    !/[㐀-鿿]/.test(I.limpiarSignificado(T.ficha('的').es)),
    I.limpiarSignificado(T.ficha('的').es));
  comprobar('dos glosas que comparten acepción se detectan',
    I.seSolapan('sol / día', 'cielo, día') && I.seSolapan('cada', 'cada vez') &&
    !I.seSolapan('bueno, bien', 'yo') && !I.seSolapan('diez', 'de nuevo, también'));

  var voc = T.vocabulario();
  function estudiar(n) {
    T.reiniciar();
    voc.slice(0, n).forEach(function (w, i) { T.responder(w, 2); if (i % 2) T.responder(w, 2); });
  }

  estudiar(3);
  comprobar('sin cuatro palabras sabidas no hay quiz', Q.ronda({ cuantas: 10 }).preguntas.length === 0);

  estudiar(10);
  var abiertos = Q.estado().tipos.filter(function (t) { return t.abierto; }).map(function (t) { return t.id; });
  comprobar('en el nivel 1 sólo están abiertos los de reconocer',
    Q.estado().nivel.numero === 1 && abiertos.join(',') === 'significado,hanzi', abiertos.join(','));
  estudiar(100);
  comprobar('con cien palabras se llega al nivel 3 y se abre ordenar',
    Q.estado().nivel.numero === 3 && Q.estado().tipos.some(function (t) { return t.id === 'ordenar' && t.abierto; }));

  // Toda pregunta tiene una sola respuesta posible y sale del vocabulario
  // estudiado, en todos los niveles.
  var problemas = [], total = 0, tipos = {};
  function sig(w) { var f = T.ficha(w); return I.limpiarSignificado(f && f.es) || ''; }
  [10, 40, 100, 250, 600].forEach(function (n) {
    estudiar(n);
    var estudiadas = {};
    T.estudiadas().forEach(function (d) { estudiadas[d.palabra] = true; });
    for (var r = 0; r < 12; r++) {
      Q.ronda({ cuantas: 10 }).preguntas.forEach(function (q) {
        total++; tipos[q.tipo] = 1;
        if (!estudiadas[q.palabra]) problemas.push('pregunta sobre una palabra no estudiada: ' + q.palabra);
        if (q.tipo === 'ordenar') {
          var piezas = q.enunciado.piezas.map(function (p) { return p.t; });
          if (piezas.join('') === q.solucion) problemas.push('ordenar que ya viene ordenada: ' + q.solucion);
          return;
        }
        var textos = q.opciones.map(function (o) { return o.texto; });
        if (textos.length !== 4 || new Set(textos).size !== 4) problemas.push(q.tipo + ' con opciones repetidas: ' + textos);
        if (!(q.correcta >= 0 && q.correcta < 4)) problemas.push(q.tipo + ' sin respuesta buena');
        if (q.tipo === 'significado') {
          if (/[㐀-鿿]/.test(textos.join(''))) problemas.push('significado con hanzi: ' + textos);
          textos.forEach(function (t, i) {
            if (i !== q.correcta && I.seSolapan(t, textos[q.correcta])) problemas.push('significados solapados: ' + textos);
          });
        } else if (q.tipo === 'hanzi' || q.tipo === 'parecidos' || (q.tipo === 'hueco' && q.pistaTipo === 'significado')) {
          textos.forEach(function (t, i) {
            if (i !== q.correcta && sig(t) && I.seSolapan(sig(t), sig(q.palabra))) problemas.push(q.tipo + ' ambiguo: ' + q.palabra + ' / ' + t);
          });
        }
      });
    }
  });
  comprobar('las preguntas del quiz tienen una sola respuesta posible', problemas.length === 0,
    problemas.slice(0, 5).join(' | '));
  comprobar('salen los seis tipos de ejercicio', Object.keys(tipos).length === 6, Object.keys(tipos).join(','));

  // Responder: se apunta, no toca las tarjetas, y lo fallado sale más.
  estudiar(60);
  var antes = JSON.stringify(T.datosDe(voc[5]));
  var q = Q.ronda({ cuantas: 1, tipo: 'significado' }).preguntas[0];
  Q.responder(q, (q.correcta + 1) % 4);
  comprobar('el quiz no toca la planificación de las tarjetas',
    JSON.stringify(T.datosDe(voc[5])) === antes);
  var otra = Q.refuerzo(q);
  comprobar('lo fallado vuelve preguntado de otra manera',
    otra && otra.palabra === q.palabra && otra.tipo !== q.tipo);
  var veces = 0, rondas = 40;
  for (var k = 0; k < rondas; k++) {
    Q.ronda({ cuantas: 10 }).preguntas.forEach(function (x) { if (x.palabra === q.palabra) veces++; });
  }
  // Con 60 palabras y rondas de 10, una cualquiera sale en ~1 de cada 6.
  comprobar('una palabra fallada en el quiz sale más a menudo', veces > rondas / 6 * 1.5,
    'salió en ' + veces + ' de ' + rondas + ' rondas');

  estudiar(250);
  var ord = Q.ronda({ cuantas: 3, tipo: 'ordenar' }).preguntas[0];
  comprobar('ordenar se corrige comparando la frase entera',
    ord && Q.esCorrecta(ord, [ord.solucion]) &&
    !Q.esCorrecta(ord, ord.enunciado.piezas.map(function (p) { return p.t; })));
  T.reiniciar();
  Q._azar(null);
})();

/* --------------------------- resumen --------------------------- */

console.log((pruebas - fallos) + '/' + pruebas + ' comprobaciones correctas');
if (fallos) { console.error(fallos + ' fallo(s)'); process.exit(1); }
