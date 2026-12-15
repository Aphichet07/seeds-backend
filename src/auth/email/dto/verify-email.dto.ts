import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class VerifyEmailDto {
  @ApiProperty({ description: 'ค่า ?token=… จากลิงก์ในอีเมล' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  token: string;
}
