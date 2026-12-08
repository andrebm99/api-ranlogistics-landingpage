import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiHeader,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { isUUID } from 'class-validator';
import { QuoteService } from './quote.service.js';
import { CreateQuoteDto } from './dto/create-quote.dto.js';
import { QuoteResponseDto } from './dto/quote-response.dto.js';

@ApiTags('Cotizaciones y asesorías')
@Controller('quote')
export class QuoteController {
  constructor(private readonly quoteService: QuoteService) {}

  @Post()
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  )
  @ApiOperation({ summary: 'Registrar y notificar una cotización o asesoría' })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
    description:
      'UUID v4 estable para reintentos de la misma solicitud. Cada intento requiere un token nuevo de reCAPTCHA.',
  })
  @ApiCreatedResponse({ type: QuoteResponseDto })
  @ApiBadRequestResponse({
    description: 'Formulario, clave de idempotencia o reCAPTCHA inválidos',
  })
  @ApiConflictResponse({ description: 'La clave ya se usó con otros datos' })
  @ApiServiceUnavailableResponse({
    description: 'No se pudo completar el envío. Reintenta con la misma clave.',
  })
  create(
    @Headers('idempotency-key') id: string | undefined,
    @Body() createQuoteDto: CreateQuoteDto,
  ): Promise<QuoteResponseDto> {
    if (typeof id !== 'string' || !isUUID(id, '4')) {
      throw new BadRequestException('Idempotency-Key debe ser un UUID v4.');
    }
    return this.quoteService.create(id.toLowerCase(), createQuoteDto);
  }
}
