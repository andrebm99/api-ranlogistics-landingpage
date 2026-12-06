import { ApiProperty } from "@nestjs/swagger";
import { IsString, MaxLength, MinLength } from "class-validator";

export class CreateQuoteDto {
    
    @ApiProperty({ required: true })
    @IsString()
    service: string;

    @ApiProperty({ required: true })
    @IsString()
    country_and_origin: string;
    
    @ApiProperty({ required: true })
    @IsString()
    country_and_city: string; 
    
    @ApiProperty({ required: true })
    @IsString()
    type_of_merchandise: string;
    
    @ApiProperty({ required: true })
    @IsString()
    estimated_weight: string;
    
    @ApiProperty({ required: true })
    @IsString()
    volume: string;
    
    @ApiProperty({ required: true })
    @IsString()
    first_name: string;
    
    @ApiProperty({ required: true })
    @IsString()
    last_name: string;
        
    @ApiProperty({ required: true })
    @IsString()
    email: string;
    
    @ApiProperty({ required: true })
    @IsString()
    @MinLength(9)
    @MaxLength(13)
    phone_whatsapp: string;
    
    @ApiProperty({ required: true })
    @IsString()
    company_name: string;
    
    @ApiProperty({ required: true })
    @IsString()
    ruc: string;
    
    @ApiProperty({ required: true })
    @IsString()
    additional_details: string;
}
