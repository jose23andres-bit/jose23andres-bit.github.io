'use strict';
const test = require('node:test');
const assert = require('node:assert');
const G = require('../../nexo/contact-guard.js');

// Deben BLOQUEARSE
const BLOCK = [
  'mi correo es ana@gmail.com',
  'ana arroba gmail punto com',
  'ana (at) gmail',
  'ana[at]hotmail',
  'escríbeme a ana.perez arroba outlook',
  'llámame al 612345678',
  'mi número es 612 345 678',
  '+34 612 345 678',
  '612-345-678',
  '612.345.678',
  '(612) 345 678',
  '6 1 2 3 4 5 6 7 8',
  'seis uno dos tres cuatro cinco seis siete ocho',
  'Seis Uno Dos 3 4 5 6 7 8',
  'seis seis seis siete siete siete ocho ocho ocho',
  'mi whatsapp',
  'hablamos por WhatsApp',
  'escríbeme por insta',
  'te paso mi telegram',
  'dame tu wasap',
  'mi móvil es el de siempre',
  'te paso mi teléfono',
  'llámame cuando puedas',
  'www.mipagina.es',
  'visita bit.ly/xyz',
  't.me/usuario',
  'https://wa.me/34612345678',
  '@ana_pisos',
  'ana punto es',
  'mi mail',
  'tu e-mail porfa',
  'dame tu correo electrónico',
  'hola ＠ gmail',
  '６１２３４５６７８',
  'el 6\u200b1\u200b2 345 678',
  'ana@\u200bgmail.com',
];

// Deben PASAR (conversación normal de reservas)
const PASS = [
  'Hola, quiero reservar del 12/06/2027 al 19/06/2027',
  'Entrada el 2027-06-12 y salida 2027-06-19',
  'Llegaría el 1/7 y me iría el 15/7',
  'La tarde del 12.06 me va bien',
  'el 12-06-2027 por la mañana',
  'El precio es 580 € al mes',
  'La fianza son 1.200 euros',
  'Son 450 euros por 3 noches',
  'Llegamos a las 18:30',
  'Somos 2 personas y 1 perro',
  'Tengo 3 maletas grandes',
  'dos adultos y un niño',
  'del 5 al 8 de julio',
  'Estoy en el piso 3 puerta 12',
  'calle de Alcalá 123, 28009 Madrid',
  'Habitación de 14 m2 con baño privado',
  'wifi de fibra 600 Mb incluido',
  'resérvalo para 30 días',
  '¿Está cerca del metro? Perfecto, gracias',
  '¿Y cerca de Correos?',
  'Hay ascensor y aire acondicionado',
  'Quedamos así entonces, un saludo',
  'Podemos hablar por aquí del horario de entrada',
  'Necesito una factura de la estancia',
  'tres noches, del 3 al 6',
  '',
  '   ',
];

test('bloquea datos de contacto', () => {
  const fallos = BLOCK.filter(t => G.check(t) === null);
  assert.deepStrictEqual(fallos, [], 'No se bloquearon: ' + JSON.stringify(fallos));
});

test('deja pasar una conversación normal', () => {
  const fallos = PASS.filter(t => G.check(t) !== null).map(t => t + ' → ' + G.check(t));
  assert.deepStrictEqual(fallos, [], 'Bloqueos indebidos: ' + JSON.stringify(fallos));
});

test('las listas de acentos tienen la misma longitud', () => {
  assert.strictEqual([...G.ACC_FROM].length, [...G.ACC_TO].length);
});

test('texto nulo o indefinido no falla', () => {
  assert.strictEqual(G.check(null), null);
  assert.strictEqual(G.check(undefined), null);
});
