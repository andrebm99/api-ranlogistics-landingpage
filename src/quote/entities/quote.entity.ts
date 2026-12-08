import type { CreateQuoteDto } from '../dto/create-quote.dto.js';

export type DatosQuote = Omit<CreateQuoteDto, 'recaptchaToken'>;

export type Quote = DatosQuote & {
  id: string;
  huella: string;
  creadoEn: string;
  notificadoEn?: string;
};
