# Leer chino

Una página que coge un texto en chino, lo parte en palabras, lo analiza
sintácticamente, lo transcribe a pinyin, lo traduce al español y explica —en
español y para alguien que empieza de cero— qué construcción gramatical hay
detrás de cada trozo.

Está pensada para leer lo que uno se encuentra de verdad: una publicación de X,
un mensaje, la etiqueta de un bote. No hace falta instalar nada ni conectarse a
ningún servidor: es HTML, CSS y JavaScript sin dependencias, y el diccionario
viaja dentro de la propia página.

## Las tres pestañas

**Analizar** es lo descrito más abajo: pegas un texto y se desmonta.

**Tarjetas** es un sistema de repetición espaciada, al estilo de Anki, con los
mazos importados de una exportación propia: **28 mazos de frecuencia** de cien
caracteres cada uno, del más común al menos, más los relatos chinos. En total
3.348 tarjetas.

Al destapar una tarjeta sale todo lo que se sabe de ese carácter:

- Pronunciación y traducción, tal como venían en el mazo.
- Nivel HSK, categoría gramatical, definición inglesa y avisos de cambio de
  tono, que los pone el diccionario de la aplicación.
- Las **palabras compuestas** que lo llevan (了 → 了解, 为了, 受不了).
- Una **frase de ejemplo desglosada palabra por palabra**, con pinyin y
  significado de cada pieza.
- Si es una palabra gramatical, **la construcción en la que participa**, con su
  fórmula y un ejemplo: en 了 aparecen sus cuatro usos distintos. Es la misma
  biblioteca de construcciones que usa el analizador.

Después eliges cuánto te ha costado, con los cuatro botones de siempre. **Otra
vez** la devuelve dentro de la misma sesión; **Difícil**, **Bien** y **Fácil**
la alejan cada vez más. Debajo de cada botón pone exactamente cuándo volverá.
El algoritmo es una versión reducida de SM-2, la misma idea que usa Anki: cada
tarjeta guarda su facilidad y su intervalo, y acertar los multiplica mientras
que fallar los reinicia.

El progreso se guarda en el propio dispositivo, sin cuenta ni conexión. Cada
mazo se puede reiniciar por separado.

**Quiz** son ejercicios hechos con **las palabras que ya has empezado en las
tarjetas**, y sólo con ellas. No hay un banco de preguntas fijo: cada ronda se
fabrica en el momento con tu vocabulario, las frases de ejemplo de los mazos
(que vienen desglosadas palabra a palabra) y los datos de los caracteres.

| Ejercicio | Qué se ve | Qué eliges | Desde |
| --- | --- | --- | --- |
| ¿Qué significa? | una palabra en chino | su significado, entre cuatro | nivel 1 |
| ¿Cómo se escribe? | el significado, en español y en inglés | los hanzi | nivel 1 |
| ¿Cómo se pronuncia? | una palabra en chino | su pinyin; desde el nivel 3, entre opciones que sólo cambian el tono | nivel 2 |
| Frase con hueco | una frase a la que le falta una palabra, con una pista | la palabra que falta | nivel 2 |
| Ordenar la frase | las palabras de una frase, desordenadas | el orden, tocándolas una a una | nivel 3 |
| No confundir | pinyin y significado | el carácter, entre otros que se le parecen (每 毒 母 海) | nivel 4 |

La dificultad **crece con lo que sabes**, en dos escalas:

- **El nivel**, por cuántas palabras conoces (acertadas en las tarjetas y sin
  volver a fallar): 4 para empezar, 30 para el nivel 2, 80 para el 3, 200 para
  el 4 y 400 para el 5. Cada nivel abre ejercicios, alarga las frases, quita
  las ayudas (pinyin y significado) que llevan debajo las palabras que ya
  sabes, y elige opciones falsas más parecidas a la buena: de la misma
  categoría gramatical, con el mismo sonido salvo el tono, o con la misma
  forma. La pista del hueco pasa de ser el significado a ser el sonido.
- **Cada palabra**, por lo asentada que está: una recién aprendida sale en
  ejercicios de reconocer; una que ya aguanta semanas entre repasos, en los de
  producir (hueco, tono, ordenar).

Las palabras que tocan repaso hoy, las que fallas en las tarjetas y las que
fallas en el quiz salen más a menudo. Lo que fallas en una ronda vuelve al
final de esa misma ronda, preguntado de otra manera. Toda pregunta tiene una
sola respuesta posible: las opciones falsas nunca comparten significado con la
buena (天 «día» y 日 «día» no salen juntas), ni sonido cuando la pista es el
sonido.

El quiz lleva sus propias cuentas y **no cambia cuándo vuelven las tarjetas**:
el calendario de repasos sólo lo mueven las tarjetas.

### Cambiar o ampliar los mazos

Los mazos salen de una exportación de Anki en texto (`#separator:tab`), que se
convierte con:

```sh
python3 tools/importar-anki.py tools/anki/chino_flashcards.txt
```

El importador extrae la información del HTML del reverso y la tira: la
aplicación pinta las tarjetas con su propio aspecto, que es lo que permite que
funcionen en modo tinta electrónica. Exportar otra vez desde Anki y volver a
pasar el importador actualiza los mazos.

## En una tableta (Android, tinta electrónica)

Hay dos maneras, y las dos funcionan **sin conexión** con el diccionario entero
dentro del dispositivo.

### APK

`android/leer-chino.apk` se copia a la tableta y se instala (hay que permitir
«instalar apps de orígenes desconocidos» para el gestor de archivos). Pesa unos
9 MB, pide Android 5 o posterior y sólo usa el permiso de internet, que
únicamente hace falta para la traducción con IA.

La **versión sale en el pie de la aplicación** («versión 1.9 (a1b2c3d)»), y el
`versionCode` lo pone `construir.sh` a partir del número de commits, así que
siempre crece y Android no deja instalar una build anterior encima de una
posterior. Si echas algo en falta, mira ahí primero: todos los APK se llaman
igual y es fácil instalar uno viejo sin darse cuenta.

Es un envoltorio de la aplicación web: un WebView a pantalla completa con todos
los ficheros dentro del propio APK. La ventaja sobre el navegador es que la
tableta lo trata como una aplicación más, así que en un Boox se le puede fijar
su propio **modo de refresco** desde los ajustes por aplicación.

El **modo tinta electrónica viene encendido** de serie en el APK.

### Instalarla desde el navegador

La página es también una aplicación instalable. Al abrirla en Chrome en la
tableta, el menú ofrece «Instalar aplicación» o «Añadir a la pantalla de
inicio»; a partir de ahí se abre sin barra de navegador y funciona sin
conexión. La primera visita descarga y guarda los 9 MB de diccionario; las
siguientes ya no descargan nada.

### Qué cambia en el modo tinta electrónica

El botón **Tinta** de la cabecera lo enciende y lo apaga, y recuerda la
elección. Una pantalla de tinta electrónica no es una pantalla normal:

- **Nada se mueve.** Fuera transiciones, animaciones y sombras. El resaltado
  marca lo seleccionado en lugar de atenuar todo lo demás, que obligaría a
  repintar media pantalla. La cabecera deja de ir pegada arriba.
- **Contraste al máximo**, negro sobre blanco, y el modo oscuro se desactiva.
- **Los papeles se distinguen por la forma del subrayado**, no sólo por el
  color: continuo para el sujeto, doble para el verbo, a rayas para el objeto,
  de puntos para las circunstancias y ondulado para los coverbos. En el Kaleido
  3 de un Note Air el color sale muy lavado, y en blanco y negro desaparece;
  la forma sobrevive a las dos cosas.
- **Letra y zonas de toque más grandes**, para el dedo y para el lápiz.

### Construir el APK

```sh
sudo apt install aapt zipalign apksigner default-jdk
android/construir.sh
```

No hace falta el SDK de Android ni Android Studio. El script se baja de Maven
Central las dos piezas que faltan —los stubs de `android.jar` para compilar y
`dx` para convertir el bytecode a dex— y usa `aapt`, `zipalign` y `apksigner`
del archivo de Ubuntu. Firma con una llave de depuración en
`android/llave-depuracion.jks`; conviene conservarla, porque si cambia hay que
desinstalar antes de volver a instalar.

## Cómo se abre

```sh
git clone <este repositorio>
cd Chinese-syntax
python3 -m http.server 8000     # o cualquier servidor estático
```

Y abrir <http://localhost:8000>. También funciona subiéndolo tal cual a GitHub
Pages o a cualquier alojamiento estático.

> Abrir `index.html` con doble clic (`file://`) muestra el vocabulario nuclear
> —unas 53.000 palabras— pero no carga la ampliación del diccionario, porque el
> navegador bloquea esa segunda petición. Con un servidor local se cargan las
> 143.000.

## Qué se ve en pantalla

**Panel izquierdo — el chino.** El texto queda partido en palabras, cada una con
su pinyin encima. Debajo de cada palabra hay un subrayado que dice qué papel
cumple en la frase: sujeto, verbo, objeto, circunstancia, coverbo, partícula de
aspecto… Al tocar una palabra (o pasar el ratón por encima) su ficha aparece
justo debajo del texto, siempre en el mismo sitio: pronunciación, categoría,
significado, nivel HSK y, si la tiene, la lectura alternativa o el cambio de
tono al pronunciarla. Desde la ficha se salta a las construcciones que
afectan a esa palabra.

**Panel derecho — el pinyin y el español.** Arriba, la lectura corrida. Debajo,
dos traducciones:

- **Estructural.** La construye el propio programa a partir del análisis:
  sustituye cada bloque por su equivalente español y los recoloca en el orden
  del español. Sale literal, a veces torpe, pero cada trozo se puede rastrear
  hasta el original, y por eso se pueden resaltar los dos lados a la vez. Sirve
  para entender la construcción, no para leerla bonita.
- **Natural (IA).** Se la pide a la API de Claude, que devuelve la traducción ya
  partida en segmentos alineados con el original para no perder el resaltado.
  Necesita una clave propia; se guarda sólo en el navegador (`localStorage`) y no
  se manda a ningún otro sitio.

**Abajo — la gramática.** Una tarjeta por cada construcción reconocida en el
texto. Cada una lleva el nombre de la construcción, la fórmula, una explicación
escrita con las palabras concretas de tu frase, la comparación con lo que haría
el español y un ejemplo canónico. Al pinchar una tarjeta se resalta en los dos
paneles la parte de la frase a la que se refiere.

Todo lo que se enciende a la vez está enlazado: tocar una palabra china enciende
su pinyin y su traducción; tocar la traducción enciende el chino del que salió.
Tocar otra vez suelta la selección.

**Dentro de la ficha, cada carácter se puede abrir.** De qué piezas está hecho,
si es pictograma, ideograma o semántico-fonético, y de dónde viene. Si es
semántico-fonético se dice claro cuál de las dos piezas da el sonido y cuánto
de ese sonido conserva, en vez de inventar una historia: el 70 % de los
caracteres funcionan así y es lo que de verdad ayuda a recordarlos. Debajo, los
caracteres que se le parecen a la vista («no confundir con»), un hueco para tu
propia nota y las palabras frecuentes que lo llevan. Todo lo que tiene
caracteres es un botón que lleva a su ficha, y las migas de pan de arriba
permiten volver.

Las notas propias se guardan en el dispositivo; en la versión publicada se
guardan además en la base del artifact, así que se ven igual en el ordenador y
en el lector.

## Qué reconoce

Cincuenta construcciones, agrupadas por familias:

| Familia | Algunas de las que cubre |
| --- | --- |
| Partículas estructurales | 的 atributivo y nominalizador, 地, 得, 所 |
| Aspecto | 了 verbal y modal, 着, 过, 在/正在, 起来 incoativo |
| Negación | 不 frente a 没, 别 |
| Orden de palabras | 把, 被, 让/叫/使 causativo, 是…的, 连…都/也, tema |
| Cópula y existencia | 是, 有, 在 locativo, 很 + adjetivo |
| Comparación | 比, 跟…一样, 没有…那么, 最/更, 越…越 |
| Complementos | resultado, dirección, potencial (V得/不+C), duración y frecuencia |
| Modalidad | 会 / 能 / 可以 / 要 / 想 / 应该 y sus diferencias |
| Preguntas | 吗, A-no-A, interrogativos sin mover, 吧, 呢 |
| Clasificadores | Num+CL+N, 这/那+CL, 二 frente a 两 |
| Adverbios de alcance | 都, 就 frente a 才, 也/还/又/再 |
| Conectores | 因为…所以, 虽然…但是, 如果…就, 一…就… y demás parejas |
| Coverbos | 给, 对, 跟, 用, 从, 往, 为了, 离… |
| Morfología | reduplicación verbal, 们, 有点儿 frente a 一点儿 |

Además avisa de los cambios de tono que no se escriben: el 不 que pasa a segundo
tono ante cuarto, el 一 que cambia según lo que venga detrás, y los dos terceros
tonos seguidos.

## Cómo funciona por dentro

```
index.html            la página
css/estilo.css        estilos, incluida la paleta por papel sintáctico
js/lexico.js          carga y consulta del diccionario
js/glosa.js           glosa española de una palabra, con composición y respaldo
js/pinyin.js          polifonía según la función, sandhi, erhua
js/segmentador.js     segmentación por Viterbi sobre frecuencias
js/etiquetas.js       categorías gramaticales e inventarios cerrados
js/patrones.js        buscador de patrones con retroceso
js/construcciones*.js las cincuenta construcciones, con sus explicaciones
js/analisis.js        oraciones, cláusulas y papeles sintácticos
js/traduccion.js      traducción estructural alineada y puente con la API
js/ejemplos.js        textos de muestra
js/ficha.js           la ficha de una palabra, compartida por analizador y tarjetas
js/hanzi.js           estructura, origen y parentesco de cada carácter
js/caracteres.js      el bloque de cada carácter (piezas, sonido, parecidos, nota)
js/notas.js           notas propias por carácter
js/tarjetas.js        repetición espaciada: qué toca estudiar y cuándo vuelve
js/ui-tarjetas.js     interfaz de los mazos y del estudio
js/quiz.js            quiz: niveles, ejercicios y opciones falsas, sin DOM
js/ui-quiz.js         interfaz del quiz
js/ui.js              interfaz, resaltado cruzado y modo tinta electrónica
sw.js                 service worker: deja la aplicación instalada y sin conexión
manifest.webmanifest  metadatos para instalarla como aplicación
android/              envoltorio WebView y su script de construcción
data/*.js             diccionario generado (se versiona, no hay que construirlo)
tools/                el pipeline que genera data/, y el glosario español a mano
tools/importar-anki.py  convierte la exportación de Anki en data/mazos.js
tests/motor.js        banco de pruebas del motor, sin navegador
tests/comprobar.js    comprobaciones del motor con resultado esperado
tests/navegador.js    pruebas de interacción en un navegador de verdad
```

El paso difícil es el primero: el chino se escribe sin espacios, así que antes
de analizar nada hay que decidir dónde acaba cada palabra. Se resuelve con un
Viterbi sobre el diccionario, que elige el corte cuya suma de log-frecuencias es
máxima. Después se etiqueta cada palabra, se reparten los papeles dentro de cada
cláusula, se aplican los patrones gramaticales y, sólo al final, se decide el
pinyin: hay caracteres cuya lectura depende de la función que acaben cumpliendo
(得 es «de», «dé» o «děi» según dónde esté).

### Probar el motor sin navegador

```sh
node tests/motor.js                    # analiza las frases de muestra
node tests/motor.js "你好，你叫什么名字？"   # analiza lo que le pases
```

Imprime, para cada frase, la segmentación con pinyin y papeles, la traducción
estructural y las construcciones detectadas.

`tests/comprobar.js` fija el comportamiento del motor en 80 casos. Y como ése
corre sin DOM y no ve los fallos de interfaz, hay además una prueba en un
navegador de verdad:

```sh
npm i playwright
node tests/navegador.js
```

Levanta el servidor por su cuenta y comprueba el toque en el analizador y el
ciclo completo de una tarjeta. Si playwright no está instalado, se salta sola.

### Regenerar el diccionario

Los ficheros de `data/` ya vienen hechos. Sólo hace falta rehacerlos si se toca
el glosario español o los filtros del diccionario:

```sh
tools/fetch-sources.sh     # descarga CC-CEDICT, jieba y pypinyin (necesita red)
python3 tools/build-data.py
```

### Añadir o corregir vocabulario

El glosario español está escrito a mano en `tools/lexicon/*.tsv`, un fichero por
bloque temático y una línea por palabra:

```
手机	móvil
```

Después de editarlo, `python3 tools/build-data.py` regenera
`data/es-lexicon.js`. No hace falta descargar las fuentes para esto si ya están
en `tools/sources/`; si no lo están, el glosario se puede regenerar igualmente
comentando la llamada a `build()`.

### Añadir una construcción gramatical

En `js/construcciones*.js`, un objeto más en la lista:

```js
{
  id: 'mi-regla',
  titulo: '…',
  familia: 'Aspecto',
  nivel: 2,                       // 1 básico, 2 intermedio, 3 avanzado
  formula: 'verbo + 了',
  patron: [ { clase: 'esVerbo', nombre: 'verbo' }, { w: '了', clave: true } ],
  explicar: function (m, ctx) {
    return { resumen: '…', detalle: '…', contraste: '…',
             ejemplo: { zh: '…', py: '…', es: '…' } };
  }
}
```

`explicar` puede devolver `null` para descartar una coincidencia que no
convenza: es la forma de evitar falsos positivos sin complicar el patrón.

## Hasta dónde llega

Conviene saber dónde falla, porque falla:

- La segmentación es automática y se equivoca, sobre todo con nombres propios de
  persona y con lengua muy coloquial. Las palabras que no están en el
  diccionario salen con el subrayado punteado.
- El análisis de papeles es superficial: no construye un árbol sintáctico
  completo. Con frases largas, muy subordinadas o sin puntuación, se pierde.
- La traducción estructural es literal por diseño. No intenta sonar bien; para
  eso está la pestaña de IA.
- El glosario español cubre unas 2.100 palabras escritas a mano (todo HSK 1–4,
  las palabras gramaticales, vocabulario de redes y de etiquetas de producto).
  El resto del diccionario sólo tiene definición inglesa, y cuando se usa se
  marca en cursiva con la coletilla «(en inglés)».
- El pinyin de las palabras que no están en CC-CEDICT se compone carácter a
  carácter y puede fallar en los polifónicos.
- El APK se ha verificado a fondo (firma, manifiesto, dex, y los assets
  cargados sobre `file://` en Chromium, que es el mismo motor del WebView de
  Android), pero **no se ha podido instalar en un dispositivo real** durante su
  construcción.
- Dentro del APK, la pestaña de traducción con IA puede fallar: al cargarse
  desde `file://` el navegador manda un origen nulo y la API puede rechazarlo.
  Para esa función concreta es más fiable abrir la versión web. Todo lo demás
  —análisis, pinyin, diccionario y traducción estructural— funciona sin
  conexión en las dos.

## Procedencia de los datos

| Fuente | Qué aporta | Licencia |
| --- | --- | --- |
| [CC-CEDICT](https://cc-cedict.org/) | 116.000 entradas con pinyin, definición inglesa y nivel HSK | CC BY-SA 4.0 |
| [jieba](https://github.com/fxsjy/jieba) | frecuencias y etiquetas morfosintácticas | MIT |
| [pypinyin](https://github.com/mozillazg/python-pinyin) | tablas de pinyin de caracteres y palabras | MIT |
| [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) | descomposición, tipo y origen de los caracteres | LGPL |

Los mazos de tarjetas son del usuario, exportados de Anki. El glosario español,
las explicaciones gramaticales y el código son originales de este repositorio. Al redistribuir hay que mantener la atribución de CC-CEDICT
y su licencia compartida.
