// componentes_graficas/paletas-catalogo.js
// CATÁLOGO DE PALETAS: solo datos, sin importar nada, para que lo lea
// paleta.js, que arma con él los sistemas de color de TONOS. Las rampas se
// diseñaron en OKLCH o salen de paletas publicadas (ColorBrewer, matplotlib,
// Okabe e Ito, Paul Tol, Observable y Tableau).
//
// Cada paleta trae sus pasos en claro y en oscuro:
//   MAGNITUD    nueve pasos, del valor bajo al alto. La serie única es el
//               paso 6 (séptimo).
//   CAMBIO      nueve pasos, del que más baja al que más sube, gris al centro.
//               Lo que baja es el paso 1 y lo que sube el paso 7. «baja» y
//               «sube» nombran sus colores para los textos (NOMBRE_COLOR).
//   CATEGORIAS  el trío de identidad son los tres primeros tonos.
//   SEXO        par de mujeres y hombres; «derivado» toma los dos primeros
//               tonos del trío.
// SISTEMAS son las opciones de tono: un tono que quiere decir «más» (serie,
// rampa y lo que sube), lo que baja en el opuesto que se distingue con
// daltonismo y un trío fuera de esas dos familias. El primero es la omisión.

export const MAGNITUD = [
  {"id":"azul-profundo","nombre":"Azul profundo (propia)","claro":["#e0f9ff","#ace2f5","#7bcaea","#4cafdf","#1a94d1","#0577ba","#095c9e","#034185","#012570"],"oscuro":["#112750","#133d71","#105591","#0b6fad","#158bc6","#30a7db","#53c2ed","#7cddfc","#c0f2fe"]},
  {"id":"azul-tinta","nombre":"Azul tinta (propia)","claro":["#ebf5ff","#bedbfd","#91c2f8","#69a7ec","#438ddb","#2773c0","#0c5ba1","#01447d","#012e58"],"oscuro":["#02294f","#083e70","#165491","#296cb0","#4185cd","#5c9ee6","#7bb8fc","#abd1fd","#d8eaff"]},
  {"id":"ciruela","nombre":"Ciruela (propia)","claro":["#ffedfd","#f0caf0","#dda8e2","#c887d2","#b169c1","#9550a9","#793891","#5f2079","#460062"],"oscuro":["#371947","#512864","#6d3981","#8a4d9c","#a663b5","#c17ccc","#db97e0","#f2b5f3","#ffdafc"]},
  {"id":"blues","nombre":"Blues (ColorBrewer)","claro":["#f7fbff","#deebf7","#c6dbef","#9ecae1","#6baed6","#4292c6","#2171b5","#08519c","#08306b"],"oscuro":["#08306b","#08519c","#2171b5","#4292c6","#6baed6","#9ecae1","#c6dbef","#deebf7","#f7fbff"]},
  {"id":"ylgnbu","nombre":"YlGnBu (ColorBrewer)","claro":["#ffffd9","#edf8b1","#c7e9b4","#7fcdbb","#41b6c4","#1d91c0","#225ea8","#253494","#081d58"],"oscuro":["#081d58","#253494","#225ea8","#1d91c0","#41b6c4","#7fcdbb","#c7e9b4","#edf8b1","#ffffd9"]},
  {"id":"gnbu","nombre":"GnBu (ColorBrewer)","claro":["#f7fcf0","#e0f3db","#ccebc5","#a8ddb5","#7bccc4","#4eb3d3","#2b8cbe","#0868ac","#084081"],"oscuro":["#084081","#0868ac","#2b8cbe","#4eb3d3","#7bccc4","#a8ddb5","#ccebc5","#e0f3db","#f7fcf0"]},
  {"id":"viridis","nombre":"viridis","claro":["#fde725","#addc30","#5ec962","#28ae80","#21918c","#2c728e","#3b528b","#472d7b","#440154"],"oscuro":["#440154","#472d7b","#3b528b","#2c728e","#21918c","#28ae80","#5ec962","#addc30","#fde725"]},
  {"id":"cividis","nombre":"cividis","claro":["#fdea45","#e2cb5c","#bbaf71","#9a9478","#7f7c75","#62646f","#3c4d6e","#11366c","#002051"],"oscuro":["#002051","#11366c","#3c4d6e","#62646f","#7f7c75","#9a9478","#bbaf71","#e2cb5c","#fdea45"]},
  {"id":"verde-bosque","nombre":"Verde bosque (propia)","claro":["#eff7e2","#cbe1b5","#a6cb8d","#7eb569","#549e4b","#2e863a","#076c30","#07512b","#023820"],"oscuro":["#03321d","#004b26","#0d642d","#307d39","#519548","#73ac5c","#96c475","#b9db94","#dbf2b7"]},
  {"id":"greens","nombre":"Greens (ColorBrewer)","claro":["#f7fcf5","#e5f5e0","#c7e9c0","#a1d99b","#74c476","#41ab5d","#238b45","#006d2c","#00441b"],"oscuro":["#00441b","#006d2c","#238b45","#41ab5d","#74c476","#a1d99b","#c7e9c0","#e5f5e0","#f7fcf5"]},
  {"id":"verde-agua","nombre":"Verde azulado (propia)","claro":["#e0fbf2","#b1e5d8","#80cfbf","#49b8a9","#159f92","#0f837b","#046864","#024e4c","#023536"],"oscuro":["#003030","#024746","#0b605c","#117a73","#0d968a","#37b0a0","#62c8b6","#8ce1cd","#b5f8e5"]},
  {"id":"calor","nombre":"Calor (propia)","claro":["#fff4e1","#f9d5a8","#f4b573","#ec9340","#dd7316","#c65705","#ac3e0c","#932106","#780108"],"oscuro":["#4e0e0f","#701913","#912a17","#b13f1e","#ce592c","#e77642","#fc955f","#fdbd98","#ffe1ce"]},
  {"id":"ylorrd","nombre":"YlOrRd (ColorBrewer)","claro":["#ffffcc","#ffeda0","#fed976","#feb24c","#fd8d3c","#fc4e2a","#e31a1c","#bd0026","#800026"],"oscuro":["#800026","#bd0026","#e31a1c","#fc4e2a","#fd8d3c","#feb24c","#fed976","#ffeda0","#ffffcc"]},
  {"id":"ambar","nombre":"Ámbar (propia)","claro":["#fcf5df","#efdaab","#e4bd77","#d99f43","#ca820a","#b06a0e","#96530d","#7d3e09","#632a04"],"oscuro":["#451b02","#602e04","#7b4305","#975903","#b17211","#ca8c1e","#dcaa4c","#ecc978","#fce7a6"]},
  {"id":"granate","nombre":"Granate (propia)","claro":["#fff0eb","#fecabc","#f6a695","#e88275","#d5605a","#b94549","#9c2939","#80042a","#590320"],"oscuro":["#4a111f","#6a1e2c","#8b2f39","#aa4346","#c85b56","#e27668","#f89480","#febba8","#fee1d6"]},
  {"id":"purples","nombre":"Purples (ColorBrewer)","claro":["#fcfbfd","#efedf5","#dadaeb","#bcbddc","#9e9ac8","#807dba","#6a51a3","#54278f","#3f007d"],"oscuro":["#3f007d","#54278f","#6a51a3","#807dba","#9e9ac8","#bcbddc","#dadaeb","#efedf5","#fcfbfd"]},
  {"id":"indigo","nombre":"Índigo (propia)","claro":["#f3f2ff","#d7d2fd","#bab3fa","#9e96ef","#827ae0","#6861c5","#4f49aa","#383190","#231776"],"oscuro":["#202252","#343474","#4a4796","#615cb5","#7a73d1","#958cea","#b0a6fe","#ccc5fe","#e8e4ff"]},
  {"id":"magenta","nombre":"Magenta (propia)","claro":["#ffeff4","#fdc6dc","#f2a1c5","#e17eb0","#cc5c9c","#af4285","#922870","#76065a","#540042"],"oscuro":["#441236","#631e4e","#832e65","#a2407c","#c05792","#db71a8","#f38ebd","#feb4d2","#ffdee9"]},
  {"id":"greys","nombre":"Greys (ColorBrewer)","claro":["#ffffff","#f0f0f0","#d9d9d9","#bdbdbd","#969696","#737373","#525252","#252525","#000000"],"oscuro":["#000000","#252525","#525252","#737373","#969696","#bdbdbd","#d9d9d9","#f0f0f0","#ffffff"]}
];

export const CAMBIO = [
  {"id":"naranja-azul","nombre":"Naranja y azul (propia)","baja":"naranja","sube":"azul","claro":["#763b06","#a55e26","#ca8a5d","#edb895","#f0f0f0","#a6c7f7","#749cd8","#4673b6","#174a92"],"oscuro":["#ffaf78","#d28751","#a16437","#704323","#2e2e2e","#34507a","#4f75ae","#6d9de3","#a2c6fc"]},
  {"id":"naranja-ciruela","nombre":"Naranja y ciruela (propia)","baja":"naranja","sube":"ciruela","claro":["#763b06","#a55e26","#ca8a5d","#edb895","#f0f0f0","#dab5e6","#b487c3","#8f5b9e","#69317a"],"oscuro":["#ffaf78","#d28751","#a16437","#704323","#2e2e2e","#61416b","#8d619a","#b984ca","#e7a9fb"]},
  {"id":"cafe-verdeazul","nombre":"Café y verde azulado (propia)","baja":"café","sube":"verde azulado","claro":["#713f04","#9b642f","#c18f63","#e5bb98","#f0f0f0","#93d3c8","#57ac9e","#038577","#075a50"],"oscuro":["#f8b478","#c78d59","#98693d","#6a4726","#2e2e2e","#185c53","#2c8578","#47afa0","#66dbc9"]},
  {"id":"azul-rojo","nombre":"Azul y rojo (propia)","baja":"azul","sube":"rojo","claro":["#074c93","#3b74ba","#6c9ddb","#a1c8fa","#f0f0f0","#f6b1a7","#d48075","#b05248","#89221c"],"oscuro":["#9ec7fd","#649ee7","#4776b2","#2f517c","#2e2e2e","#773d36","#aa5a51","#de7b6f","#fdaca1"]},
  {"id":"rojo-azul","nombre":"Rojo y azul (propia)","baja":"rojo","sube":"azul","claro":["#892122","#b0514c","#d48079","#f6b0aa","#f0f0f0","#a4c7fa","#719cdc","#4172ba","#104a97"],"oscuro":["#fdaba4","#de7b74","#aa5a54","#773c38","#2e2e2e","#32507d","#4c75b2","#699ce8","#a1c6fe"]},
  {"id":"azul-ambar","nombre":"Azul y ámbar (propia)","baja":"azul","sube":"ámbar","claro":["#174a92","#4673b6","#749cd8","#a6c7f7","#f0f0f0","#ebb993","#c98b5b","#a45f21","#743c00"],"oscuro":["#a2c6fc","#6d9de3","#4f75ae","#34507a","#2e2e2e","#6f4421","#a06534","#d1884e","#fdb175"]},
  {"id":"azul-granate","nombre":"Azul y granate (propia)","baja":"azul","sube":"granate","claro":["#104a97","#4172ba","#719cdc","#a4c7fa","#f0f0f0","#f5afb3","#d47e85","#af505b","#891f34"],"oscuro":["#a1c6fe","#699ce8","#4c75b2","#32507d","#2e2e2e","#763b41","#a95860","#dd7982","#fdaab0"]},
  {"id":"morado-verde","nombre":"Morado y verde (propia)","baja":"morado","sube":"verde","claro":["#67327d","#8c5ca1","#b288c5","#d8b6e8","#f0f0f0","#a3d3a8","#6fac77","#3c854a","#085d24"],"oscuro":["#e4aafe","#b685cd","#8a629c","#60426d","#2e2e2e","#2f5b37","#488452","#66af72","#87db94"]},
  {"id":"naranja-indigo","nombre":"Naranja e índigo (propia)","baja":"naranja","sube":"índigo","claro":["#763b06","#a55e26","#ca8a5d","#edb895","#f0f0f0","#bfbef5","#9492d6","#6c67b3","#483e90"],"oscuro":["#ffaf78","#d28751","#a16437","#704323","#2e2e2e","#4c4979","#6f6bac","#9490e0","#bdbcfd"]},
  {"id":"oliva-magenta","nombre":"Oliva y magenta (propia)","baja":"oliva","sube":"magenta","claro":["#415608","#637e29","#8ca560","#b9ce97","#f0f0f0","#ecb0cc","#c981a3","#a4547c","#7e2757"],"oscuro":["#b1d372","#8ba854","#677e39","#465724","#2e2e2e","#6f3d56","#a05b7d","#d17ca5","#fea4cf"]},
  {"id":"puor","nombre":"PuOr (ColorBrewer)","baja":"naranja","sube":"morado","claro":["#542788","#8073ac","#b2abd2","#d8daeb","#f7f7f7","#fee0b6","#fdb863","#e08214","#b35806"],"oscuro":["#d4bdfe","#9387c1","#645d80","#3f414e","#2e2e2e","#4e350d","#704707","#a86008","#db7d3b"]},
  {"id":"brbg","nombre":"BrBG (ColorBrewer)","baja":"café","sube":"verde azulado","claro":["#8c510a","#bf812d","#dfc27d","#f6e8c3","#f5f5f5","#c7eae5","#80cdc1","#35978f","#01665e"],"oscuro":["#f1af73","#ba7c27","#6c530a","#423716","#2e2e2e","#264441","#196d63","#49a8a0","#8cdcd2"]},
  {"id":"rdbu","nombre":"RdBu (ColorBrewer)","baja":"rojo","sube":"azul","claro":["#b2182b","#d6604d","#f4a582","#fddbc7","#f7f7f7","#d1e5f0","#92c5de","#4393c3","#2166ac"],"oscuro":["#feb5b1","#e8705c","#964f2e","#533828","#2e2e2e","#33434c","#396a81","#52a2d3","#9dcafd"]},
  {"id":"prgn","nombre":"PRGn (ColorBrewer)","baja":"morado","sube":"verde","claro":["#762a83","#9970ab","#c2a5cf","#e7d4e8","#f7f7f7","#d9f0d3","#a6dba0","#5aae61","#1b7837"],"oscuro":["#f3adff","#ab82be","#765c82","#4d3e4e","#2e2e2e","#2d3f28","#2e5f2a","#409449","#75cb85"]},
  {"id":"cafe-azul","nombre":"Café y azul (la de hoy)","baja":"café","sube":"azul","claro":["#6e3602","#9e5107","#c37b48","#ecaa7d","#e8e6e1","#90bef9","#5e91d2","#306aaf","#00468c"],"oscuro":["#f6c6a6","#dc9e74","#bf743d","#974c01","#4a4a45","#1f63b1","#568bcf","#85b1e9","#b3d4ff"]}
];

export const CATEGORIAS = [
  {"id":"trio-propio","nombre":"Trío propio","claro":["#09978b","#95175f","#a88d14"],"oscuro":["#11afa2","#b33879","#897310"]},
  {"id":"trio-ciruela","nombre":"Trío para ciruela","claro":["#05816b","#507adf","#879f13"],"oscuro":["#1ab194","#355bbd","#5b6c03"]},
  {"id":"trio-frio","nombre":"Trío sin verde","claro":["#1256b2","#95175f","#a88d14"],"oscuro":["#1d60bc","#ac3273","#897310"]},
  {"id":"trio-ambar","nombre":"Trío para ámbar","claro":["#119d97","#951d52","#65389f"],"oscuro":["#20aea7","#b03968","#8459c3"]},
  {"id":"trio-granate","nombre":"Trío para granate","claro":["#1a9e91","#ab8215","#65389f"],"oscuro":["#13a598","#9d770d","#7b50b9"]},
  {"id":"trio-verde","nombre":"Trío para verde","claro":["#509dfc","#f98f3a","#e86b97"],"oscuro":["#186bc5","#c96805","#b03968"]},
  {"id":"trio-indigo","nombre":"Trío para índigo","claro":["#199388","#8e2269","#a69300"],"oscuro":["#11afa2","#a83c81","#847510"]},
  {"id":"trio-magenta","nombre":"Trío para magenta","claro":["#1174b5","#81420a","#0ca175"],"oscuro":["#0971b1","#974c00","#0f7555"]},
  {"id":"gobierno-uk","nombre":"Gobierno británico","claro":["#12436D","#28A197","#801650","#F46A25","#3D3D3D","#A285D1"],"oscuro":["#12436D","#28A197","#801650","#F46A25","#3D3D3D","#A285D1"]},
  {"id":"okabe-ito","nombre":"Okabe e Ito","claro":["#E69F00","#56B4E9","#009E73","#F0E442","#0072B2","#D55E00","#CC79A7","#000000"],"oscuro":["#E69F00","#56B4E9","#009E73","#F0E442","#0072B2","#D55E00","#CC79A7","#000000"]},
  {"id":"tol-bright","nombre":"Paul Tol, bright","claro":["#4477AA","#EE6677","#228833","#CCBB44","#66CCEE","#AA3377"],"oscuro":["#4477AA","#EE6677","#228833","#CCBB44","#66CCEE","#AA3377"]},
  {"id":"tol-muted","nombre":"Paul Tol, muted","claro":["#CC6677","#332288","#DDCC77","#117733","#88CCEE","#882255","#44AA99","#999933","#AA4499"],"oscuro":["#CC6677","#332288","#DDCC77","#117733","#88CCEE","#882255","#44AA99","#999933","#AA4499"]},
  {"id":"observable10","nombre":"observable10","claro":["#4269d0","#efb118","#ff725c","#6cc5b0","#3ca951","#ff8ab7","#a463f2","#97bbf5","#9c6b4e","#9498a0"],"oscuro":["#4269d0","#efb118","#ff725c","#6cc5b0","#3ca951","#ff8ab7","#a463f2","#97bbf5","#9c6b4e","#9498a0"]},
  {"id":"tableau10","nombre":"Tableau 10","claro":["#4e79a7","#f28e2c","#e15759","#76b7b2","#59a14f","#edc949","#af7aa1","#ff9da7","#9c755f","#bab0ab"],"oscuro":["#4e79a7","#f28e2c","#e15759","#76b7b2","#59a14f","#edc949","#af7aa1","#ff9da7","#9c755f","#bab0ab"]},
  {"id":"dark2","nombre":"Dark2 (ColorBrewer)","claro":["#1b9e77","#d95f02","#7570b3","#e7298a","#66a61e","#e6ab02","#a6761d","#666666"],"oscuro":["#1b9e77","#d95f02","#7570b3","#e7298a","#66a61e","#e6ab02","#a6761d","#666666"]},
  {"id":"trio-hoy","nombre":"Trío de hoy","claro":["#673c83","#2474cf","#069fa6"],"oscuro":["#ad70d7","#025eb8","#028f95"]}
];

export const SEXO = [
  {"id":"del-trio","nombre":"Los dos primeros del trío","derivado":true},
  {"id":"morado-verde","nombre":"Morado y verde (propia)","claro":["#794db6","#2f8d39"],"oscuro":["#a17adf","#54b05a"]},
  {"id":"magenta-verdeazul","nombre":"Magenta y verde azulado (del trío)","claro":["#95175f","#09978b"],"oscuro":["#b33879","#11afa2"]},
  {"id":"sexo-hoy","nombre":"Azul rey y turquesa (la de hoy)","claro":["#1b4ba9","#06a295"],"oscuro":["#3769ca","#04a598"]}
];

export const SISTEMAS = [
  {"id":"azul","tema":"Azul","recomendado":true,"magnitud":"azul-profundo","cambio":"naranja-azul","categorias":"trio-propio","sexo":"del-trio"},
  {"id":"indigo","tema":"Índigo","magnitud":"indigo","cambio":"naranja-indigo","categorias":"trio-indigo","sexo":"del-trio"},
  {"id":"ciruela","tema":"Ciruela","magnitud":"ciruela","cambio":"naranja-ciruela","categorias":"trio-ciruela","sexo":"del-trio"},
  {"id":"magenta","tema":"Magenta","magnitud":"magenta","cambio":"oliva-magenta","categorias":"trio-magenta","sexo":"del-trio"},
  {"id":"granate","tema":"Granate","magnitud":"granate","cambio":"azul-granate","categorias":"trio-granate","sexo":"del-trio"},
  {"id":"ambar","tema":"Ámbar","magnitud":"ambar","cambio":"azul-ambar","categorias":"trio-ambar","sexo":"del-trio"},
  {"id":"verde","tema":"Verde","magnitud":"verde-bosque","cambio":"morado-verde","categorias":"trio-verde","sexo":"del-trio"},
  {"id":"petroleo","tema":"Petróleo","magnitud":"verde-agua","cambio":"cafe-verdeazul","categorias":"trio-frio","sexo":"del-trio"}
];

export const GRISES = {"comparacion":{"claro":"#9a978f","oscuro":"#6b6966"},"contexto":{"claro":"#b9b6ae","oscuro":"#5c5b56"}};
