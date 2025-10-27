import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';

interface ErrorResponse {
  success: false;
  message: string;
  stack?: string;
}

interface HttpError extends Error {
  status?: number;
  statusCode?: number;
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const error = err as HttpError;

  logger.error('Error occurred', {
    message: error.message || 'Unknown error',
    stack: error.stack,
    path: req.path,
    method: req.method,
    body: req.body,
  });

  const statusCode = error.status || error.statusCode || 500;
  const message = error.message || 'Internal server error';

  const response: ErrorResponse = {
    success: false,
    message,
  };

  // Include stack trace in development
  if (process.env.NODE_ENV === 'development' && error.stack) {
    response.stack = error.stack;
  }

  res.status(statusCode).json(response);
}
