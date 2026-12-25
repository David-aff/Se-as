import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private apiUrl = 'http://localhost:3000';

  constructor(private http: HttpClient) {}

  iniciarSesion(correo: string, contrasena: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/login`, {
      correo,
      contrasena
    });
  }

  registrar(nombre: string, correo: string, contrasena: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/usuarios/registro`, {
      nombre,
      correo,
      contrasena
    });
  }
}