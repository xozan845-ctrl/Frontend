import { DestroyRef, Injector, runInInjectionContext } from '@angular/core';
import { FormControl } from '@angular/forms';
import {
  bindAutoCode,
  generateLowerCode,
  generateNumericCode,
  generateSkuCode,
} from './code-generation.functions';

function bind(options: Parameters<typeof bindAutoCode>[0]): () => void {
  const callbacks: (() => void)[] = [];
  const destroyRef = {
    onDestroy: (callback: () => void) => {
      callbacks.push(callback);
      return () => undefined;
    },
  } as unknown as DestroyRef;
  bindAutoCode(options, destroyRef);
  return () => {
    for (const callback of callbacks) callback();
  };
}

describe('code-generation', () => {
  describe('generateLowerCode', () => {
    it('normaliza acentos, mayúsculas y separadores', () => {
      expect(generateLowerCode('Cajero Ñandú / Turno #1')).toBe('cajero_nandu_turno_1');
      expect(generateLowerCode('Café con leche')).toBe('cafe_con_leche');
    });

    it('antepone un prefijo cuando el nombre empieza por número', () => {
      expect(generateLowerCode('24 horas')).toBe('codigo_24_horas');
      expect(generateLowerCode('2x1')).toBe('codigo_2x1');
    });

    it('devuelve vacío si no hay suficientes letras o no hay texto ASCII', () => {
      expect(generateLowerCode('')).toBe('');
      expect(generateLowerCode('A')).toBe('');
      expect(generateLowerCode('!!! ¿?')).toBe('');
    });

    it('recorta al máximo y elimina guiones bajos finales', () => {
      expect(generateLowerCode('abcdefghij klmnop', 10)).toBe('abcdefghij');
      expect(generateLowerCode('abcdefghij klmnop', 11)).toBe('abcdefghij');
      expect(generateLowerCode('a b', 2)).toBe('');
    });
  });

  describe('generateSkuCode', () => {
    it('genera un SKU en mayúsculas con guiones', () => {
      expect(generateSkuCode('Camisa Polo Talla M')).toBe('CAMISA-POLO-TALLA-M');
      expect(generateSkuCode('Café con leche')).toBe('CAFE-CON-LECHE');
      expect(generateSkuCode('Pijama #2 / Niño')).toBe('PIJAMA-2-NINO');
      expect(generateSkuCode('2x1 Especial')).toBe('2X1-ESPECIAL');
    });

    it('devuelve vacío si no hay al menos dos caracteres alfanuméricos', () => {
      expect(generateSkuCode('')).toBe('');
      expect(generateSkuCode('A')).toBe('');
      expect(generateSkuCode('!!!')).toBe('');
    });

    it('recorta al máximo sin dejar guiones finales', () => {
      expect(generateSkuCode('camisa polo talla m', 10)).toBe('CAMISA-POL');
      expect(generateSkuCode('camisa polo', 7)).toBe('CAMISA');
      expect(generateSkuCode('a b', 2)).toBe('');
    });
  });

  describe('generateNumericCode', () => {
    it('deriva un código numérico estable e ignorando acentos', () => {
      expect(generateNumericCode('')).toBe('');
      expect(generateNumericCode('!!!')).toBe('');
      const first = generateNumericCode('Café Ñandú');
      expect(first).toMatch(/^\d{6}$/);
      expect(generateNumericCode('cafe nandu')).toBe(first);
      expect(generateNumericCode('Caja General')).not.toBe(generateNumericCode('Banco'));
    });

    it('respeta la longitud solicitada y la acota a 10 dígitos', () => {
      expect(generateNumericCode('Caja', 3)).toMatch(/^\d{3}$/);
      expect(generateNumericCode('Caja', 20)).toMatch(/^\d{10}$/);
      expect(generateNumericCode('Caja', 0)).toMatch(/^\d$/);
    });
  });

  describe('bindAutoCode', () => {
    it('autocompleta el código al cambiar el nombre y se limpia al destruir', () => {
      const name = new FormControl('', { nonNullable: true });
      const code = new FormControl('', { nonNullable: true });
      const cleanup = bind({
        triggers: [name],
        code,
        generate: () => generateLowerCode(name.value),
      });

      name.setValue('Cajero');
      expect(code.value).toBe('cajero');
      name.setValue('Cajero de turno');
      expect(code.value).toBe('cajero_de_turno');

      cleanup();
      name.setValue('Otro nombre');
      expect(code.value).toBe('cajero_de_turno');
    });

    it('no pisa una edición manual, pero vuelve a sugerir si el código queda vacío', () => {
      const name = new FormControl('', { nonNullable: true });
      const code = new FormControl('', { nonNullable: true });
      bind({ triggers: [name], code, generate: () => generateSkuCode(name.value) });

      name.setValue('Camisa Polo');
      expect(code.value).toBe('CAMISA-POLO');

      code.setValue('MI-CODIGO');
      name.setValue('Pantalón');
      expect(code.value).toBe('MI-CODIGO');

      code.setValue('');
      name.setValue('Pantalón Nuevo');
      expect(code.value).toBe('PANTALON-NUEVO');
    });

    it('se mantiene alineado si el valor sugerido ya coincide con el campo', () => {
      const name = new FormControl('', { nonNullable: true });
      const code = new FormControl('INICIAL', { nonNullable: true });
      let suggestion = 'INICIAL';
      bind({ triggers: [name], code, generate: () => suggestion });

      name.setValue('x');
      expect(code.value).toBe('INICIAL');

      suggestion = 'SIGUIENTE';
      name.setValue('y');
      expect(code.value).toBe('SIGUIENTE');
    });

    it('respeta el modo edición, controles deshabilitados y valores nulos', () => {
      const name = new FormControl('', { nonNullable: true });
      const code = new FormControl('EXISTENTE', { nonNullable: true });
      let editing = true;
      bind({
        triggers: [name],
        code,
        generate: () => 'NUEVO',
        isEnabled: () => !editing,
      });

      name.setValue('Nombre editado');
      expect(code.value).toBe('EXISTENTE');

      editing = false;
      code.disable();
      name.setValue('Otro nombre');
      expect(code.value).toBe('EXISTENTE');

      const nullableCode = new FormControl<string | null>(null);
      const trigger = new FormControl('', { nonNullable: true });
      bind({
        triggers: [trigger],
        code: nullableCode,
        generate: () => 'GENERADO',
        isEnabled: () => true,
      });
      trigger.setValue('dispara');
      expect(nullableCode.value).toBe('GENERADO');
    });

    it('reacciona a varios controles disparadores', () => {
      const name = new FormControl('', { nonNullable: true });
      const symbology = new FormControl<'EAN13' | 'CODE128'>('EAN13', { nonNullable: true });
      const code = new FormControl('', { nonNullable: true });
      bind({
        triggers: [name, symbology],
        code,
        generate: () => `${name.value}-${symbology.value}`,
      });

      name.setValue('Producto');
      expect(code.value).toBe('Producto-EAN13');
      symbology.setValue('CODE128');
      expect(code.value).toBe('Producto-CODE128');
    });

    it('registra la limpieza en DestroyRef cuando se inyecta por defecto', () => {
      const callbacks: (() => void)[] = [];
      const injector = Injector.create({
        providers: [
          {
            provide: DestroyRef,
            useValue: {
              onDestroy: (callback: () => void) => {
                callbacks.push(callback);
                return () => undefined;
              },
            },
          },
        ],
      });
      const name = new FormControl('', { nonNullable: true });
      const code = new FormControl('', { nonNullable: true });

      runInInjectionContext(injector, () => {
        bindAutoCode({ triggers: [name], code, generate: () => 'AUTO' });
      });
      name.setValue('dispara');
      expect(code.value).toBe('AUTO');

      for (const callback of callbacks) callback();
      name.setValue('otra vez');
      expect(code.value).toBe('AUTO');
    });
  });
});
