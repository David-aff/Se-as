
import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './registro.component.html',
  styleUrl: './registro.component.css'
})
export class RegistroComponent {
  @Output() regresar = new EventEmitter<void>();

  nombre = '';
  correo = '';
  contrasena = '';
  confirmarContrasena = '';

  constructor(private authService: AuthService) {}

  crearCuenta(): void {
    if (
      !this.nombre.trim() ||
      !this.correo.trim() ||
      !this.contrasena ||
      !this.confirmarContrasena
    ) {
      alert('Completa todos los campos.');
      return;
    }

    if (this.contrasena !== this.confirmarContrasena) {
      alert('Las contraseñas no coinciden.');
      return;
    }

    if (this.contrasena.length < 6) {
      alert('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    this.authService.registrar(
      this.nombre.trim(),
      this.correo.trim(),
      this.contrasena
    ).subscribe({
      next: () => {
        this.nombre = '';
        this.correo = '';
        this.contrasena = '';
        this.confirmarContrasena = '';

        this.regresar.emit();
      },
      error: (error) => {
        alert(
          error.error?.message ||
          'No se pudo crear la cuenta. Inténtalo nuevamente.'
        );
      }
    });
  }

  volverLogin(): void {
    this.regresar.emit();
  }
}
