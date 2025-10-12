import * as Sentry from '@sentry/nextjs';

export class SentryService {
  private static instance: SentryService;
  private isInitialized: boolean = false;

  private constructor() {}

  public static getInstance(): SentryService {
    if (!SentryService.instance) {
      SentryService.instance = new SentryService();
    }
    return SentryService.instance;
  }

  public initialize(): void {
    if (this.isInitialized) return;

    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV || 'development',
      tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
      debug: process.env.NODE_ENV === 'development',
      beforeSend(event) {
        // Filter out health check requests
        if (event.request?.url?.includes('/api/health')) {
          return null;
        }
        return event;
      },
      integrations: [
        new Sentry.Integrations.Http({ tracing: true }),
        new Sentry.Integrations.Express({ app: undefined }),
        new Sentry.Integrations.OnUncaughtException(),
        new Sentry.Integrations.OnUnhandledRejection(),
      ],
    });

    this.isInitialized = true;
  }

  public captureException(error: Error, context?: any): void {
    Sentry.withScope((scope) => {
      if (context) {
        scope.setContext('additional', context);
      }
      Sentry.captureException(error);
    });
  }

  public captureMessage(message: string, level: 'info' | 'warning' | 'error' = 'info', context?: any): void {
    Sentry.withScope((scope) => {
      if (context) {
        scope.setContext('additional', context);
      }
      scope.setLevel(level);
      Sentry.captureMessage(message);
    });
  }

  public setUser(user: { id: string; email?: string; role?: string }): void {
    Sentry.setUser({
      id: user.id,
      email: user.email,
      role: user.role,
    });
  }

  public addBreadcrumb(message: string, category: string, level: 'info' | 'warning' | 'error' = 'info'): void {
    Sentry.addBreadcrumb({
      message,
      category,
      level,
      timestamp: Date.now() / 1000,
    });
  }

  public setTag(key: string, value: string): void {
    Sentry.setTag(key, value);
  }

  public setContext(key: string, context: any): void {
    Sentry.setContext(key, context);
  }

  public startTransaction(name: string, op: string): any {
    return Sentry.startTransaction({ name, op });
  }

  public finishTransaction(transaction: any): void {
    transaction.finish();
  }
}

export const sentryService = SentryService.getInstance();
