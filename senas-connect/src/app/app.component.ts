
import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  ViewChild,
  OnDestroy,
  OnInit
} from '@angular/core';

import {
  HandLandmarker,
  FilesetResolver
} from '@mediapipe/tasks-vision';

import { LoginComponent } from './login/login.component';
import { RegistroComponent } from './registro/registro.component';

interface PuntoMano {
  x: number;
  y: number;
  z: number;
}

interface MuestraSena {
  label: string;
  capturedAt: string;
  durationMs: number;
  frames: PuntoMano[][][];
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, LoginComponent, RegistroComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnDestroy, OnInit {

  @ViewChild('videoElement') videoElement!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasElement') canvasElement!: ElementRef<HTMLCanvasElement>;

  pantallaBienvenida = true;
  mostrarRegistro = false;

  usuarioNombre = '';

  camaraActiva = false;
  grabandoMuestra = false;

  mensaje = 'Presiona iniciar cámara para comenzar';
  traduccion = 'Esperando una seña...';

  stream: MediaStream | null = null;
  handLandmarker: HandLandmarker | null = null;
  animacionId: number | null = null;

  ultimosLandmarks: PuntoMano[][] = [];
  muestras: MuestraSena[] = [];

  private procesando = false;

  ngOnInit(): void {
    this.cargarUsuario();
  }

  private cargarUsuario(): void {
    const usuarioGuardado = sessionStorage.getItem('usuario');

    if (usuarioGuardado) {
      try {
        const usuario = JSON.parse(usuarioGuardado);
        this.usuarioNombre = usuario.nombre || 'Usuario';
      } catch {
        this.usuarioNombre = 'Usuario';
      }
    }
  }

  // NAVEGACIÓN ENTRE LOGIN Y REGISTRO

  entrarTraductor(): void {
    this.cargarUsuario();
    this.pantallaBienvenida = false;
    this.mostrarRegistro = false;
  }

  abrirRegistro(): void {
    this.mostrarRegistro = true;
  }

  volverLogin(): void {
    this.mostrarRegistro = false;
  }

  cerrarSesion(): void {
    this.detenerCamara();

    sessionStorage.removeItem('token');
    sessionStorage.removeItem('usuario');

    this.usuarioNombre = '';
    this.pantallaBienvenida = true;
    this.mostrarRegistro = false;
  }

  private conexiones = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16],
    [13, 17], [17, 18], [18, 19], [19, 20],
    [0, 17], [5, 17]
  ];

  async iniciarCamara(): Promise<void> {
    try {
      this.mensaje = 'Preparando reconocimiento de manos...';

      if (!this.handLandmarker) {
        await this.inicializarMediaPipe();
      }

      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      const video = this.videoElement.nativeElement;
      video.srcObject = this.stream;
      await video.play();

      this.camaraActiva = true;
      this.mensaje = 'Cámara activa. Coloca tus manos frente a ella.';

      this.ajustarZoom();
      this.detectarManos();

    } catch (error) {
      console.error(error);
      this.mensaje = 'No se pudo iniciar la cámara. Revisa los permisos.';
      this.camaraActiva = false;
    }
  }

  async inicializarMediaPipe(): Promise<void> {
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.2/wasm'
    );

    this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: 'assets/models/hand_landmarker.task',
        delegate: 'GPU'
      },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5
    });
  }

  detectarManos(): void {
    if (!this.camaraActiva || !this.handLandmarker || this.procesando) {
      return;
    }

    const video = this.videoElement.nativeElement;
    const canvas = this.canvasElement.nativeElement;
    const contexto = canvas.getContext('2d');

    if (!contexto || video.readyState < 2) {
      this.animacionId = requestAnimationFrame(() => this.detectarManos());
      return;
    }

    this.procesando = true;

    try {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const resultado = this.handLandmarker.detectForVideo(video, performance.now());

      this.ultimosLandmarks = (resultado.landmarks ?? []).map(mano =>
        mano.map(punto => ({
          x: punto.x,
          y: punto.y,
          z: punto.z
        }))
      );

      contexto.clearRect(0, 0, canvas.width, canvas.height);

      if (this.ultimosLandmarks.length > 0) {
        this.traduccion = `${this.ultimosLandmarks.length} mano(s) detectada(s)`;

        this.mensaje = this.grabandoMuestra
          ? 'Grabando movimientos...'
          : 'Manos detectadas correctamente';

        this.ultimosLandmarks.forEach(mano =>
          this.dibujarMano(contexto, mano, canvas.width, canvas.height)
        );

      } else {
        this.traduccion = 'Esperando una seña...';

        if (!this.grabandoMuestra) {
          this.mensaje = 'Coloca tus manos frente a la cámara';
        }
      }

    } catch (error) {
      console.error(error);

    } finally {
      this.procesando = false;

      if (this.camaraActiva) {
        this.animacionId = requestAnimationFrame(() => this.detectarManos());
      }
    }
  }

  private dibujarMano(
    contexto: CanvasRenderingContext2D,
    mano: PuntoMano[],
    ancho: number,
    alto: number
  ): void {
    contexto.lineWidth = 4;
    contexto.strokeStyle = '#00e5ff';
    contexto.fillStyle = '#ffffff';

    this.conexiones.forEach(([inicio, fin]) => {
      const a = mano[inicio];
      const b = mano[fin];

      if (!a || !b) return;

      contexto.beginPath();
      contexto.moveTo(a.x * ancho, a.y * alto);
      contexto.lineTo(b.x * ancho, b.y * alto);
      contexto.stroke();
    });

    mano.forEach(punto => {
      contexto.beginPath();
      contexto.arc(punto.x * ancho, punto.y * alto, 5, 0, Math.PI * 2);
      contexto.fill();
    });
  }

  async capturarMuestra(etiqueta: string): Promise<void> {
    const nombre = etiqueta.trim().toUpperCase();

    if (!nombre) {
      this.mensaje = 'Escribe el nombre de la seña antes de guardarla';
      return;
    }

    if (!this.camaraActiva) {
      this.mensaje = 'Primero debes iniciar la cámara';
      return;
    }

    if (this.grabandoMuestra) {
      this.mensaje = 'Ya se está grabando una muestra';
      return;
    }

    this.grabandoMuestra = true;
    this.mensaje = 'Grabando movimientos durante 2 segundos...';

    const frames: PuntoMano[][][] = [];
    const inicio = performance.now();
    const duracion = 2000;
    let ultimaCaptura = 0;

    await new Promise<void>(resolve => {
      const grabar = (ahora: number) => {
        const transcurrido = ahora - inicio;

        if (!this.camaraActiva || transcurrido >= duracion) {
          resolve();
          return;
        }

        if (
          ahora - ultimaCaptura >= 100 &&
          this.ultimosLandmarks.length > 0
        ) {
          frames.push(
            this.ultimosLandmarks.map(mano =>
              mano.map(punto => ({ ...punto }))
            )
          );

          ultimaCaptura = ahora;
        }

        this.mensaje = `Grabando movimientos... ${Math.min(
          2,
          transcurrido / 1000
        ).toFixed(1)} s`;

        requestAnimationFrame(grabar);
      };

      requestAnimationFrame(grabar);
    });

    this.grabandoMuestra = false;

    if (!this.camaraActiva) {
      this.mensaje = 'La cámara se detuvo durante la grabación';
      return;
    }

    if (frames.length < 5) {
      this.mensaje = 'No se capturaron suficientes movimientos. Inténtalo nuevamente.';
      return;
    }

    this.muestras.push({
      label: nombre,
      capturedAt: new Date().toISOString(),
      durationMs: duracion,
      frames
    });

    this.mensaje = `Secuencia de "${nombre}" guardada con ${frames.length} fotogramas`;
  }

  exportarMuestras(): void {
    if (!this.muestras.length) {
      this.mensaje = 'Todavía no tienes muestras para exportar';
      return;
    }

    const dataset = {
      project: 'GestoVoz',
      language: 'LSEC',
      version: 2,
      samples: this.muestras
    };

    const archivo = new Blob([JSON.stringify(dataset, null, 2)], {
      type: 'application/json'
    });

    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement('a');

    enlace.href = url;
    enlace.download = 'gestovoz_muestras_lsec.json';
    enlace.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    this.mensaje = 'Archivo descargado correctamente';
  }

  limpiarMuestras(): void {
    this.muestras = [];
    this.mensaje = 'Se eliminaron las muestras guardadas';
  }

  ajustarZoom(): void {
    const track = this.stream?.getVideoTracks()[0];
    if (!track) return;

    const capacidades = track.getCapabilities() as MediaTrackCapabilities & {
      zoom?: { min: number; max: number; step?: number };
    };

    if (capacidades.zoom) {
      const zoom = Math.min(
        Math.max(1, capacidades.zoom.min),
        capacidades.zoom.max
      );

      track.applyConstraints({
        advanced: [{ zoom } as MediaTrackConstraintSet]
      }).catch(error => console.error(error));
    }
  }

  detenerCamara(): void {
    this.camaraActiva = false;

    if (this.animacionId !== null) {
      cancelAnimationFrame(this.animacionId);
      this.animacionId = null;
    }

    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;

    if (this.videoElement?.nativeElement) {
      this.videoElement.nativeElement.pause();
      this.videoElement.nativeElement.srcObject = null;
    }

    if (this.canvasElement?.nativeElement) {
      const canvas = this.canvasElement.nativeElement;
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    }

    this.ultimosLandmarks = [];
    this.mensaje = 'Cámara detenida';
    this.traduccion = 'Esperando una seña...';
  }

  limpiarTraduccion(): void {
    this.traduccion = 'Esperando una seña...';
  }

  ngOnDestroy(): void {
    this.detenerCamara();
    this.handLandmarker?.close();
    this.handLandmarker = null;
  }
}
