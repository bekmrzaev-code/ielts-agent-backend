import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, body } = request;
    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: (data) => {
          const duration = Date.now() - startTime;
          console.log(
            `${method} ${url} - ${duration}ms`,
          );
        },
        error: (err) => {
          const duration = Date.now() - startTime;
          console.error(
            `${method} ${url} - ERROR - ${duration}ms - ${err.message}`,
          );
        },
      }),
    );
  }
}
