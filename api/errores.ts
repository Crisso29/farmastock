import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

/** Error esperado por una regla de negocio, con su código HTTP. */
export class ErrorNegocio extends Error {
  constructor(
    readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

/** Único lugar donde los errores se convierten en respuestas HTTP. */
export function manejarErrores(error: Error, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ErrorNegocio) {
    res.status(error.estado).json({ mensaje: error.message });
  } else if (error instanceof ZodError) {
    res.status(400).json({ mensaje: error.issues[0].message });
  } else {
    console.error(error);
    res.status(500).json({ mensaje: 'Error interno del servidor' });
  }
}

/** Rol simulado por cabecera; en producción vendría de un token firmado. */
export function soloAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.header('X-Rol') !== 'ADMIN') {
    throw new ErrorNegocio(403, 'Solo el administrador puede realizar esta acción');
  }
  next();
}
