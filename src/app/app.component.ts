import { Component } from '@angular/core';
import { UploadCardComponent } from './upload-card/upload-card.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [UploadCardComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  title = 'TrueNAS Parcial API';
  
  protocols = [
    {
      id: 'ftp' as const,
      title: 'FTP',
      description: 'Sube archivos directamente al servidor FTP de TrueNAS',
      icon: '📁',
      themeColor: '#3b82f6' // electric blue
    },
    {
      id: 'smb' as const,
      title: 'SMB',
      description: 'Sube archivos a través de Windows Share (SMB)',
      icon: '🗂️',
      themeColor: '#f97316' // orange
    },
    {
      id: 's3' as const,
      title: 'S3 MinIO',
      description: 'Sube archivos al bucket de almacenamiento de objetos S3',
      icon: '☁️',
      themeColor: '#eab308' // yellow/gold
    },
    {
      id: 'nfs' as const,
      title: 'NFS',
      description: 'Sube archivos directamente a través de NFS Mount',
      icon: '🔗',
      themeColor: '#22c55e' // green
    }
  ];
}
