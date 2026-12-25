
import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  @Output() acceso = new EventEmitter<void>();
  @Output() abrirRegistroEvento = new EventEmitter<void>();

  correo = '';
  contrasena = '';
  mostrarContrasena = false;

  constructor(private authService: AuthService) {}

  iniciarSesion(): void {
    if (!this.correo.trim() || !this.contrasena) {
      alert('Ingresa tu correo y contraseña.');
      return;
    }

    this.authService.iniciarSesion(
      this.correo.trim(),
      this.contrasena
    ).subscribe({
      next: (respuesta) => {
        sessionStorage.setItem('token', respuesta.token);
        sessionStorage.setItem(
          'usuario',
          JSON.stringify(respuesta.usuario)
        );

        this.acceso.emit();
      },
      error: (error) => {
        alert(
          error.error?.message ||
          'No se pudo iniciar sesión. Verifica tus datos.'
        );
      }
    });
  }

  crearCuenta(): void {
    this.abrirRegistroEvento.emit();
  }
}
