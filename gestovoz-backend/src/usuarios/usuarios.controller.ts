
import {
  Body,
  Controller,
  Post,
  Get,
  UseGuards,
  Req,
} from '@nestjs/common';
import { UsuariosService } from './usuarios.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth/jwt-auth.guard';

@Controller('usuarios')
export class UsuariosController {
  constructor(
    private readonly usuariosService: UsuariosService,
  ) {}

  @Post('registro')
  registrar(
    @Body('nombre') nombre: string,
    @Body('correo') correo: string,
    @Body('contrasena') contrasena: string,
  ) {
    return this.usuariosService.crear(
      nombre,
      correo,
      contrasena,
    );
  }

  @Get('perfil')
  @UseGuards(JwtAuthGuard)
  obtenerPerfil(@Req() request: any) {
    return {
      mensaje: 'Acceso autorizado',
      usuario: request.usuario,
    };
  }
}
