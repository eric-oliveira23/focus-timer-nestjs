import {
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateSessionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  title: string;

  @IsInt()
  @Min(60)
  @Max(10800)
  duration: number;
}
