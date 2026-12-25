
import {
  Injectable,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Usuario } from './entities/usuario.entity';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
  ) {}

  async crear(nombre: string, correo: string, contrasena: string) {
    const usuarioExistente = await this.usuarioRepository.findOne({
      where: { correo },
    });

    if (usuarioExistente) {
      throw new ConflictException('El correo ya está registrado');
    }

    const contrasenaHash = await bcrypt.hash(contrasena, 10);

    const usuario = this.usuarioRepository.create({
      nombre,
      correo,
      contrasena: contrasenaHash,
    });

    const usuarioGuardado = await this.usuarioRepository.save(usuario);

    return {
      mensaje: 'Usuario registrado correctamente',
      usuario: {
        id: usuarioGuardado.id,
        nombre: usuarioGuardado.nombre,
        correo: usuarioGuardado.correo,
      },
    };
  }
}
