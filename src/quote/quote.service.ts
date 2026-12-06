import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { CreateQuoteDto } from './dto/create-quote.dto.js';
import { UpdateQuoteDto } from './dto/update-quote.dto.js';
import { randomUUID } from 'crypto';
import { dynamodb } from '../aws-config/dynamoDB_ranlogistics.js';
import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';

@Injectable()
export class QuoteService {
  private readonly tableQuote = process.env.TABLE_QUOTE;

  private getTableQuote(): string {
    if (!this.tableQuote) {
      throw new InternalServerErrorException('DynamoDB: Tabla de ');
    }

    return this.tableQuote;
  }

  async create(createQuoteDto: CreateQuoteDto) {
    const form = {
      id: randomUUID().split('-')[0],
      service: createQuoteDto.service,
      country_and_origin: createQuoteDto.country_and_origin,
      type_of_merchandise: createQuoteDto.type_of_merchandise,
      estimated_weight: createQuoteDto.estimated_weight,
      volume: createQuoteDto.volume,
      first_name: createQuoteDto.first_name,
      last_name: createQuoteDto.last_name,
      email: createQuoteDto.email,
      phone_whatsapp: createQuoteDto.phone_whatsapp,
      company_name: createQuoteDto.company_name,
      ruc: createQuoteDto.ruc,
      additional_details: createQuoteDto.additional_details,
    };

    try {
      await dynamodb.send(
        new PutCommand({
          TableName: this.getTableQuote(),
          Item: form,
        }),
      );
    } catch (error) {
      console.error('ERROR AL REGISTRAR COTIZACIÓN: ', error);
      throw new InternalServerErrorException(
        'Error al realizar el envio de la cotización y guardarla en la base de datos.',
      );
    }
  }

  async findAll() {
    try {
      const search = await dynamodb.send(
        new ScanCommand({
          TableName: this.getTableQuote(),
        }),
      );

      return search.Items ?? [];
    } catch (error) {
      console.error('FIND ALL ERROR: ', error);
      throw new InternalServerErrorException(
        'Error al listar todas las cotizaciones de la base de datos.',
      );
    }
  }

  async findOne(id: string) {
    try {
      const result = await dynamodb.send(
        new GetCommand({
          TableName: this.tableQuote,
          Key: { id },
        }),
      );

      return result.Item ?? null;
    } catch (error) {
      console.error('SEARCH ERROR: ', error);
      throw new InternalServerErrorException(
        'Error al buscar el mensaje por ID',
      );
    }
  }

  async update(id: string, updateQuoteDto: any) {
    const expressions: string[] = [];
    const values: Record<string, any> = {};
    const names: Record<string, string> = {};

    const fields = [
      'service',
      'country_and_origin',
      'country_and_city',
      'type_of_merchandise',
      'estimated_weight',
      'volume',
      'first_name',
      'last_name',
      'email',
      'phone_whatsapp',
      'company_name',
      'ruc',
      'additional_details'
    ];

    for (const field of fields) {
      const value = updateQuoteDto[field];

      if (field === 'phone' ? !!value : value !== undefined) {
        expressions.push(`#${field} = :${field}`);
        values[`:${field}`] = value;
        names[`#${field}`] = field;
      }
    }

    if (expressions.length === 0) return null;

    try {
      const result = await dynamodb.send(
        new UpdateCommand({
          TableName: this.getTableQuote(),
          Key: { id },
          UpdateExpression: `SET ${expressions.join(', ')}`,
          ExpressionAttributeNames: names,
          ExpressionAttributeValues: values,
          ReturnValues: 'ALL_NEW',
        }),
      );

      return result.Attributes;
    } catch (error) {
      console.error('UPDATE ERROR: ', error);
      throw new InternalServerErrorException(
        `Error al actualizar el formulario de contacto`,
      );
    }
  }

  async remove(id: string) {
    try {
      await dynamodb.send(
        new DeleteCommand({
          TableName: this.tableQuote,
          Key: { id },
        }),
      );
    } catch (error) {
      console.error('DELETE ERROR: ', error);
      throw new InternalServerErrorException(
        'Error al eliminar la cotización.',
      );
    }
  }
}
