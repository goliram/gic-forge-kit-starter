import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { App } from './app';
import { APP_INFO } from './core/app-info';

describe('App', () => {
  it('renders the shell with title and navigation', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(App);
    f.detectChanges();
    await f.whenStable();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('.gfk-app-bar__brand')!.textContent).toContain(APP_INFO.title);
    expect(el.querySelectorAll('.gfk-nav-rail__item').length).toBeGreaterThanOrEqual(3);
    expect(el.querySelector('main')).not.toBeNull();
  });
});
