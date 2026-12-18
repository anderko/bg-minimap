// Where the backend lives. On the web the app and the API share one address, so this is empty
// and requests are relative. A packaged mobile app runs from a local address and has to be told:
// build it with VITE_SERVER_URL=https://<the deployed site>.
export const SERVER = (import.meta.env.VITE_SERVER_URL ?? '').replace(/\/+$/, '');

/** Base of the versioned API. A new major version gets a new prefix; old apps keep working. */
export const API = `${SERVER}/api/v1`;

/** Detail tiles and the files built next to them (borders, districts, places abroad). */
export const TILES = SERVER ? `${SERVER}/tiles/` : 'tiles/';

/** Address to put into shared links: the site itself, also when running inside a mobile app. */
export const PUBLIC_URL = SERVER ? `${SERVER}/` : location.origin + location.pathname;
