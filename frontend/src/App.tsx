import {useEffect, useRef, useState} from 'react';
import './App.css';
import type {IncomingMessage, OutgoingMessage, Pixel} from './types';

const CANVAS_WIDTH = 900;
const CANVAS_HEIGHT = 500;
const BRUSH_SIZE = 10;
const DEFAULT_COLOR = '#ff0000';

const App = () => {
  const [pixels, setPixels] = useState<Pixel[]>([]);
  const [selectedColor, setSelectedColor] = useState<string>(DEFAULT_COLOR);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ws = useRef<WebSocket | null>(null);

  const drawPixel = (ctx: CanvasRenderingContext2D, pixel: Pixel): void => {
    ctx.beginPath();
    ctx.fillStyle = pixel.color;
    ctx.arc(pixel.x, pixel.y, pixel.size / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const redrawCanvas = (allPixels: Pixel[]): void => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    allPixels.forEach((pixel) => {
      drawPixel(ctx, pixel);
    });
  };

  const sendPixels = (newPixels: Pixel[]): void => {
    if (!ws.current || ws.current.readyState !== WebSocket.OPEN) {
      return;
    }

    const message: OutgoingMessage = {
      type: 'DRAW_PIXELS',
      payload: newPixels,
    };

    ws.current.send(JSON.stringify(message));
  };

  const getPointFromEvent = (
    event: React.MouseEvent<HTMLCanvasElement>,
  ): Pixel | null => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return null;
    }

    const rect = canvas.getBoundingClientRect();

    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      color: selectedColor,
      size: BRUSH_SIZE,
    };
  };

  const startDrawing = (
    event: React.MouseEvent<HTMLCanvasElement>,
  ): void => {
    setIsDrawing(true);

    const point = getPointFromEvent(event);

    if (!point) {
      return;
    }

    sendPixels([point]);
  };

  const draw = (event: React.MouseEvent<HTMLCanvasElement>): void => {
    if (!isDrawing) {
      return;
    }

    const point = getPointFromEvent(event);

    if (!point) {
      return;
    }

    sendPixels([point]);
  };

  const stopDrawing = (): void => {
    setIsDrawing(false);
  };

  const changeColor = (event: React.ChangeEvent<HTMLInputElement>): void => {
    setSelectedColor(event.target.value);
  };

  useEffect(() => {
    ws.current = new WebSocket('ws://localhost:7000/draw');

    ws.current.onopen = () => {
      console.log('WebSocket connected');
    };

    ws.current.onclose = () => {
      console.log('WebSocket closed');
    };

    ws.current.onmessage = (event) => {
      const decodedMessage = JSON.parse(event.data) as IncomingMessage;

      switch (decodedMessage.type) {
        case 'INIT_PIXELS':
          setPixels(decodedMessage.payload);
          break;

        case 'NEW_PIXELS':
          setPixels((prevState) => [...prevState, ...decodedMessage.payload]);
          break;

        default:
          console.log('Unknown message type:', decodedMessage.type);
      }
    };

    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, []);

  useEffect(() => {
    redrawCanvas(pixels);
  }, [pixels]);

  return (
    <div className="app">
      <h1 className="title">WebSocket Drawing Board</h1>

      <div className="toolbar">
        <label className="color-picker">
          <span>Выберите цвет:</span>
          <input
            type="color"
            value={selectedColor}
            onChange={changeColor}
          />
        </label>

        <div className="preview">
          <span>Текущий цвет:</span>
          <div
            className="preview-circle"
            style={{backgroundColor: selectedColor}}
          />
        </div>
      </div>

      <div className="canvas-wrapper">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="canvas"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
        />
      </div>
    </div>
  );
};

export default App;