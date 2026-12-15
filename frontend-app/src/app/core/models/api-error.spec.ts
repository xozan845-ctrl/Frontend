import { HttpErrorResponse } from '@angular/common/http';
import { isSubscriptionRequiredError, toUserMessage } from './api-error';

describe('toUserMessage', () => {
  it('debe traducir el 409 a un mensaje de negocio', () => {
    const message = toUserMessage(new HttpErrorResponse({ status: 409 }), 'fallback');

    expect(message).toBe('Ya tienes una tienda creada.');
  });

  it('debe traducir el 403 a un mensaje de rol', () => {
    const message = toUserMessage(new HttpErrorResponse({ status: 403 }), 'fallback');

    expect(message).toBe('Necesitas una cuenta de vendedor para esta acción.');
  });

  it('debe traducir el 400 a un mensaje de datos', () => {
    const message = toUserMessage(new HttpErrorResponse({ status: 400 }), 'fallback');

    expect(message).toBe('Revisa los datos e inténtalo de nuevo.');
  });

  it('debe traducir el estado 0 a un mensaje de conexión', () => {
    const message = toUserMessage(new HttpErrorResponse({ status: 0 }), 'fallback');

    expect(message).toContain('No pudimos conectar con el servidor');
  });

  it('debe usar el fallback para otros códigos HTTP', () => {
    const message = toUserMessage(new HttpErrorResponse({ status: 500 }), 'fallback');

    expect(message).toBe('fallback');
  });

  it('debe usar el mensaje del Error cuando no es HTTP', () => {
    const message = toUserMessage(new Error('boom'), 'fallback');

    expect(message).toBe('boom');
  });

  it('debe usar el fallback cuando el error no trae mensaje', () => {
    const message = toUserMessage({}, 'fallback');

    expect(message).toBe('fallback');
  });

  it('debe preferir el mensaje del backend cuando viene en el cuerpo', () => {
    const message = toUserMessage(
      new HttpErrorResponse({
        status: 400,
        error: {
          codigo: 'NOMBRE_INVALIDO',
          mensaje: 'El nombre de la tienda debe tener entre 2 y 100 caracteres.',
        },
      }),
      'fallback',
    );

    expect(message).toBe('El nombre de la tienda debe tener entre 2 y 100 caracteres.');
  });

  it('debe usar el mapeo por código cuando el mensaje del backend está vacío', () => {
    const message = toUserMessage(
      new HttpErrorResponse({ status: 409, error: { codigo: 'CONFLICTO', mensaje: '   ' } }),
      'fallback',
    );

    expect(message).toBe('Ya tienes una tienda creada.');
  });
});

describe('isSubscriptionRequiredError', () => {
  it('debe detectar el 402 y el código SUSCRIPCION_REQUERIDA', () => {
    expect(
      isSubscriptionRequiredError(
        new HttpErrorResponse({
          status: 402,
          error: { codigo: 'SUSCRIPCION_REQUERIDA', mensaje: 'Requiere plan.' },
        }),
      ),
    ).toBe(true);
    expect(
      isSubscriptionRequiredError(
        new HttpErrorResponse({ status: 400, error: { codigo: 'SUSCRIPCION_REQUERIDA' } }),
      ),
    ).toBe(true);
    expect(isSubscriptionRequiredError(new HttpErrorResponse({ status: 500 }))).toBe(false);
    expect(isSubscriptionRequiredError(new Error('plan'))).toBe(false);
  });
});
