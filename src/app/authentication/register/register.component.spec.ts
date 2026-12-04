import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';

import { RegisterComponent } from './register.component';
import { ApiService } from 'src/app/services/api.service';
import { PASSWORD_HINT } from '../password-rules';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])]
    });
    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('uses an email keyboard and no auto-capitalisation on the email field', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[matInput]');
    expect(input.type).toBe('email');
    expect(input.getAttribute('autocapitalize')).toBe('off');
    expect(input.getAttribute('autocomplete')).toBe('email');
  });

  it('marks both password fields as a new password for password managers', () => {
    const inputs: HTMLInputElement[] = Array.from(fixture.nativeElement.querySelectorAll('input[formControlName^="password"]'));
    expect(inputs.map(input => input.getAttribute('autocomplete'))).toEqual(['new-password', 'new-password']);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('password field grows with its hint', () => {
    const field: HTMLElement = fixture.nativeElement.querySelector('input[formControlName="password"]').closest('mat-form-field');
    expect(field.querySelector('.mat-mdc-form-field-subscript-wrapper')!.classList).toContain('mat-mdc-form-field-subscript-dynamic-size');
  });

  it('sends email, password and confirmed_password', () => {
    const registerSpy = vi.spyOn(TestBed.inject(ApiService), 'registerUser').mockReturnValue(of({}));
    component.registerForm.patchValue({ username: 'a@b.de', password: 'secret12', password_confirm: 'secret12' });

    component.onSubmit();

    expect(registerSpy).toHaveBeenCalledWith({ email: 'a@b.de', password: 'secret12', confirmed_password: 'secret12' });
  });

  it('the mismatch follows a later change of the first password', () => {
    component.registerForm.patchValue({ password: 'secret12', password_confirm: 'secret13' });
    expect(component.registerForm.hasError('mismatch')).toBe(true);

    component.registerForm.get('password')!.setValue('secret13');
    expect(component.registerForm.hasError('mismatch')).toBe(false);
  });

  it('password with 7 characters is invalid, with 8 valid', () => {
    const password = component.registerForm.get('password')!;
    password.setValue('abcdefg1');
    expect(password.valid).toBe(true);
    password.setValue('abcdef1');
    expect(password.valid).toBe(false);
  });

  it('shows PASSWORD_HINT at the field', () => {
    const hint = fixture.nativeElement.querySelector('mat-hint');
    expect(hint?.textContent).toContain(PASSWORD_HINT);
  });

  it('tells at the confirmation field when the passwords differ', () => {
    const confirm: HTMLInputElement = fixture.nativeElement.querySelector('input[formControlName="password_confirm"]');
    const field: HTMLElement = confirm.closest('mat-form-field')!;
    component.registerForm.patchValue({ username: 'a@b.de', password: 'secret12', password_confirm: 'secret13' });
    confirm.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(field.querySelector('mat-error')?.textContent).toContain('Passwords must match.');

    component.registerForm.patchValue({ password_confirm: 'secret12' });
    fixture.detectChanges();

    expect(field.querySelector('mat-error')).toBeNull();
  });

  it('server rejection of the password shows PASSWORD_HINT at the field, not the server text', () => {
    const rejection = new HttpErrorResponse({ status: 400, error: { non_field_errors: ['This password is too common.'] } });
    vi.spyOn(TestBed.inject(ApiService), 'registerUser').mockReturnValue(throwError(() => rejection));
    component.registerForm.patchValue({ username: 'a@b.de', password: 'password1', password_confirm: 'password1' });

    component.onSubmit();
    fixture.detectChanges();

    const password = component.registerForm.get('password')!;
    password.markAsTouched();
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;
    expect(password.hasError('serverRejected')).toBe(true);
    expect(fixture.nativeElement.querySelector('mat-error')?.textContent).toContain(PASSWORD_HINT);
    expect(text).not.toContain('too common');
  });

  const failures: [
    number,
    string
  ][] = [
    [400, 'Registration was not successful. Please check your entries and try again.'],
    [429, 'Registration did not work. Please try again in a moment.'],
    [500, 'Registration did not work. Please try again in a moment.'],
    [0, 'Registration did not work. Please try again in a moment.'],
  ];
  failures.forEach(([status, text]) => {
    it('shows the right message for status ' + status, () => {
      const error = new HttpErrorResponse({ status, error: status === 400 ? { email: ['x'] } : {} });
      vi.spyOn(TestBed.inject(ApiService), 'registerUser').mockReturnValue(throwError(() => error));
      component.registerForm.patchValue({ username: 'a@b.de', password: 'abcdefg1', password_confirm: 'abcdefg1' });

      component.onSubmit();
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(text);
    });
  });
});
