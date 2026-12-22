import assert from "node:assert/strict";
import { test } from "node:test";
import { calcularSobrante, comisionDe, metaDesdePresupuesto, nivelSocio, esDeportista } from "../lib/config.ts";

// Las reglas de plata del sitio. Si alguna de estas cuentas cambia sin querer, estas pruebas avisan.

test("la meta publicada es el presupuesto más 18%, redondeada a miles hacia arriba", () => {
  assert.equal(metaDesdePresupuesto(500_000), 590_000);
  assert.equal(metaDesdePresupuesto(100_000), 118_000);
  assert.equal(metaDesdePresupuesto(10_100), 12_000);
});

test("la comisión es 10% de lo que entró en la etapa", () => {
  assert.equal(comisionDe(590_000), 59_000);
  assert.equal(comisionDe(0), 0);
});

test("la comisión no se cobra dos veces sobre el sobrante que vino de la etapa anterior", () => {
  assert.equal(comisionDe(300_000, 100_000), 20_000);
  assert.equal(comisionDe(100_000, 100_000), 0);
  assert.equal(comisionDe(50_000, 100_000), 0);
});

test("el sobrante es lo recaudado menos la comisión y lo gastado, y nunca es negativo", () => {
  assert.equal(calcularSobrante(590_000, 500_000), 31_000);
  assert.equal(calcularSobrante(590_000, 600_000), 0);
  assert.equal(calcularSobrante(300_000, 150_000, 100_000), 130_000);
});

test("con la meta justa y el presupuesto gastado entero, alcanza para la comisión", () => {
  for (const presupuesto of [10_000, 123_456, 500_000, 2_750_000]) {
    const meta = metaDesdePresupuesto(presupuesto);
    assert.ok(meta - comisionDe(meta) >= presupuesto, `presupuesto ${presupuesto}`);
  }
});

test("el nivel de socio depende de a cuántos proyectos distintos aportó", () => {
  assert.equal(nivelSocio(0), null);
  assert.equal(nivelSocio(1)?.nivel, 1);
  assert.equal(nivelSocio(2)?.nivel, 2);
  assert.equal(nivelSocio(3)?.nivel, 2);
  assert.equal(nivelSocio(4)?.nivel, 3);
  assert.equal(nivelSocio(40)?.nivel, 3);
});

test("deportistas y parejas no son clubes", () => {
  assert.ok(esDeportista("deportista"));
  assert.ok(esDeportista("pareja"));
  assert.ok(!esDeportista("club"));
});

test("un dato cifrado se recupera igual y no se lee si fue alterado", async () => {
  const { cifrar, descifrar } = await import("../lib/claves.ts");
  const guardado = cifrar("APP_USR-123-credencial");
  assert.notEqual(guardado, "APP_USR-123-credencial");
  assert.equal(descifrar(guardado), "APP_USR-123-credencial");
  assert.notEqual(cifrar("APP_USR-123-credencial"), guardado);
  const partes = guardado.split(".");
  assert.equal(descifrar([partes[0], partes[1], partes[2].slice(0, -2) + "AA"].join(".")), null);
  assert.equal(descifrar(null), null);
  assert.equal(descifrar("cualquier cosa"), null);
});

test("la comisión que se separa en un pago de Mercado Pago es el 10% del aporte, en pesos enteros", () => {
  assert.equal(comisionDe(5_000), 500);
  assert.equal(comisionDe(1_000), 100);
  assert.equal(comisionDe(2_555), 256);
});
