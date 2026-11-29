// El rol de la sesión no permite la operación.
export class ErrorPermiso extends Error {
  constructor() {
    super("No tienes permiso para hacer esto.");
    this.name = "ErrorPermiso";
  }
}

// Error esperado cuyo mensaje se puede mostrar a la persona usuaria.
export class ErrorDeUso extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorDeUso";
  }
}
