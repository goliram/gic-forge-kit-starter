import { EnvironmentProviders, Injectable, inject, makeEnvironmentProviders, provideAppInitializer, signal } from '@angular/core';

/**
 * Settings that differ per environment (DEV/UAT/PROD). Served as /config.json by server/app.mjs from APP_* variables
 * in ecosystem.config.cjs, so one build is promoted unchanged through every environment.
 * Locally (`npm start`) the file comes from public/config.json.
 */
export interface RuntimeConfig {
  name: string;
  version: string;
  envName: string;
  apiBaseUrl: string;
  [key: string]: unknown;
}

const FALLBACK: RuntimeConfig = { name: 'app', version: 'dev', envName: 'LOCAL', apiBaseUrl: '/api' };

@Injectable({ providedIn: 'root' })
export class RuntimeConfigService {
  private readonly state = signal<RuntimeConfig>(FALLBACK);
  readonly config = this.state.asReadonly();

  async load(): Promise<void> {
    try {
      // Relative URL so it works under any base path.
      const res = await fetch('config.json', { cache: 'no-cache' });
      if (res.ok) this.state.set({ ...FALLBACK, ...(await res.json()) });
    } catch {
      console.warn('[config] config.json not available, using defaults');
    }
  }

  get<T = unknown>(key: string): T | undefined {
    return this.state()[key] as T | undefined;
  }
}

export function provideRuntimeConfig(): EnvironmentProviders {
  return makeEnvironmentProviders([provideAppInitializer(() => inject(RuntimeConfigService).load())]);
}
