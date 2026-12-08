import { ConfigService } from '@nestjs/config';
import { GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dynamodb } from '../aws-config/dynamoDB_ranlogistics.js';
import { CreateQuoteDto } from './dto/create-quote.dto.js';
import { QuoteService } from './quote.service.js';

const { sendEmail } = vi.hoisted(() => ({ sendEmail: vi.fn() }));
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: sendEmail };
  },
}));

const id = '1a9dc7ce-42ee-4e7a-9642-865c34763699';
const contacto = {
  nombres: ' Ana ',
  apellidos: 'Díaz',
  email: 'ana@example.com',
  telefono: '+51 977 800 335',
  empresa: '',
  ruc: ' ',
  aceptaContacto: true,
  recaptchaToken: 'captcha',
};

const asesoria = {
  ...contacto,
  tipoSolicitud: 'asesoria',
  mensaje: 'Quiero consultar sobre importaciones.',
};

const cotizacion = {
  ...contacto,
  tipoSolicitud: 'cotizacion',
  servicio: 'Transporte aéreo',
  origen: 'Lima',
  destino: 'Quito',
  mercancia: 'Textiles',
  pesoKg: '0.5',
  volumenM3: '',
};

describe('CreateQuoteDto', () => {
  it('valida ambas modalidades y transforma las medidas del formulario', async () => {
    const dto = plainToInstance(CreateQuoteDto, cotizacion);
    expect(await validate(dto)).toEqual([]);
    expect(dto.pesoKg).toBe(0.5);
    expect(dto.volumenM3).toBeUndefined();
    expect(dto.nombres).toBe('Ana');
    expect(await validate(plainToInstance(CreateQuoteDto, asesoria))).toEqual(
      [],
    );
  });

  it('rechaza campos obligatorios vacíos, medidas inválidas y consentimiento falso', async () => {
    const dto = plainToInstance(CreateQuoteDto, {
      ...cotizacion,
      destino: ' ',
      pesoKg: '-1',
      ruc: '123',
      aceptaContacto: false,
    });
    const errores = await validate(dto);
    expect(errores.map(({ property }) => property).sort()).toEqual([
      'aceptaContacto',
      'destino',
      'pesoKg',
      'ruc',
    ]);
    const sinMensaje = plainToInstance(CreateQuoteDto, {
      ...asesoria,
      mensaje: '',
    });
    expect(
      (await validate(sinMensaje)).map(({ property }) => property),
    ).toEqual(['mensaje']);
  });
});

describe('QuoteService', () => {
  const service = new QuoteService(
    new ConfigService({
      TABLE_QUOTE: 'test-quotes',
      RECAPTCHA_SECRET_KEY: 'test-secret',
      QUOTE_RECAPTCHA_HOSTNAME: 'example.com',
      API_RESEND: 'test-key',
      QUOTE_EMAIL_FROM: 'notificaciones@example.com',
    }),
  );

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    sendEmail.mockReset();
  });

  it('rechaza un captcha de otro dominio antes de guardar', async () => {
    const send = vi.spyOn(dynamodb, 'send').mockResolvedValue({});
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({ success: true, hostname: 'otro.example.com' }),
      ),
    );

    await expect(
      service.create(id, plainToInstance(CreateQuoteDto, asesoria)),
    ).rejects.toMatchObject({ status: 400 });
    expect(send).not.toHaveBeenCalled();
  });

  it('recupera una solicitud guardada al reintentar una notificación fallida', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({ success: true, hostname: 'example.com' }),
      ),
    );
    const send = vi.spyOn(dynamodb, 'send').mockResolvedValueOnce({});
    sendEmail.mockResolvedValueOnce({
      error: { message: 'Servicio no disponible' },
    });
    const dto = plainToInstance(CreateQuoteDto, {
      ...asesoria,
      mensaje: 'Carga <urgente> & frágil',
    });
    await expect(service.create(id, dto)).rejects.toMatchObject({
      status: 503,
    });
    const [put] = send.mock.calls[0] as [PutCommand];
    expect(put.input.Item).not.toHaveProperty('recaptchaToken');
    expect(put.input.ConditionExpression).toBe('attribute_not_exists(id)');

    const conflicto = Object.assign(new Error(), {
      name: 'ConditionalCheckFailedException',
    });
    send
      .mockRejectedValueOnce(conflicto)
      .mockResolvedValueOnce({ Item: put.input.Item })
      .mockResolvedValueOnce({});
    sendEmail.mockResolvedValueOnce({ error: null });

    await expect(service.create(id, dto)).resolves.toEqual({
      id,
      creadoEn: put.input.Item?.creadoEn,
    });
    expect(sendEmail).toHaveBeenLastCalledWith(
      expect.objectContaining({
        to: dto.email,
        html: expect.stringContaining('Carga &lt;urgente&gt; &amp; frágil'),
        text: expect.stringContaining('Carga <urgente> & frágil'),
      }),
      { idempotencyKey: `quote/${id}` },
    );
    expect(send.mock.calls[2][0]).toBeInstanceOf(GetCommand);
    expect(send.mock.calls[3][0]).toBeInstanceOf(UpdateCommand);
    expect(
      sendEmail.mock.calls.map(([, options]) => options.idempotencyKey),
    ).toEqual([`quote/${id}`, `quote/${id}`]);
  });
});
