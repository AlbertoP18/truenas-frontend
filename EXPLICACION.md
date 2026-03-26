# Documentación del Frontend: TrueNAS File Upload

Este documento explica paso a paso cómo se construyó el frontend en Angular 21, cómo funciona por dentro y cómo se conecta con tu API en Python (FastAPI).

---

## 1. Arquitectura y Concepto Principal

El concepto esencial es una **Single Page Application (SPA)** construida con Angular. En lugar de crear 4 páginas distintas o 4 formularios copiados y pegados, la aplicación utiliza **Componentes Reutilizables**.

Creamos "una sola tarjeta inteligente" (`UploadCardComponent`) que sabe cómo subir un archivo. Luego, en la pantalla principal (`AppComponent`), imprimimos esa tarjeta 4 veces, pasándole a cada una un "protocolo" diferente (`ftp`, `smb`, `s3`, `nfs`).

---

## 2. Paso a Paso de la Construcción

### Paso 1: Creación del Proyecto
Se utilizó el comando de Angular CLI para generar el proyecto:
```bash
ng new truenas-frontend --routing=false --style=css --standalone
```
* **`--standalone`**: En Angular 17+, los "NgModules" (archivos puente como `app.module.ts`) son opcionales. Usar Standalone Components hace que el código sea más limpio y fácil de leer. Cada componente dicta lo que necesita importar.

### Paso 2: Configuración del Proxy (Para evitar CORS)
Cuando un Frontend en el puerto `4200` intenta hablar con un API en el puerto `8000`, el navegador lo bloquea por seguridad (un error llamado **CORS**).
Para evitar esto, creamos el archivo `proxy.conf.json`:
```json
{
  "/upload": {
    "target": "http://127.0.0.1:8000",
    "secure": false,
    "changeOrigin": true
  }
}
```
Esto le dice al servidor de desarrollo de Angular: *"Oye, si la aplicación de Angular pide la URL `/upload/ftp`, envíala en secreto a `http://127.0.0.1:8000/upload/ftp`"*. Luego, le dijimos a `angular.json` que usara este archivo al ejecutar `npm run start`.

### Paso 3: El Servicio de Subida (`upload.service.ts`)
Angular se comunica con los APIs a través de su `HttpClient`. El servicio se encargará única y exclusivamente de hacer la petición POST de HTTP.
- Definimos un método `uploadFile(protocol: string, file: File)`.
- Envolvemos el archivo en un `FormData` (el formato necesario cuando mandas archivos binarios, es equivalente al `multipart/form-data` en HTML).
- Ejecuta la petición apuntando a `/upload/${protocol}`. Recordar que el proxy lo va a enviar correctamente al backend.
- Se configuró con `reportProgress: true` para poder saber en qué porcentaje va subiendo el archivo.

### Paso 4: El Componente de Tarjeta (`upload-card.component`)
La magia central de la interfaz vive aquí.  
Usamos el decorador `@Input()` para que la tarjeta pueda recibir variables desde afuera.
```typescript
@Input() protocol!: 'ftp' | 'smb' | 's3' | 'nfs';
@Input() title!: string;
@Input() icon!: string;
@Input() themeColor!: string;
```
La lógica interna de `.ts` se encarga de:
1. Manejar el evento Drag and Drop (soltar archivo encima).
2. Manejar el evento de buscar y seleccionar un archivo (`<input type="file">`).
3. Al llamar a la función `upload()`, toma la variable interna `this.protocol` (ej. `'ftp'`) y se la pasa al `UploadService`.
4. Maneja el estado ("idle", "uploading", "success", "error") y guarda el `apiResponse` devuelto por Python para mostrarlo tal cual en pantalla.

### Paso 5: El Componente Principal (`app.component.ts`)
Este es el "director de orquesta". Su único trabajo es definir la lista de los 4 protocolos con sus iconos y colores de diseño.
```typescript
protocols = [
  { id: 'ftp', title: 'FTP Upload', icon: '📁', themeColor: '#3b82f6' },
  { id: 'smb', title: 'SMB Upload', icon: '🗂️', themeColor: '#f97316' },
  // ... s3 y nfs
];
```
Y luego en su HTML, usamos una nueva sintaxis de control de flujo de Angular (`@for`) para iterar por esa lista e imprimir la etiqueta `<app-upload-card>` 4 veces seguidas.

---

## 3. ¿Cómo sabe Angular a qué protocolo apuntar?

La cadena de eventos funciona así:

1. **`app.component.html` iterando:** Pasa por la lista de protocolos de uno en uno. Cuando está en FTP, envía `protocol="ftp"` e inyecta esto dentro de la *primera* tarjeta.
2. **Usuario hace clic:** El usuario selecciona un archivo en la primera tarjeta, y hace clic al botón azul de "Subir". Eso dispara la función `upload()` de esa tarjeta.
3. **El Componente (`upload-card.ts`) llama al servicio:**
   ```typescript
   // this.protocol === 'ftp'
   this.uploadService.uploadFile(this.protocol, this.selectedFile).subscribe(...)
   ```
4. **El Servicio (`upload.service.ts`) dispara la petición POST HTTP:**
   ```typescript
   // Construye URL `/upload/ftp`
   const req = new HttpRequest('POST', `/upload/${protocol}`, formData, ...);
   ```
5. **Interceptación del Proxy:** El servidor de Angular ve una llamada y la modifica silenciosamente en el aire desde `http://localhost:4200/upload/ftp` hacia `http://127.0.0.1:8000/upload/ftp`.
6. **Llegada al Backend (Python):** Tu código de FastAPI (el backend original) recibe un POST a `/upload/ftp` con el archivo, invoca a tu función Python en `ftp_service.py`, y devuelve el `"message": "File... uploaded to FTP successfully"`.
7. **Reflejo en Angular:** La tarjeta recibe la respuesta, cambia su `status` a `"success"`, e imprime tal cual ese JSON de Python en la pantalla.

---

## 4. Notas Técnicas y Optimizaciones
- **Tipado Fuerte (`as const`)**: Usado en los `id` de protocolos para que Angular/TypeScript siempre sepa que solo pueden ser los 4 protocolos exactos permitidos por el backend.
- **Glassmorphism Design**: Para darle ese aspecto "premium" y moderno al sistema. Las cards están hechas con un `backdrop-filter: blur(12px)` que crea el cristal esmerilado brillante que vemos.
- **Formato Independiente**: Es importante notar que si subes un archivo en FTP y falla, la tarjeta de FTP mostrará el fallo y el texto en rojo, pero no afectará a la tarjeta de SMB (esta es la principal ventaja de utilizar un sistema de componentes orientados a objetos instanciados 4 veces).
