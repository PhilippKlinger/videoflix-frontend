import { Injectable } from '@angular/core';
import { HttpClient, HttpContext, HttpErrorResponse, HttpEvent } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { ConversionProgress, StreamStats, Video } from '../models/video.model';
import { CurrentUser, LoginRequest, PasswordConfirmRequest, RegisterRequest } from '../models/user.model';
import { environment } from '../environments/environment';
import { SHOWS_OWN_ERRORS } from './http-error-interceptor.service';

const OWN_ERRORS = () => new HttpContext().set(SHOWS_OWN_ERRORS, true);

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  public baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }


  registerUser(data: RegisterRequest): Observable<any> {
    return this.http.post(`${this.baseUrl}/register/`, data, { context: OWN_ERRORS() });
  }

  // uid and token come from the link in the mail; encoded, a "../" cannot leave its path segment.
  activateAccount(uid: string, token: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/activate/${encodeURIComponent(uid)}/${encodeURIComponent(token)}/`);
  }

  getNewActivationEmail(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/request-new-activation-link/`, data, { context: OWN_ERRORS() })
  }

  loginUser(data: LoginRequest): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/login/`, data, { context: OWN_ERRORS() });
  }

  /** Starts a demo account; the backend sets the session cookies. */
  startDemo(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/demo/`, {}, { context: OWN_ERRORS() });
  }

  logoutUser(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/logout/`, {});
  }

  getMe(): Observable<CurrentUser> {
    return this.http.get<CurrentUser>(`${this.baseUrl}/me/`);
  }

  forgotPassword(data: { email: string }): Observable<any> {
    return this.http.post(`${this.baseUrl}/password_reset/`, data, { context: OWN_ERRORS() });
  }

  resetPasswordConfirm(uid: string, token: string, data: PasswordConfirmRequest): Observable<any> {
    return this.http.post(`${this.baseUrl}/password_confirm/${encodeURIComponent(uid)}/${encodeURIComponent(token)}/`, data, { context: OWN_ERRORS() });
  }

  /** Measured stream statistics; the component shows its own error text. */
  getStreams(videoId: number): Observable<{ streams: StreamStats[] }> {
    return this.http.get<{ streams: StreamStats[] }>(`${this.baseUrl}/video/${videoId}/streams/`, { context: OWN_ERRORS() });
  }

  getVideos(): Observable<Video[]> {
    return this.http.get<Video[]>(`${this.baseUrl}/video/`);
  }

  /** Upload with progress events; the caller reads the progress and the created video. */
  addVideo(videoData: FormData): Observable<HttpEvent<Video>> {
    return this.http.post<Video>(`${this.baseUrl}/upload/`, videoData, {
      reportProgress: true,
      observe: 'events',
      context: OWN_ERRORS()
    });
  }

  updateVideo(videoId: number, videoData: Partial<Video>): Observable<Video> {
    return this.http.patch<Video>(`${this.baseUrl}/video/${videoId}/`, videoData);
  }

  deleteVideo(videoId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/video/${videoId}/`, { context: OWN_ERRORS() });
  }

  getConversionProgress(videoId: number): Observable<ConversionProgress> {
    return this.http.get<ConversionProgress>(`${this.baseUrl}/conversion-progress/${videoId}/`, { context: OWN_ERRORS() });
  }




  clearCache(): Observable<any> {
    return this.http.post(`${this.baseUrl}/clear-cache/`, {}).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Cache clear failed', error);
        return throwError(() => new Error('Cache clear failed'));
      })
    );
  }
}
