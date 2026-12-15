import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MaxLength } from 'class-validator';

export class EmailDto {
  @ApiProperty({ example: 'somchai@example.com' })
  @IsEmail()
  @MaxLength(254)
  email: string;
}
