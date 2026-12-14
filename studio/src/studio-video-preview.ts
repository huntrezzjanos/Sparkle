import {createMirrorTracker, type MirrorFrame, type TrackingProgress} from './mirror-tracker';
import {recordingTrackers} from './simulation-tracker';
import {createLiveBody} from './live-body';
import {swapBodySides} from './body-ports';

export interface VideoPreviewFrame {
  image: HTMLCanvasElement;
  mesh: MirrorFrame['mesh'];
  body?: number[];
  hands?: number[];
  discontinuity?: boolean;
  seconds: number;
  clock: 'decoder' | 'position';
}

/** The file stays on the device. Keep the displayed pixels paired with the fit
 * that actually used those pixels, including while scrubbing or replacing a scene. */
export class VideoPreview {
  private video = document.createElement('video');
  private capture = document.createElement('canvas');
  private pixels = this.capture.getContext('2d', {willReadFrequently: true})!;
  private display = document.createElement('canvas');
  private displayPixels = this.display.getContext('2d')!;
  private tracker?: ReturnType<typeof createMirrorTracker>;
  private trackerReady?: Promise<void>;
  private poses?: ReturnType<typeof createLiveBody>;
  private handDetector?: ReturnType<typeof createLiveBody>;
  private readonly objectUrl?: string;
  private readonly stream?: MediaStream;
  private readonly loaded: Promise<void>;
  private cancelLoad?: () => void;
  private attached = false;
  private busy = false;
  private redraw = false;
  private disposed = false;
  private wantsPlay = true;
  private version = 0;
  private frame = 0;
  private animation?: number;
  private videoCallback?: number;
  private previous?: VideoPreviewFrame;
  private fittedFace = false;
  private fittedEyes = false;
  private seeking = false;
  private keepPresentedFrame = false;
  private resetHistory = true;

  constructor(file: File|string|MediaStream, private requirements: () => {face: boolean; eyes: boolean;body?:boolean;hands?:boolean;mirror?:boolean},
              private present: (frame: VideoPreviewFrame) => void,
              private changed: (ready: boolean, playing: boolean, seconds: number, duration: number) => void,
              private progress: (state: TrackingProgress) => void, private failed: (error: unknown) => void) {
    if(file instanceof File)this.objectUrl=URL.createObjectURL(file);
    else if(typeof file!=='string')this.stream=file;
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.loop = true;
    this.video.preload = 'auto';
    this.loaded = new Promise((resolve, reject) => {
      const finish = () => {
        this.video.removeEventListener('loadeddata', ready);
        this.video.removeEventListener('error', error);
        this.cancelLoad = undefined;
      };
      const error = () => {finish(); reject(new Error('This browser could not read the video. Try an MP4 or WebM file.'));};
      const ready = () => {
        finish();
        if (!(this.video.videoWidth && this.video.videoHeight && (this.stream || (Number.isFinite(this.video.duration) && this.video.duration > 0)))) {
          reject(new Error('This video has no playable timeline.'));
          return;
        }
        resolve();
      };
      this.cancelLoad = () => {finish(); reject(new Error('Video closed.'));};
      this.video.addEventListener('loadeddata', ready);
      this.video.addEventListener('error', error);
    });
    this.video.addEventListener('seeked', () => {
      this.seeking = false;
      const keep = this.keepPresentedFrame;
      this.keepPresentedFrame = false;
      if (this.attached && (!keep || !this.video.paused)) this.queue(!keep);
    });
    if(this.stream)this.video.srcObject=this.stream;
    else this.video.src=this.objectUrl??String(file);
  }

  private report() {
    this.changed(this.attached && !!this.previous, !this.video.paused,
      this.previous?.seconds ?? 0, Number.isFinite(this.video.duration) ? this.video.duration : 0);
  }

  private cancelCallbacks() {
    if (this.animation !== undefined) cancelAnimationFrame(this.animation);
    if (this.videoCallback !== undefined) this.video.cancelVideoFrameCallback(this.videoCallback);
    this.animation = this.videoCallback = undefined;
  }

  private queue(force = false) {
    if (!this.attached || this.seeking || this.video.seeking) return;
    if (this.busy) {this.redraw ||= force; return;}
    if (this.animation !== undefined || this.videoCallback !== undefined) return;
    const draw = (seconds: number, clock: VideoPreviewFrame['clock']) => {
      this.animation = this.videoCallback = undefined;
      if (this.attached && !this.video.seeking && !this.seeking) void this.render(seconds, clock);
    };
    if (!force && !this.video.paused && typeof this.video.requestVideoFrameCallback === 'function') {
      this.videoCallback = this.video.requestVideoFrameCallback((_now, frame) => draw(frame.mediaTime, 'decoder'));
    } else if (force || !this.video.paused) {
      this.animation = requestAnimationFrame(() => draw(this.video.currentTime, 'position'));
    }
  }

  private async render(seconds: number, clock: VideoPreviewFrame['clock']) {
    const version = this.version;
    this.busy = true;
    try {
      const {face, eyes,body,hands,mirror} = this.requirements();
      const scale = Math.min(1, 480 / Math.max(this.video.videoWidth, this.video.videoHeight));
      const width = Math.max(1, Math.round(this.video.videoWidth * scale));
      const height = Math.max(1, Math.round(this.video.videoHeight * scale));
      if (this.capture.width !== width || this.capture.height !== height) {
        this.capture.width = width; this.capture.height = height;
        this.display.width = width; this.display.height = height;
      }
      if(mirror)this.pixels.setTransform(-1,0,0,1,width,0);
      this.pixels.drawImage(this.video, 0, 0, width, height);
      if(mirror)this.pixels.resetTransform();
      const discontinuity=this.resetHistory||seconds<(this.previous?.seconds??0);
      if(!body&&this.poses){this.poses.close();this.poses=undefined;}
      if(!hands&&this.handDetector){this.handDetector.close();this.handDetector=undefined;}
      if(body)this.poses??=createLiveBody();
      if(hands)this.handDetector??=createLiveBody('hands');
      const [detected,centers]=(body||hands)?await Promise.all([
        this.poses?.detect(this.capture,seconds,discontinuity),
        this.handDetector?.detect(this.capture,seconds,discontinuity)
      ]):[];
      if(!this.attached||version!==this.version)return;
      const points=detected&&mirror?swapBodySides(detected):detected;
      let mesh: MirrorFrame['mesh'] = null;
      if (face) {
        this.tracker ??= this.stream ? createMirrorTracker(this.progress) : recordingTrackers.acquire(this.progress);
        this.trackerReady ??= this.tracker.start();
        await this.trackerReady;
        if (!this.attached || version !== this.version) return;
        const rgba = this.pixels.getImageData(0, 0, width, height).data;
        const fit = await this.tracker.frame(width, height, new Uint8Array(rgba.buffer), this.frame++, eyes, discontinuity);
        mesh = fit.mesh;
      }
      if (!this.attached || version !== this.version) return;
      this.displayPixels.drawImage(this.capture, 0, 0);
      this.resetHistory=false;
      this.previous = {image: this.display, mesh, body:points, hands:centers, discontinuity, seconds, clock};
      this.fittedFace = face; this.fittedEyes = eyes;
      this.present(this.previous);
      this.report();
    } catch (error) {
      if (version === this.version && this.attached) { this.suspend(); this.failed(error); }
    } finally {
      this.busy = false;
      const redraw = this.redraw; this.redraw = false;
      this.queue(redraw);
    }
  }

  async attach() {
    this.attached = true;
    const version = ++this.version;
    await this.loaded;
    if (this.disposed || !this.attached || version !== this.version) return;
    const {face, eyes,body,hands} = this.requirements();
    if (this.previous && (!face || this.fittedFace) && (!eyes || this.fittedEyes)&&!!body===(this.previous.body!==undefined)&&!!hands===(this.previous.hands!==undefined)) {
      this.present(this.previous); this.report();
    } else this.queue(true);
    if (this.wantsPlay) {
      try { await this.video.play(); } catch (error) {
        if (this.attached && this.wantsPlay && version === this.version) throw error;
        return;
      }
      if (this.attached && version === this.version) this.queue();
    }
  }
  suspend() {
    this.attached = false; this.version++;
    this.video.pause(); this.cancelCallbacks(); this.redraw = false;
  }
  async toggle() {
    if (!this.attached) return;
    this.wantsPlay = this.video.paused;
    if (this.wantsPlay) {
      const version = this.version;
      try { await this.video.play(); } catch (error) {
        if (this.attached && this.wantsPlay && version === this.version) throw error;
        return;
      }
      this.queue();
    } else {
      this.video.pause(); this.cancelCallbacks(); this.version++; this.redraw = false;
      if (this.previous && this.video.currentTime !== this.previous.seconds) {
        this.keepPresentedFrame = this.seeking = true;
        this.video.currentTime = this.previous.seconds;
      }
    }
    this.report();
  }
  seek(seconds: number) {
    if (!this.attached || !Number.isFinite(seconds) || !Number.isFinite(this.video.duration)) return;
    this.wantsPlay = false; this.keepPresentedFrame = false;
    this.video.pause(); this.cancelCallbacks(); this.version++; this.redraw = false; this.resetHistory = true;
    const target = Math.max(0, Math.min(seconds, Math.max(0, this.video.duration - 0.001)));
    if (this.video.currentTime === target && !this.video.seeking) {
      this.seeking = false; this.queue(true);
    } else {this.seeking = true; this.video.currentTime = target;}
  }
  dispose() {
    this.disposed = true; this.suspend(); this.tracker?.close();this.poses?.close();this.handDetector?.close();
    this.cancelLoad?.(); this.stream?.getTracks().forEach(track=>track.stop());
    this.video.srcObject=null;this.video.removeAttribute('src'); this.video.load();
    if(this.objectUrl)URL.revokeObjectURL(this.objectUrl);
  }
}
