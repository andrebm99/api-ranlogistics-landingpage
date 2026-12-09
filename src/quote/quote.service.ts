import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { createHash } from 'node:crypto';
import { Resend } from 'resend';
import { dynamodb } from '../aws-config/dynamoDB_ranlogistics.js';
import { CreateQuoteDto } from './dto/create-quote.dto.js';
import { QuoteResponseDto } from './dto/quote-response.dto.js';
import type { DatosQuote, Quote } from './entities/quote.entity.js';
import { buildQuoteEmail } from './quote-email.template.js';

@Injectable()
export class QuoteService {
  private readonly logger = new Logger(QuoteService.name);

  constructor(private readonly config: ConfigService) {}

  async create(id: string, dto: CreateQuoteDto): Promise<QuoteResponseDto> {
    const tabla = this.getTableQuote();
    await this.verifyRecaptcha(dto.recaptchaToken);

    const quote = await this.save(tabla, this.buildQuote(id, dto));
    if (!quote.notificadoEn) await this.notify(tabla, quote);

    return { id: quote.id, creadoEn: quote.creadoEn };
  }

  private getTableQuote(): string {
    const tabla = this.config.get<string>('TABLE_QUOTE');
    if (!tabla) {
      this.logger.error('Falta TABLE_QUOTE');
      throw new ServiceUnavailableException(
        'El envío no está disponible en este momento.',
      );
    }
    return tabla;
  }

  private buildQuote(id: string, dto: CreateQuoteDto): Quote {
    const datos: DatosQuote = {
      tipoSolicitud: dto.tipoSolicitud,
      nombres: dto.nombres,
      apellidos: dto.apellidos,
      email: dto.email,
      telefono: dto.telefono,
      aceptaContacto: dto.aceptaContacto,
      ...(dto.empresa && { empresa: dto.empresa }),
      ...(dto.ruc && { ruc: dto.ruc }),
      ...(dto.mensaje && { mensaje: dto.mensaje }),
      ...(dto.tipoSolicitud === 'cotizacion' && {
        servicio: dto.servicio!,
        origen: dto.origen!,
        destino: dto.destino!,
        mercancia: dto.mercancia!,
        ...(dto.pesoKg !== undefined && { pesoKg: dto.pesoKg }),
        ...(dto.volumenM3 !== undefined && { volumenM3: dto.volumenM3 }),
      }),
    };

    return {
      ...datos,
      id,
      huella: createHash('sha256').update(JSON.stringify(datos)).digest('hex'),
      creadoEn: new Date().toISOString(),
    };
  }

  private async verifyRecaptcha(token: string) {
    const secret = this.config.get<string>('RECAPTCHA_SECRET_KEY');
    const hostname = this.config.get<string>('QUOTE_RECAPTCHA_HOSTNAME');

    if (!secret || !hostname) {
      this.logger.error('Falta configuración de reCAPTCHA para cotizaciones');
      throw new ServiceUnavailableException(
        'La verificación no está disponible.',
      );
    }

    let data: { success?: boolean; hostname?: string };
    try {
      const response = await fetch(
        'https://www.google.com/recaptcha/api/siteverify',
        {
          method: 'POST',
          body: new URLSearchParams({ secret, response: token }),
          signal: AbortSignal.timeout(3500),
        },
      );
      if (!response.ok) throw new Error('reCAPTCHA no disponible');
      data = (await response.json()) as typeof data;
    } catch {
      this.logger.warn('No se pudo consultar reCAPTCHA para cotizaciones');
      throw new ServiceUnavailableException(
        'No se pudo completar la verificación.',
      );
    }

    if (data?.success !== true || data.hostname !== hostname) {
      throw new BadRequestException(
        'Completa nuevamente la verificación de reCAPTCHA.',
      );
    }
  }

  private async save(tabla: string, quote: Quote): Promise<Quote> {
    try {
      await dynamodb.send(
        new PutCommand({
          TableName: tabla,
          Item: quote,
          ConditionExpression: 'attribute_not_exists(id)',
        }),
      );
      return quote;
    } catch (error) {
      if (
        !(error instanceof Error) ||
        error.name !== 'ConditionalCheckFailedException'
      ) {
        throw this.storageError(quote.id);
      }
    }

    const existente = await this.findOneById(tabla, quote.id);
    if (existente.huella !== quote.huella) {
      throw new ConflictException('La clave ya se usó con otros datos.');
    }
    return existente;
  }

  private async findOneById(tabla: string, id: string): Promise<Quote> {
    try {
      const result = await dynamodb.send(
        new GetCommand({ TableName: tabla, Key: { id }, ConsistentRead: true }),
      );
      if (result.Item) return result.Item as Quote;
    } catch {
      throw this.storageError(id);
    }
    throw this.storageError(id);
  }

  private storageError(id: string) {
    this.logger.error(`No se pudo guardar o recuperar la solicitud ${id}`);
    return new ServiceUnavailableException(
      'No se pudo registrar la solicitud. Inténtalo nuevamente.',
    );
  }

  private async notify(tabla: string, quote: Quote) {
    try {
      const apiKey = this.config.get<string>('API_RESEND');
      const from = this.config.get<string>('QUOTE_EMAIL_FROM');
      if (!apiKey || !from) throw new Error('Falta configuración de correo');

      const { error } = await new Resend(apiKey).emails.send(
        { from, to: quote.email, ...buildQuoteEmail(quote) },
        { idempotencyKey: `quote/${quote.id}` },
      );

      if (error) throw new Error('Resend rechazó la notificación');

      await dynamodb.send(
        new UpdateCommand({
          TableName: tabla,
          Key: { id: quote.id },
          UpdateExpression:
            'SET notificadoEn = if_not_exists(notificadoEn, :fecha)',
          ConditionExpression: 'attribute_exists(id)',
          ExpressionAttributeValues: { ':fecha': new Date().toISOString() },
        }),
      );
    } catch {
      this.logger.error(
        `No se pudo confirmar la notificación de la solicitud ${quote.id}`,
      );
      throw new ServiceUnavailableException(
        `Tu solicitud ${quote.id} está registrada. Reintenta para confirmar el envío.`,
      );
    }
  }
}
