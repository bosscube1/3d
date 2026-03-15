import { Component, ElementRef, ViewChild, signal, effect, OnDestroy, computed, output, input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

export type RenderMode = 'original' | 'anaglyph' | 'sbs';

@Component({
  selector: 'app-converter',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div #containerElement class="relative w-full h-full bg-black rounded-xl overflow-hidden shadow-2xl border border-slate-800 group">
      <!-- Hidden Source Video -->
      <video #videoElement class="hidden" loop playsinline crossOrigin="anonymous"></video>
      
      <!-- WebGL Canvas -->
      <canvas #canvasElement class="w-full h-full object-contain block"></canvas>

      <!-- Overlay Messages -->
      @if (isLoading()) {
        <div class="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
          <div class="text-center">
            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500 mx-auto mb-4"></div>
            <p class="text-cyan-400 font-mono text-sm">Processing Video Stream...</p>
          </div>
        </div>
      }

      @if (!hasVideo()) {
        <div class="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 z-10 p-6 text-center border-2 border-dashed border-slate-700 m-4 rounded-xl">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 text-slate-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <h3 class="text-xl font-bold text-white mb-2">Upload Source Video</h3>
          <p class="text-slate-400 text-sm max-w-md">Select a standard 2D video file from the sidebar to begin the 3D conversion process.</p>
        </div>
      }

      <!-- Play/Pause Overlay -->
      @if (hasVideo()) {
        <div class="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-3 z-30">
            
            <div class="flex items-center gap-1">
                <button (click)="skip(-10)" class="p-1.5 rounded-full hover:bg-white/10 transition-colors text-slate-300 hover:text-white" title="Rewind 10s">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0019 16V8a1 1 0 00-1.6-.8l-5.334 4zM4.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0011 16V8a1 1 0 00-1.6-.8l-5.334 4z" /></svg>
                </button>
                
                <button (click)="togglePlay()" class="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white">
                    @if (isPlaying()) {
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    } @else {
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    }
                </button>

                <button (click)="skip(10)" class="p-1.5 rounded-full hover:bg-white/10 transition-colors text-slate-300 hover:text-white" title="Forward 10s">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.934 12.8a1 1 0 000-1.6l-5.334-4A1 1 0 005 8v8a1 1 0 001.6.8l5.334-4zM19.934 12.8a1 1 0 000-1.6l-5.334-4A1 1 0 0013 8v8a1 1 0 001.6.8l5.334-4z" /></svg>
                </button>
            </div>

            <!-- Volume Control -->
            <div class="flex items-center gap-2 group/volume">
                <button (click)="toggleMute()" class="text-slate-300 hover:text-white transition-colors">
                    @if (volume() === 0) {
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg>
                    } @else if (volume() < 0.5) {
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072M12 6v12l-4-4H6a1 1 0 01-1-1v-4a1 1 0 011-1h2l4-4z" /></svg>
                    } @else {
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728M12 6v12l-4-4H6a1 1 0 01-1-1v-4a1 1 0 011-1h2l4-4z" /></svg>
                    }
                </button>
                <input 
                    type="range" min="0" max="1" step="0.05" 
                    [value]="volume()" 
                    (input)="onVolumeChange($event)"
                    class="w-0 group-hover/volume:w-20 transition-all duration-300 h-1 bg-slate-700 rounded-full appearance-none cursor-pointer accent-cyan-500">
            </div>

            <div (click)="seek($event)" class="flex-1 h-1.5 bg-slate-700/50 rounded-full overflow-hidden cursor-pointer relative group/progress">
                <div class="h-full bg-cyan-500 transition-all duration-200" [style.width.%]="progress()"></div>
                <div class="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-lg opacity-0 group-hover/progress:opacity-100 transition-opacity" [style.left.%]="progress()"></div>
            </div>
            <span class="text-xs font-mono text-slate-300 min-w-[40px]">{{ formatTime(currentTime()) }}</span>

            <!-- Fullscreen Button -->
            <button (click)="toggleFullScreen()" class="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white">
                @if (isFullScreen()) {
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
                } @else {
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5" /></svg>
                }
            </button>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; height: 100%; }
  `]
})
export class ConverterComponent implements OnInit, OnDestroy {
  @ViewChild('videoElement') videoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasElement') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('containerElement') containerRef!: ElementRef<HTMLDivElement>;

  // Inputs
  separation = input.required<number>();
  popOut = input.required<number>();
  mode = input.required<RenderMode>();
  
  // Outputs
  frameCaptured = output<string>(); // Emits base64 image for AI

  // Internal State
  isLoading = signal(false);
  hasVideo = signal(false);
  isPlaying = signal(false);
  progress = signal(0);
  currentTime = signal(0);
  volume = signal(1);
  isFullScreen = signal(false);
  
  // Tracks State
  audioTracks = signal<{id: string, label: string, enabled: boolean, index: number}[]>([]);
  textTracks = signal<{id: string, label: string, mode: string, index: number}[]>([]);

  // Performance State
  gpuMemoryEst = signal<number>(0);

  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private texture: WebGLTexture | null = null;
  private rafId: number = 0;
  
  // Media Recorder
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  
  constructor() {
    // React to settings changes
    effect(() => {
        const sep = this.separation();
        const pop = this.popOut();
        const m = this.mode();
        if (this.gl && this.program) {
            const uSep = this.gl.getUniformLocation(this.program, 'uSeparation');
            const uPop = this.gl.getUniformLocation(this.program, 'uPopOut');
            const uMode = this.gl.getUniformLocation(this.program, 'uMode');
            this.gl.uniform1f(uSep, sep);
            this.gl.uniform1f(uPop, pop);
            
            let modeInt = 0;
            if (m === 'sbs') modeInt = 1;
            if (m === 'original') modeInt = 2;
            this.gl.uniform1i(uMode, modeInt);
        }
    });
  }

  ngOnInit() {
    document.addEventListener('fullscreenchange', () => {
      this.isFullScreen.set(!!document.fullscreenElement);
    });
  }

  loadVideo(file: File) {
    const url = URL.createObjectURL(file);
    this.setupVideo(url);
  }

  loadVideoFromUrl(url: string) {
    this.setupVideo(url);
  }

  private setupVideo(url: string) {
    this.isLoading.set(true);
    const video = this.videoRef.nativeElement;
    
    // Reset tracks
    this.audioTracks.set([]);
    this.textTracks.set([]);

    // Clear existing track elements
    video.querySelectorAll('track').forEach(t => t.remove());

    video.crossOrigin = "anonymous";
    video.src = url;
    
    // Better lifecycle for tracks
    video.onloadedmetadata = () => {
        this.scanTracks();
    };

    video.onloadeddata = () => {
        this.hasVideo.set(true);
        this.isLoading.set(false);
        this.initWebGL();
        
        // Scan again in case tracks loaded late
        this.scanTracks();

        this.videoRef.nativeElement.play().then(() => {
            this.isPlaying.set(true);
            this.render();
        }).catch(e => console.error("Auto-play blocked", e));
    };
    
    video.ontimeupdate = () => {
        const p = (video.currentTime / video.duration) * 100;
        this.progress.set(isNaN(p) ? 0 : p);
        this.currentTime.set(video.currentTime);
    }

    video.onended = () => {
        this.isPlaying.set(false);
    }

    video.onerror = (e) => {
        console.error("Video load error", e);
        this.isLoading.set(false);
        this.hasVideo.set(false);
    }
  }

  // Scan for embedded tracks (browser support varies)
  scanTracks() {
      const video = this.videoRef.nativeElement as any;
      const audios: any[] = [];
      const texts: any[] = [];

      // Audio Tracks (Experimental API)
      if (video.audioTracks) {
          for (let i = 0; i < video.audioTracks.length; i++) {
              const track = video.audioTracks[i];
              audios.push({
                  id: track.id || `audio-${i}`,
                  label: track.label || `Audio Track ${i + 1} (${track.language})`,
                  enabled: track.enabled,
                  index: i
              });
          }
      }
      // If no API or empty, assume default track exists
      if (audios.length === 0) {
          audios.push({ id: 'default', label: 'Default Audio', enabled: true, index: 0 });
      }

      // Text Tracks
      // This includes <track> elements AND detected in-band tracks
      if (video.textTracks) {
          for (let i = 0; i < video.textTracks.length; i++) {
              const track = video.textTracks[i];
              texts.push({
                  id: track.id || `sub-${i}`,
                  label: track.label || `Subtitle ${i + 1} (${track.language})`,
                  mode: track.mode,
                  index: i
              });
          }
      }

      this.audioTracks.set(audios);
      this.textTracks.set(texts);
  }

  addSubtitleTrack(file: File) {
      const video = this.videoRef.nativeElement;
      const trackEl = document.createElement('track');
      trackEl.kind = 'subtitles';
      trackEl.label = file.name;
      trackEl.srclang = 'en';
      trackEl.src = URL.createObjectURL(file);
      trackEl.default = true;
      
      // When the track element loads, we can access the underlying TextTrack
      trackEl.onload = () => {
          if (trackEl.track) {
              // VLC Style: Select this one, deselect others
              this.enableSingleTextTrack(trackEl.track);
          }
          this.scanTracks();
      };
      
      video.appendChild(trackEl);
      
      // Fallback update if onload doesn't fire immediately (cached or data url)
      setTimeout(() => this.scanTracks(), 200);
  }

  toggleAudioTrack(index: number) {
      const video = this.videoRef.nativeElement as any;
      // If native API supported
      if (video.audioTracks && video.audioTracks[index]) {
          for (let i = 0; i < video.audioTracks.length; i++) {
              video.audioTracks[i].enabled = (i === index);
          }
          this.scanTracks();
      }
  }

  toggleTextTrack(index: number) {
      const video = this.videoRef.nativeElement;
      if (video.textTracks && video.textTracks[index]) {
          const track = video.textTracks[index];
          const isCurrentlyShowing = track.mode === 'showing';
          
          if (!isCurrentlyShowing) {
              this.enableSingleTextTrack(track);
          } else {
              track.mode = 'hidden';
          }
          this.scanTracks();
      }
  }
  
  // Helper to ensure only one text track is showing at a time (VLC style)
  private enableSingleTextTrack(targetTrack: TextTrack) {
      const video = this.videoRef.nativeElement;
      for (let i = 0; i < video.textTracks.length; i++) {
          const t = video.textTracks[i];
          if (t === targetTrack) {
              t.mode = 'showing';
          } else {
              t.mode = 'hidden';
          }
      }
  }

  togglePlay() {
      const video = this.videoRef.nativeElement;
      if (video.paused) {
          video.play();
          this.isPlaying.set(true);
      } else {
          video.pause();
          this.isPlaying.set(false);
      }
  }

  skip(seconds: number) {
    const video = this.videoRef.nativeElement;
    if (video) {
        video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + seconds));
    }
  }

  seek(event: MouseEvent) {
    const video = this.videoRef.nativeElement;
    if (video && video.duration) {
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
        const x = event.clientX - rect.left;
        const percentage = x / rect.width;
        video.currentTime = percentage * video.duration;
    }
  }

  toggleMute() {
    const video = this.videoRef.nativeElement;
    if (this.volume() > 0) {
        this.volume.set(0);
        video.volume = 0;
    } else {
        this.volume.set(1);
        video.volume = 1;
    }
  }

  onVolumeChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const val = parseFloat(input.value);
    this.volume.set(val);
    this.videoRef.nativeElement.volume = val;
  }

  toggleFullScreen() {
    const container = this.containerRef.nativeElement;
    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  }

  captureFrame() {
      if (!this.canvasRef) return;
      const dataUrl = this.canvasRef.nativeElement.toDataURL('image/jpeg', 0.8);
      // Remove prefix for API
      const base64 = dataUrl.split(',')[1];
      this.frameCaptured.emit(base64);
  }

  downloadFrame() {
    if (!this.canvasRef) return;
    const canvas = this.canvasRef.nativeElement;
    const dataUrl = canvas.toDataURL('image/png');
    
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `snapshot-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  startRecording() {
      const canvas = this.canvasRef.nativeElement;
      const video = this.videoRef.nativeElement as any;

      // 1. Get Video Stream from Canvas
      const canvasStream = canvas.captureStream(30); 

      // 2. Get Audio Stream from Video Element
      // Try standard captureStream (Chrome/Edge) or mozCaptureStream (Firefox)
      let videoStream: MediaStream | null = null;
      if (video.captureStream) {
          videoStream = video.captureStream();
      } else if (video.mozCaptureStream) {
          videoStream = video.mozCaptureStream();
      }

      // 3. Combine Audio into Canvas Stream
      if (videoStream) {
          const audioTracks = videoStream.getAudioTracks();
          if (audioTracks.length > 0) {
              // Add the first available audio track to the canvas stream
              // Note: If user selected a specific track via audioTracks API, 
              // captureStream usually captures the *heard* audio, so it should be correct.
              canvasStream.addTrack(audioTracks[0]);
          }
      }

      this.recordedChunks = [];
      this.mediaRecorder = new MediaRecorder(canvasStream, { mimeType: 'video/webm;codecs=vp9' });
      
      this.mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
              this.recordedChunks.push(event.data);
          }
      };
      
      this.mediaRecorder.start();
  }

  stopRecording(): Promise<Blob> {
      return new Promise((resolve) => {
          if (!this.mediaRecorder) return;
          
          this.mediaRecorder.onstop = () => {
              const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
              resolve(blob);
          };
          this.mediaRecorder.stop();
      });
  }

  formatTime(seconds: number): string {
      const m = Math.floor(seconds / 60);
      const s = Math.floor(seconds % 60);
      return `${m}:${s.toString().padStart(2, '0')}`;
  }

  // --- WebGL Logic ---

  private initWebGL() {
      const canvas = this.canvasRef.nativeElement;
      const video = this.videoRef.nativeElement;
      
      // Resize canvas to match video aspect ratio (within container limits handled by CSS)
      // Actually we set internal resolution to video resolution
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Estimate GPU Memory (Texture size in MB)
      // Width * Height * 4 bytes (RGBA)
      const textureBytes = canvas.width * canvas.height * 4;
      const textureMB = textureBytes / (1024 * 1024);
      this.gpuMemoryEst.set(textureMB);

      this.gl = canvas.getContext('webgl', { preserveDrawingBuffer: true });
      if (!this.gl) return;

      const gl = this.gl;
      
      // Shaders
      const vsSource = `
        attribute vec2 aPosition;
        attribute vec2 aTexCoord;
        varying vec2 vUv;
        void main() {
            gl_Position = vec4(aPosition, 0.0, 1.0);
            vUv = aTexCoord;
        }
      `;

      const fsSource = `
        precision mediump float;
        varying vec2 vUv;
        uniform sampler2D uSampler;
        uniform float uSeparation; 
        uniform float uPopOut;
        uniform int uMode; // 0=Anaglyph, 1=SBS, 2=Original

        void main() {
            if (uMode == 2) {
                gl_FragColor = texture2D(uSampler, vUv);
                return;
            }

            float leftShift = uSeparation + uPopOut;
            float rightShift = -uSeparation + uPopOut;

            if (uMode == 1) { // SBS
                vec2 uv = vUv;
                // We want to squeeze the image horizontally to fit 2 side by side
                // Map Left half (0.0-0.5) to full texture (0.0-1.0)
                // Map Right half (0.5-1.0) to full texture (0.0-1.0)
                
                if (uv.x < 0.5) {
                    // Left Eye (Render the image normally but scaled)
                    vec2 leftUV = vec2(uv.x * 2.0, uv.y);
                    // Add separation shift
                    leftUV.x += leftShift; 
                    gl_FragColor = texture2D(uSampler, leftUV);
                } else {
                    // Right Eye
                    vec2 rightUV = vec2((uv.x - 0.5) * 2.0, uv.y);
                    rightUV.x += rightShift;
                    gl_FragColor = texture2D(uSampler, rightUV);
                }
                return;
            }

            // Anaglyph (Red / Cyan)
            // Dubios or Optimized Anaglyph is better, but Simple is faster/safer for now
            // Left Eye (Red)
            vec4 colL = texture2D(uSampler, vUv + vec2(leftShift, 0.0));
            // Right Eye (Cyan)
            vec4 colR = texture2D(uSampler, vUv + vec2(rightShift, 0.0));
            
            // Simple mix: R from Left, GB from Right
            gl_FragColor = vec4(colL.r, colR.g, colR.b, 1.0);
        }
      `;

      const vertexShader = this.createShader(gl, gl.VERTEX_SHADER, vsSource);
      const fragmentShader = this.createShader(gl, gl.FRAGMENT_SHADER, fsSource);
      
      if (!vertexShader || !fragmentShader) return;

      this.program = gl.createProgram();
      if (!this.program) return;
      
      gl.attachShader(this.program, vertexShader);
      gl.attachShader(this.program, fragmentShader);
      gl.linkProgram(this.program);
      gl.useProgram(this.program);

      // Buffers (Full screen quad)
      const vertices = new Float32Array([
          -1.0, -1.0,  0.0, 1.0,
           1.0, -1.0,  1.0, 1.0,
          -1.0,  1.0,  0.0, 0.0,
           1.0,  1.0,  1.0, 0.0
      ]);

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

      const aPosition = gl.getAttribLocation(this.program, 'aPosition');
      gl.enableVertexAttribArray(aPosition);
      gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 16, 0);

      const aTexCoord = gl.getAttribLocation(this.program, 'aTexCoord');
      gl.enableVertexAttribArray(aTexCoord);
      gl.vertexAttribPointer(aTexCoord, 2, gl.FLOAT, false, 16, 8);

      // Texture
      this.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  private createShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          console.error(gl.getShaderInfoLog(shader));
          gl.deleteShader(shader);
          return null;
      }
      return shader;
  }

  private render() {
      if (!this.gl || !this.videoRef.nativeElement || !this.program) return;
      
      // Update texture
      this.gl.texImage2D(
          this.gl.TEXTURE_2D, 
          0, 
          this.gl.RGBA, 
          this.gl.RGBA, 
          this.gl.UNSIGNED_BYTE, 
          this.videoRef.nativeElement
      );

      // Draw
      this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
      
      this.rafId = requestAnimationFrame(() => this.render());
  }

  ngOnDestroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.gl) {
          const ext = this.gl.getExtension('WEBGL_lose_context');
          if (ext) ext.loseContext();
      }
  }
}