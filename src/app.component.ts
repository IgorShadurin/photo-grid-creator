import { Component, ChangeDetectionStrategy, signal, computed, ViewChild, ElementRef } from '@angular/core';

// This is needed to inform TypeScript about the global html2canvas function
declare var html2canvas: any;

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  @ViewChild('photoGrid') photoGrid!: ElementRef<HTMLDivElement>;

  // --- State Signals ---
  
  // Default placeholder images
  private readonly defaultImages = Array.from(
    { length: 40 },
    (_, i) => `https://picsum.photos/seed/${i + 1}/400/600`
  );

  // Signal for the images displayed in the grid
  images = signal<string[]>(this.defaultImages);

  // Signals for UI controls
  rotationX = signal(30);
  rotationY = signal(0);
  rotationZ = signal(-25);
  imageSize = signal(150); // in pixels
  aspectRatio = signal<'9/16' | '16/9'>('9/16');
  backgroundColor = signal('#111827'); // Tailwind gray-900
  gapX = signal(8); // in pixels
  gapY = signal(8); // in pixels
  isSaving = signal(false);

  // --- Computed Signals ---

  // Computed signal for the 3D transform style of the grid container
  gridTransform = computed(() => {
    return `perspective(2000px) rotateX(${this.rotationX()}deg) rotateY(${this.rotationY()}deg) rotateZ(${this.rotationZ()}deg)`;
  });

  // Computed signal to chunk images into rows for flexbox layout
  imageRows = computed(() => {
    const images = this.images();
    const rows = [];
    const itemsPerRow = 8;
    for (let i = 0; i < images.length; i += itemsPerRow) {
      rows.push(images.slice(i, i + itemsPerRow));
    }
    return rows;
  });

  // --- Event Handlers ---

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) {
      this.images.set(this.defaultImages);
      return;
    }

    const files = Array.from(input.files);
    const imagePromises: Promise<string>[] = files.map(file => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e: ProgressEvent<FileReader>) => {
          if (e.target?.result) {
            resolve(e.target.result as string);
          } else {
            reject(new Error('FileReader result is null'));
          }
        };
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
      });
    });

    Promise.all(imagePromises)
      .then(base64Images => {
        this.images.set(base64Images);
      })
      .catch(error => {
        console.error('Error reading files:', error);
      });
  }

  toggleAspectRatio(): void {
    this.aspectRatio.update(current => (current === '9/16' ? '16/9' : '9/16'));
  }

  // --- Action Methods ---

  async saveGrid(): Promise<void> {
    if (!this.photoGrid || this.isSaving()) return;

    this.isSaving.set(true);

    try {
      const canvas = await html2canvas(this.photoGrid.nativeElement, {
        backgroundColor: this.backgroundColor(),
        useCORS: true, // Important for external images like picsum
        scale: 2, // Increase for higher quality
      });

      const link = document.createElement('a');
      link.download = 'photo-grid-collage.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) {
      console.error('Failed to save grid:', error);
    } finally {
      this.isSaving.set(false);
    }
  }

  resetControls(): void {
    this.rotationX.set(30);
    this.rotationY.set(0);
    this.rotationZ.set(-25);
    this.imageSize.set(150);
    this.aspectRatio.set('9/16');
    this.backgroundColor.set('#111827');
    this.gapX.set(8);
    this.gapY.set(8);
    this.images.set(this.defaultImages);
    
    const fileInput = document.getElementById('file-upload') as HTMLInputElement;
    if(fileInput) {
      fileInput.value = '';
    }
  }

  // --- Helper Methods for Template ---
  updateRotationX(event: Event) { this.rotationX.set(Number((event.target as HTMLInputElement).value)); }
  updateRotationY(event: Event) { this.rotationY.set(Number((event.target as HTMLInputElement).value)); }
  updateRotationZ(event: Event) { this.rotationZ.set(Number((event.target as HTMLInputElement).value)); }
  updateImageSize(event: Event) { this.imageSize.set(Number((event.target as HTMLInputElement).value)); }
  updateGapX(event: Event) { this.gapX.set(Number((event.target as HTMLInputElement).value)); }
  updateGapY(event: Event) { this.gapY.set(Number((event.target as HTMLInputElement).value)); }
  updateBackgroundColor(event: Event) { this.backgroundColor.set((event.target as HTMLInputElement).value); }
}