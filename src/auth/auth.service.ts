import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login_dto';
import { RegisterDto } from './dto/register_dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    if (await this.users.findByEmail(dto.email))
      throw new ConflictException('Email already registered');
    const user = await this.users.create({
      ...dto,
      password: await bcrypt.hash(dto.password, 12),
    });
    return this.session(user);
  }

  async login(dto: LoginDto) {
    const user = await this.users.findByEmail(dto.email);
    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.session(user);
  }

  private session(user: { id: string; email: string; name: string | null }) {
    return {
      accessToken: this.jwt.sign({
        sub: user.id,
        email: user.email,
        name: user.name,
      }),
      user: { id: user.id, email: user.email, name: user.name },
    };
  }
}
