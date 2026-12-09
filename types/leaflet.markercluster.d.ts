/// <reference types="leaflet.markercluster" />

// The plugin exports this class as an ES module, but ships types for Leaflet 2.
// Use the matching Leaflet 1.9 declaration for the class used by the map.
declare module 'leaflet.markercluster' {
  export { MarkerClusterGroup } from 'leaflet';
}
