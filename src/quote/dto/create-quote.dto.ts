import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  Equals,
  IsDefined,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

const tiposSolicitud = ['cotizacion', 'asesoria'] as const;

const servicios = [
  'Marítimo FCL — contenedor completo',
  'Marítimo LCL — carga compartida',
  'Transporte aéreo',
  'Agenciamiento de aduanas',
  'Transporte nacional',
  'Almacenaje y depósito',
  'Seguros de transporte',
  'Otro servicio',
] as const;

const paraCotizacion = (dto: CreateQuoteDto) =>
  dto.tipoSolicitud === 'cotizacion';

const trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );

function texto(maxLength: number) {
  return applyDecorators(trim(), IsString(), MaxLength(maxLength));
}

function medida() {
  return applyDecorators(
    ApiPropertyOptional({ type: Number, minimum: 0.001 }),
    Transform(({ value }: { value: unknown }) => {
      if (typeof value !== 'string') return value;
      const texto = value.trim();
      if (texto === '') return undefined;
      return /^(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(texto)
        ? Number(texto)
        : value;
    }),
    ValidateIf((_: CreateQuoteDto, value: unknown) => value !== undefined),
    IsNumber(),
    Min(0.001),
  );
}

export class CreateQuoteDto {
  @ApiProperty({ enum: tiposSolicitud })
  @IsIn(tiposSolicitud)
  tipoSolicitud: (typeof tiposSolicitud)[number];

  @ApiProperty({ maxLength: 100 })
  @texto(100)
  @IsNotEmpty()
  nombres: string;

  @ApiProperty({ maxLength: 100 })
  @texto(100)
  @IsNotEmpty()
  apellidos: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @ValidateIf((_: CreateQuoteDto, value: unknown) => value !== undefined)
  @texto(100)
  empresa?: string;

  @ApiPropertyOptional({
    description: 'Vacío o 11 dígitos',
    example: '20123456789',
  })
  @ValidateIf(
    (_: CreateQuoteDto, value: unknown) => value !== undefined && value !== '',
  )
  @trim()
  @Matches(/^\d{11}$/, { message: 'ruc debe tener 11 dígitos' })
  ruc?: string;

  @ApiProperty({ format: 'email', maxLength: 254 })
  @texto(254)
  @IsEmail()
  email: string;

  @ApiProperty({ example: '+51 977 800 335', maxLength: 100 })
  @texto(100)
  @Matches(/^\+?(?:[\s().-]*\d){7,15}[\s().-]*$/, {
    message: 'telefono debe tener entre 7 y 15 dígitos',
  })
  telefono: string;

  @ApiPropertyOptional({
    enum: servicios,
    description: 'Obligatorio para cotización',
  })
  @ValidateIf(
    (dto: CreateQuoteDto, value: unknown) =>
      paraCotizacion(dto) || (value !== undefined && value !== ''),
  )
  @trim()
  @IsIn(servicios)
  servicio?: (typeof servicios)[number];

  @ApiPropertyOptional({
    maxLength: 150,
    description: 'Obligatorio para cotización',
  })
  @ValidateIf(
    (dto: CreateQuoteDto, value: unknown) =>
      paraCotizacion(dto) || (value !== undefined && value !== ''),
  )
  @texto(150)
  @IsNotEmpty()
  origen?: string;

  @ApiPropertyOptional({
    maxLength: 150,
    description: 'Obligatorio para cotización',
  })
  @ValidateIf(
    (dto: CreateQuoteDto, value: unknown) =>
      paraCotizacion(dto) || (value !== undefined && value !== ''),
  )
  @texto(150)
  @IsNotEmpty()
  destino?: string;

  @ApiPropertyOptional({
    maxLength: 150,
    description: 'Obligatorio para cotización',
  })
  @ValidateIf(
    (dto: CreateQuoteDto, value: unknown) =>
      paraCotizacion(dto) || (value !== undefined && value !== ''),
  )
  @texto(150)
  @IsNotEmpty()
  mercancia?: string;

  @medida()
  pesoKg?: number;

  @medida()
  volumenM3?: number;

  @ApiPropertyOptional({
    maxLength: 2000,
    description: 'Obligatorio para asesoría',
  })
  @ValidateIf(
    (dto: CreateQuoteDto, value: unknown) =>
      dto.tipoSolicitud === 'asesoria' || (value !== undefined && value !== ''),
  )
  @texto(2000)
  @IsNotEmpty()
  mensaje?: string;

  @ApiProperty({ type: Boolean, example: true })
  @Equals(true, { message: 'Debes autorizar el contacto' })
  aceptaContacto: true;

  @ApiProperty({ maxLength: 4096, description: 'Token de reCAPTCHA v2' })
  @IsDefined()
  @texto(4096)
  @IsNotEmpty()
  recaptchaToken: string;
}
