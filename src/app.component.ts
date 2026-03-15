import { Component, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConverterComponent, RenderMode } from './components/converter/converter.component';
import { GeminiService } from './services/gemini.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, ConverterComponent],
  template: `
<div class="min-h-screen flex flex-col md:flex-row bg-[#0f172a]">
  
  <!-- Sidebar Controls -->
  <aside class="w-full md:w-80 bg-[#1e293b] border-r border-slate-700 flex flex-col shadow-2xl z-10">
    <div class="p-6 border-b border-slate-700">
      <h1 class="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500">
        DimensionShift
      </h1>
      <p class="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">2D to 3D Converter</p>
    </div>

    <div class="flex-1 overflow-y-auto p-6 space-y-8">
      
      <!-- Upload Section -->
      <div class="space-y-3">
        <h3 class="text-sm font-semibold text-slate-300 uppercase tracking-wide">1. Input Media</h3>
        <label class="block w-full cursor-pointer group">
            <input type="file" accept="video/*" (change)="onFileSelected($event)" class="hidden">
            <div class="border-2 border-dashed border-slate-600 rounded-lg p-4 text-center group-hover:border-cyan-500 group-hover:bg-slate-800/50 transition-all">
                @if (fileName() && !fileName().startsWith('http')) {
                    <div class="flex items-center justify-center gap-2 text-cyan-400">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H8z" clip-rule="evenodd" /></svg>
                        <span class="text-sm font-medium truncate max-w-[180px]">{{ fileName() }}</span>
                    </div>
                } @else {
                    <span class="text-slate-400 text-sm">Click to upload video</span>
                }
            </div>
        </label>

        <div class="relative flex items-center py-1">
            <div class="flex-grow border-t border-slate-700"></div>
            <span class="flex-shrink-0 mx-4 text-slate-500 text-xs uppercase">Or</span>
            <div class="flex-grow border-t border-slate-700"></div>
        </div>

        <!-- URL Input -->
        <div class="flex gap-2">
            <input 
                type="url" 
                [ngModel]="videoUrlInput()"
                (ngModelChange)="videoUrlInput.set($event); urlError.set(null)"
                placeholder="Paste video URL (mp4, webm)" 
                class="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500">
            <button 
                (click)="loadFromUrl()"
                [disabled]="!videoUrlInput()"
                class="bg-slate-700 hover:bg-slate-600 text-white px-3 py-2 rounded text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                Load
            </button>
        </div>
        @if (urlError()) {
            <div class="text-xs text-red-400 mt-1 p-2 bg-red-400/10 border border-red-400/20 rounded">
                {{ urlError() }}
            </div>
        }
        @if (fileName() && fileName().startsWith('http') && !urlError()) {
            <div class="text-xs text-cyan-400 truncate mt-1" title="{{ fileName() }}">Playing: {{ fileName() }}</div>
        }
      </div>

      <!-- Mode Selection -->
      <div class="space-y-3">
        <h3 class="text-sm font-semibold text-slate-300 uppercase tracking-wide">2. 3D Format</h3>
        <div class="grid grid-cols-3 gap-2">
            <button 
                (click)="setMode('anaglyph')" 
                [class]="renderMode() === 'anaglyph' ? 'bg-cyan-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'"
                class="px-3 py-2 rounded text-xs font-medium transition-colors">
                Anaglyph
            </button>
            <button 
                (click)="setMode('sbs')" 
                [class]="renderMode() === 'sbs' ? 'bg-cyan-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'"
                class="px-3 py-2 rounded text-xs font-medium transition-colors">
                SBS
            </button>
             <button 
                (click)="setMode('original')" 
                [class]="renderMode() === 'original' ? 'bg-cyan-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'"
                class="px-3 py-2 rounded text-xs font-medium transition-colors">
                2D Source
            </button>
        </div>
        <p class="text-xs text-slate-500">
            @if (renderMode() === 'anaglyph') {
                Use Red/Cyan glasses to view.
            } @else if (renderMode() === 'sbs') {
                Side-by-Side (Squashed) for 3D TVs/VR.
            } @else {
                Original input without effects.
            }
        </p>
      </div>

      <!-- Depth Controls -->
      <div class="space-y-3">
        <div class="flex justify-between items-center">
            <h3 class="text-sm font-semibold text-slate-300 uppercase tracking-wide">3. Depth Adjustment</h3>
            <span class="text-xs font-mono text-cyan-400 bg-cyan-400/10 px-2 py-0.5 rounded">{{ separation() | number:'1.3-3' }}</span>
        </div>
        
        <input 
            type="range" 
            [min]="0" 
            [max]="0.1" 
            [step]="0.001" 
            [ngModel]="separation()" 
            (ngModelChange)="separation.set($event)"
            class="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500">
        
        <div class="flex justify-between text-xs text-slate-500">
            <span>Flat</span>
            <span>Ultra Deep</span>
        </div>

        <!-- Pop Out Control -->
        <div class="space-y-3 pt-4 border-t border-slate-700/30">
            <div class="flex justify-between items-center">
                <h3 class="text-sm font-semibold text-slate-300 uppercase tracking-wide">Pop Out (Convergence)</h3>
                <span class="text-xs font-mono text-cyan-400 bg-cyan-400/10 px-2 py-0.5 rounded">{{ popOut() | number:'1.3-3' }}</span>
            </div>
            
            <input 
                type="range" 
                [min]="-0.06" 
                [max]="0.06" 
                [step]="0.001" 
                [ngModel]="popOut()" 
                (ngModelChange)="popOut.set($event)"
                class="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500">
            
            <div class="flex justify-between text-xs text-slate-500">
                <span>Extreme Behind</span>
                <span>Extreme Front</span>
            </div>
        </div>

        <!-- AI Button -->
        <button 
            (click)="triggerAiAnalysis()" 
            [disabled]="!fileName() || isAnalyzing()"
            class="w-full mt-2 flex items-center justify-center gap-2 py-2 rounded bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-900/20">
            @if (isAnalyzing()) {
                <svg class="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                Analyzing...
            } @else {
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" /></svg>
                AI Auto-Tune Depth
            }
        </button>

        @if (aiSuggestion()) {
            <div class="mt-2 p-3 bg-purple-900/20 border border-purple-500/30 rounded text-xs text-purple-200">
                <span class="font-bold block mb-1">AI Insight:</span>
                {{ aiSuggestion() }}
            </div>
        }
      </div>

       <!-- Track Selection -->
      <div class="space-y-3">
         <h3 class="text-sm font-semibold text-slate-300 uppercase tracking-wide">4. Tracks</h3>
         
         <!-- Audio -->
         <div class="space-y-2">
            <span class="text-xs text-slate-400 font-medium">Audio</span>
            @if (converter && converter.audioTracks().length > 0) {
                <div class="space-y-1 max-h-24 overflow-y-auto">
                    @for (track of converter.audioTracks(); track track.id) {
                        <button 
                            (click)="converter.toggleAudioTrack(track.index)"
                            [class]="track.enabled ? 'bg-cyan-600/20 text-cyan-300 border-cyan-500/50' : 'bg-slate-800 text-slate-400 border-transparent'"
                            class="w-full text-left px-3 py-1.5 rounded text-xs border transition-colors flex justify-between items-center">
                            <span class="truncate">{{ track.label }}</span>
                            @if (track.enabled) { <div class="w-1.5 h-1.5 rounded-full bg-cyan-400"></div> }
                        </button>
                    }
                </div>
            } @else {
                 <p class="text-xs text-slate-500 italic">No audio tracks detected.</p>
            }
         </div>

         <!-- Subtitles -->
         <div class="space-y-2">
            <div class="flex justify-between items-end">
                <span class="text-xs text-slate-400 font-medium">Subtitles</span>
                <label class="cursor-pointer text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
                    <input type="file" accept=".vtt" (change)="onSubtitleSelected($event)" class="hidden">
                    <span>+ Add .vtt</span>
                </label>
            </div>

            @if (converter && converter.textTracks().length > 0) {
                 <div class="space-y-1 max-h-24 overflow-y-auto">
                    @for (track of converter.textTracks(); track track.id) {
                        <button 
                            (click)="converter.toggleTextTrack(track.index)"
                            [class]="track.mode === 'showing' ? 'bg-cyan-600/20 text-cyan-300 border-cyan-500/50' : 'bg-slate-800 text-slate-400 border-transparent'"
                            class="w-full text-left px-3 py-1.5 rounded text-xs border transition-colors flex justify-between items-center">
                            <span class="truncate">{{ track.label }}</span>
                            @if (track.mode === 'showing') { <div class="w-1.5 h-1.5 rounded-full bg-cyan-400"></div> }
                        </button>
                    }
                </div>
            } @else {
                <p class="text-xs text-slate-500 italic">No subtitle tracks.</p>
            }
         </div>
      </div>

      <!-- Performance Monitor -->
      <div class="space-y-3 pt-4 border-t border-slate-700/50">
        <h3 class="text-sm font-semibold text-slate-300 uppercase tracking-wide">System Monitor</h3>
        <div class="bg-slate-900/50 rounded-lg p-3 border border-slate-700 space-y-2">
            <div class="flex justify-between items-center text-xs">
                <span class="text-slate-400">VRAM Usage (Est.)</span>
                <span class="font-mono text-cyan-400">{{ (converter?.gpuMemoryEst?.() ?? 0) | number:'1.1-1' }} MB</span>
            </div>
            <div class="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <!-- Visual bar, maxing out at roughly 500MB for visualization scale -->
                <div class="h-full bg-cyan-500/50" [style.width.%]="(converter?.gpuMemoryEst?.() ?? 0) / 5"></div>
            </div>
            
            <div class="flex justify-between items-center text-xs pt-1 border-t border-slate-800 mt-1">
                <span class="text-slate-400">Source Res</span>
                @if (converter?.videoRef?.nativeElement?.videoWidth) {
                    <span class="font-mono text-slate-300">
                        {{ converter?.videoRef?.nativeElement?.videoWidth ?? 0 }}x{{ converter?.videoRef?.nativeElement?.videoHeight ?? 0 }}
                    </span>
                } @else {
                    <span class="text-slate-600">-</span>
                }
            </div>
        </div>
      </div>

    </div>

    <!-- Export Controls -->
    <div class="p-6 border-t border-slate-700 bg-slate-800/50 relative">
        <h3 class="text-sm font-semibold text-slate-300 uppercase tracking-wide mb-3">5. Export</h3>
        
        <div class="grid grid-cols-2 gap-2">
            <button 
                (click)="toggleRecording()" 
                [disabled]="!fileName() || isExporting()"
                [class]="isRecording() ? 'bg-red-600 hover:bg-red-700 animate-pulse' : 'bg-slate-700 hover:bg-slate-600'"
                class="w-full py-2.5 rounded-lg flex items-center justify-center gap-2 text-white font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm">
                 @if (isRecording()) {
                    <div class="w-2.5 h-2.5 bg-white rounded-sm"></div>
                    <span>Stop Export</span>
                } @else {
                    <div class="w-2.5 h-2.5 bg-red-500 rounded-full border border-white"></div>
                    <span>Export Video</span>
                }
            </button>
            <button
                (click)="takeSnapshot()"
                [disabled]="!fileName() || isRecording() || isExporting()"
                class="w-full py-2.5 rounded-lg flex items-center justify-center gap-2 text-white font-bold bg-cyan-600 hover:bg-cyan-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2H4zm10 5a3 3 0 11-6 0 3 3 0 016 0z" clip-rule="evenodd" />
                </svg>
                <span>Snapshot</span>
            </button>
        </div>
        <p class="text-[10px] text-slate-500 mt-2 text-center">Export 3D video as WebM file or capture a PNG frame.</p>

        @if (isExporting()) {
            <div class="absolute inset-0 bg-slate-900/90 rounded-lg flex flex-col items-center justify-center p-4 z-20 backdrop-blur-sm border border-slate-700 -m-px">
                <div class="w-full bg-slate-700 rounded-full h-2.5">
                    <div class="bg-cyan-500 h-2.5 rounded-full transition-all duration-150" [style.width.%]="exportProgress() ?? 0"></div>
                </div>
                <span class="text-sm font-medium text-cyan-300 mt-3 flex items-center gap-2">
                    <svg class="animate-spin h-4 w-4 text-cyan-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Preparing Export... {{ (exportProgress() ?? 0) | number:'1.0-0' }}%
                </span>
            </div>
        }
    </div>
  </aside>

  <!-- Main Content / Player -->
  <main class="flex-1 p-4 md:p-8 flex flex-col h-screen overflow-hidden">
    <div class="flex-1 relative">
      <app-converter 
        [separation]="separation()" 
        [popOut]="popOut()"
        [mode]="renderMode()"
        (frameCaptured)="onFrameCaptured($event)">
      </app-converter>
    </div>
  </main>

</div>
`
})
export class AppComponent {
  @ViewChild(ConverterComponent) converter!: ConverterComponent;
  
  private gemini = inject(GeminiService);

  // App State
  fileName = signal<string>('');
  videoUrlInput = signal<string>('');
  urlError = signal<string | null>(null);
  separation = signal<number>(0.015);
  popOut = signal<number>(0);
  renderMode = signal<RenderMode>('anaglyph');
  
  // AI State
  isAnalyzing = signal(false);
  aiSuggestion = signal<string | null>(null);

  // Recording State
  isRecording = signal(false);
  isExporting = signal(false);
  exportProgress = signal<number | null>(null);

  async onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      this.fileName.set(file.name);
      this.converter.loadVideo(file);
      this.aiSuggestion.set(null);
    }
  }

  loadFromUrl() {
    const url = this.videoUrlInput().trim();
    this.urlError.set(null);

    if (url) {
        // Check for YouTube or Prime Video URLs
        const isYoutube = url.includes('youtube.com') || url.includes('youtu.be');
        const isPrime = url.includes('amazon.com/prime-video') || url.includes('primevideo.com');

        if (isYoutube || isPrime) {
            const service = isYoutube ? 'YouTube' : 'Amazon Prime Video';
            this.urlError.set(`${service} URLs are not supported. These services use DRM (Digital Rights Management) and strict security policies that prevent WebGL from reading video pixels to apply 3D effects. Please upload a local video file instead.`);
            return;
        }

        this.fileName.set(url);
        this.converter.loadVideoFromUrl(url);
        this.aiSuggestion.set(null);
    }
  }

  onSubtitleSelected(event: Event) {
      const input = event.target as HTMLInputElement;
      if (input.files && input.files.length > 0) {
          const file = input.files[0];
          this.converter.addSubtitleTrack(file);
      }
  }

  setMode(mode: RenderMode) {
    this.renderMode.set(mode);
  }

  // Called when user clicks "Auto-Tune with AI"
  async triggerAiAnalysis() {
    if (!this.fileName()) return;
    this.isAnalyzing.set(true);
    // Trigger capture in child, child will emit event handled by onFrameCaptured
    this.converter.captureFrame(); 
  }

  async onFrameCaptured(base64: string) {
    const result = await this.gemini.analyzeFrame(base64);
    
    // Apply settings
    this.separation.set(result.separation);
    this.aiSuggestion.set(result.reason);
    this.isAnalyzing.set(false);
  }

  // Export Logic
  toggleRecording() {
    if (this.isRecording()) {
      this.stopRecording();
    } else {
      this.startRecording();
    }
  }

  takeSnapshot() {
    if (!this.fileName() || this.isRecording()) return;
    this.converter.downloadFrame();
  }

  startRecording() {
    this.isRecording.set(true);
    this.converter.startRecording();
    // Restart video to ensure clean capture? Optional, but user might want to capture specific segment.
    // We assume user manually navigates to start.
  }

  async stopRecording() {
    this.isRecording.set(false);
    this.exportProgress.set(0);
    this.isExporting.set(true);

    // Ensure the 0% state renders, then set a starting progress to solve race conditions.
    await new Promise(resolve => requestAnimationFrame(resolve));
    this.exportProgress.set(5);

    // Simulate progress as blob creation is a black box
    const progressInterval = setInterval(() => {
      this.exportProgress.update(p => {
        if (p === null) return 0;
        // Don't let it reach 100% until it's actually done
        const newProgress = p + Math.random() * 10;
        return newProgress < 95 ? newProgress : 95;
      });
    }, 150);

    const blob = await this.converter.stopRecording();
    
    clearInterval(progressInterval);
    this.exportProgress.set(100);

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `3d-converted-${Date.now()}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    // Short delay to show 100% before resetting
    setTimeout(() => {
        this.isExporting.set(false);
        this.exportProgress.set(null);
    }, 1000);
  }
}