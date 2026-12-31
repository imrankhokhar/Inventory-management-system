"use client";

import { useRef, useState } from "react";
import { Eraser, Upload } from "lucide-react";

type SignatureFieldProps = {
  id: string;
  name: string;
  /** Whose signature it is, for screen readers. */
  person: string;
  /** A data URL, or empty. */
  value: string;
  onChange: (value: string) => void;
};

const WIDTH = 600;
const HEIGHT = 200;

/** Sign with a mouse or finger, or upload a photo of a signature. */
export function SignatureField({ id, name, person, value, onChange }: SignatureFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  // A saved signature is shown as a picture until it is cleared.
  const [showSaved, setShowSaved] = useState(Boolean(value));
  const [error, setError] = useState("");

  function paper(clear: boolean) {
    const context = canvasRef.current!.getContext("2d")!;
    if (clear) {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, WIDTH, HEIGHT);
    }
    context.strokeStyle = "#111827";
    context.lineWidth = 4;
    context.lineCap = "round";
    context.lineJoin = "round";
    return context;
  }

  function position(event: React.PointerEvent<HTMLCanvasElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    return [
      ((event.clientX - box.left) / box.width) * WIDTH,
      ((event.clientY - box.top) / box.height) * HEIGHT,
    ] as const;
  }

  function stop() {
    if (!drawing.current) return;
    drawing.current = false;
    onChange(canvasRef.current!.toDataURL("image/png"));
  }

  function clear() {
    setError("");
    setShowSaved(false);
    if (canvasRef.current) paper(true);
    onChange("");
  }

  function upload(file: File) {
    setError("");
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = WIDTH;
      canvas.height = HEIGHT;
      const context = canvas.getContext("2d")!;
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, WIDTH, HEIGHT);
      const scale = Math.min(WIDTH / image.width, HEIGHT / image.height);
      const [w, h] = [image.width * scale, image.height * scale];
      context.drawImage(image, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
      URL.revokeObjectURL(url);
      onChange(canvas.toDataURL("image/jpeg", 0.85));
      setShowSaved(true);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      setError("This file could not be opened. Please choose a PNG or JPG photo.");
    };
    image.src = url;
  }

  return (
    <div>
      <input type="hidden" name={name} value={value} />
      {showSaved && value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={value}
          alt={`Signature of ${person}`}
          className="aspect-[3/1] w-full max-w-md rounded-[18px] border-2 border-slate-200 bg-[#ffffff] object-contain"
        />
      ) : (
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          role="img"
          aria-label={`Box for the signature of ${person}`}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            const context = paper(!value);
            const [x, y] = position(event);
            drawing.current = true;
            context.beginPath();
            context.moveTo(x, y);
            context.lineTo(x, y);
            context.stroke();
          }}
          onPointerMove={(event) => {
            if (!drawing.current) return;
            const context = canvasRef.current!.getContext("2d")!;
            context.lineTo(...position(event));
            context.stroke();
          }}
          onPointerUp={stop}
          onPointerCancel={stop}
          className="block aspect-[3/1] w-full max-w-md cursor-crosshair touch-none rounded-[18px] border-2 border-dashed border-slate-200 bg-[#ffffff]"
        />
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <label
          htmlFor={id}
          className="btn btn-soft btn-sm cursor-pointer focus-within:outline-3 focus-within:outline-[var(--accent)]"
        >
          <Upload className="h-4 w-4" />
          Upload photo
          <input
            id={id}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label={`Upload the signature of ${person}`}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) upload(file);
            }}
          />
        </label>
        {value && (
          <button type="button" onClick={clear} className="btn btn-soft btn-sm">
            <Eraser className="h-4 w-4" />
            Clear
          </button>
        )}
        {!value && <span className="text-xs text-slate-500">Sign in the box, or upload a photo.</span>}
      </div>
      {error && (
        <p className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
