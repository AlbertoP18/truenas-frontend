import { Component, Input, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpEventType, HttpResponse } from '@angular/common/http';
import { UploadService } from '../services/upload.service';

@Component({
  selector: 'app-upload-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './upload-card.component.html',
  styleUrls: ['./upload-card.component.css']
})
export class UploadCardComponent {
  @Input() protocol!: 'ftp' | 'smb' | 's3' | 'nfs';
  @Input() title!: string;
  @Input() description!: string;
  @Input() icon!: string;
  @Input() themeColor!: string;

  selectedFile: File | null = null;
  status: 'idle' | 'uploading' | 'success' | 'error' = 'idle';
  progress = 0;
  apiResponse: any = null;
  errorMessage: string | null = null;
  isDragging = false;

  constructor(private uploadService: UploadService, private cdr: ChangeDetectorRef) {}

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
    if (event.dataTransfer?.files.length) {
      this.selectedFile = event.dataTransfer.files[0];
      this.resetState();
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.selectedFile = input.files[0];
      this.resetState();
    }
  }

  resetState() {
    this.status = 'idle';
    this.progress = 0;
    this.apiResponse = null;
    this.errorMessage = null;
  }

  clearFile() {
    this.selectedFile = null;
    this.resetState();
  }

  upload() {
    if (!this.selectedFile) return;

    this.status = 'uploading';
    this.progress = 0;
    this.apiResponse = null;
    this.errorMessage = null;

    this.uploadService.uploadFile(this.protocol, this.selectedFile).subscribe({
      next: (event: any) => {
        if (event.type === HttpEventType.UploadProgress) {
          if (event.total) {
            this.progress = Math.round(100 * event.loaded / event.total);
          }
        } else if (event.type === HttpEventType.Response || event.body) {
          this.status = 'success';
          this.apiResponse = event.body || event;
          this.progress = 100;
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        this.status = 'error';
        this.errorMessage = err.error?.detail || err.message || 'Error occurred during upload';
        this.apiResponse = err.error;
        this.cdr.detectChanges();
      }
    });
  }
}
