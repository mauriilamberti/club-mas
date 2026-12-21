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
