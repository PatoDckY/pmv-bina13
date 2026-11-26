import "server-only";

import paquete from "../../../package.json";

// La versión se cambia en package.json y se guardará con cada jornada y evento.
export const VERSION_APP: string = paquete.version;
