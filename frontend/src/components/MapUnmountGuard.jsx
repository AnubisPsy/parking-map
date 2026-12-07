import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

// Al salir de la página durante una animación de zoom (el encuadre inicial, por
// ejemplo), Leaflet ejecuta después un cuadro pendiente sobre el mapa ya destruido
// y lanza "Cannot read properties of undefined (reading '_leaflet_pos')". Ese
// cuadro no se puede cancelar: cuando el mapa se destruye se deja sin efecto.
//
// Se hace en el evento 'unload' de Leaflet y no al desmontar el efecto: en
// desarrollo, StrictMode desmonta y vuelve a montar los efectos sobre el mismo
// mapa vivo, y anular las funciones ahí dejaba el zoom sin funcionar.
export default function MapUnmountGuard() {
  const map = useMap();
  useEffect(() => {
    const neutralize = () => {
      map._animatingZoom = false;
      map._moveStart = () => map;
      map._animateZoom = () => map;
    };
    map.once('unload', neutralize);
    // Sin limpieza: el componente se desmonta antes de que el mapa se destruya,
    // y quitar el aviso aquí impediría que llegara
  }, [map]);
  return null;
}
