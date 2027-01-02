import { detectRooms } from './detect-rooms';

self.onmessage = ({ data }) => self.postMessage(detectRooms(data));
