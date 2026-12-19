import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, of, switchMap, tap, throwError } from 'rxjs';
import { ApiService } from './api.service';
import { VideoService } from './video.service';
import { CurrentUser, LoginRequest } from '../models/user.model';

/**
 * Session state. The JWT lives in HttpOnly cookies the browser cannot read,
 * so the logged-in account comes from GET /api/me/.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUser = new BehaviorSubject<CurrentUser | null>(null);
  currentUser$ = this.currentUser.asObservable();

  constructor(private api: ApiService, private videoService: VideoService) { }

  loadCurrentUser(): Observable<CurrentUser> {
    const user = this.currentUser.value;
    if (user) {
      return of(user);
    }
    return this.api.getMe().pipe(tap(me => this.currentUser.next(me)));
  }

  login(data: LoginRequest): Observable<CurrentUser> {
    this.clearSession();
    return this.api.loginUser(data).pipe(switchMap(() => this.loadCurrentUser()));
  }

  startDemo(): Observable<CurrentUser> {
    this.clearSession();
    return this.api.startDemo().pipe(switchMap(() => this.loadCurrentUser()));
  }

  /**
   * Ends the session locally once the server has ended it; a 401 means it was already over.
   * Any other failure leaves the cookies in place, so the caller must not report a logout.
   */
  logout(): Observable<void> {
    return this.api.logoutUser().pipe(
      catchError((error: unknown) =>
        error instanceof HttpErrorResponse && error.status === 401 ? of(undefined) : throwError(() => error)),
      tap(() => this.clearSession())
    );
  }

  clearSession(): void {
    this.currentUser.next(null);
    this.videoService.clear();
  }
}
