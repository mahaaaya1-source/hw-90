import express from 'express';
import cors from 'cors';
import expressWs from 'express-ws';
import {ActiveConnections, IncomingMessage, OutgoingMessage, Pixel} from './types';

const appBase = express();
const wsInstance = expressWs(appBase);
const app = wsInstance.app;

const port = 8000;

app.use(cors());

const router = express.Router();

const activeConnections: ActiveConnections = {};
const pixels: Pixel[] = [];

const sendToClient = (clientId: string, message: OutgoingMessage): void => {
  const connection = activeConnections[clientId];

  if (!connection) {
    return;
  }

  connection.send(JSON.stringify(message));
};

const sendToAllClients = (message: OutgoingMessage): void => {
  Object.keys(activeConnections).forEach((clientId) => {
    sendToClient(clientId, message);
  });
};

router.ws('/draw', (ws) => {
  const clientId = crypto.randomUUID();

  console.log('Client connected:', clientId);

  activeConnections[clientId] = ws;

  sendToClient(clientId, {
    type: 'INIT_PIXELS',
    payload: pixels,
  });

  ws.on('message', (msg) => {
    try {
      const decodedMessage = JSON.parse(msg.toString()) as IncomingMessage;

      switch (decodedMessage.type) {
        case 'DRAW_PIXELS': {
          const newPixels = decodedMessage.payload.filter((pixel) => {
            return (
              typeof pixel.x === 'number' &&
              typeof pixel.y === 'number' &&
              typeof pixel.color === 'string' &&
              typeof pixel.size === 'number'
            );
          });

          if (newPixels.length === 0) {
            return;
          }

          pixels.push(...newPixels);

          sendToAllClients({
            type: 'NEW_PIXELS',
            payload: newPixels,
          });
          break;
        }

        default:
          console.log('Unknown message type:', decodedMessage.type);
      }
    } catch (error) {
      console.log('Invalid message:', error);
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected:', clientId);
    delete activeConnections[clientId];
  });
});

app.use(router);

app.listen(port, () => {
  console.log(`Server started on port ${port}`);
});