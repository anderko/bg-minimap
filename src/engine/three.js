// three.js r128 with the map controls, as one object the way the engine has always used it.
import * as T from 'three';
import { MapControls } from 'three/examples/jsm/controls/OrbitControls.js';

export const THREE = Object.assign({}, T, { MapControls });
