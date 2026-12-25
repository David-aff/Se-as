import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {

  @Output() acceso = new EventEmitter<void>();

  correo = '';
  contrasena = '';
  mostrarContrasena = false;

  iniciarSesion(): void {
    this.acceso.emit();
  }

  crearCuenta(): void {
    alert('Próximamente podrás crear tu cuenta en GestoVoz.');
  }
}