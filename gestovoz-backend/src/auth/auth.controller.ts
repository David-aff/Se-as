
import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  iniciarSesion(
    @Body('correo') correo: string,
    @Body('contrasena') contrasena: string,
  ) {
    return this.authService.iniciarSesion(correo, contrasena);
  }
}
