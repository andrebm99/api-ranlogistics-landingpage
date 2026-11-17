import { ApiProperty } from "@nestjs/swagger";
import { IsString } from "class-validator";


export class SignInDto {
    
    @IsString()
    @ApiProperty({ example: 'usuario@gmail.com' })
    email!: string;

    @IsString()
    @ApiProperty({ example: '***********' })
    password!: string;
}