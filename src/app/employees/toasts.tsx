// toasts.tsx - Pega estas funciones en tu archivo o crea este helper

import { toast } from "react-hot-toast";

// ✅ Toast de éxito (check verde) - como "USUARIO ACTUALIZADO" y "USUARIO DADO DE BAJA"
export function toastSuccess(message: string) {
  toast.custom(
    (t) => (
      <div
        className={`flex items-center gap-3 bg-white border border-gray-200 shadow-lg rounded-lg px-5 py-3 min-w-[220px] transition-all ${
          t.visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
        }`}
      >
        <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-green-400">
          <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <span className="font-bold text-gray-800 uppercase text-sm tracking-wide">{message}</span>
      </div>
    ),
    { duration: 2500 }
  );
}

// ⚠️ Toast de advertencia (! rojo) - como "TODO LOS CAMPOS CON * SON REQUERIDOS"
export function toastWarning(message: string) {
  toast.custom(
    (t) => (
      <div className={`flex items-center gap-3 bg-white border border-gray-200 shadow-lg rounded-lg px-5 py-3 min-w-[240px] transition-all ${t.visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"}`}>
        <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-red-500 shrink-0">
          <span className="text-red-500 font-bold text-lg leading-none">!</span>
        </div>
        <span className="font-bold text-gray-800 uppercase text-sm tracking-wide">{message}</span>
      </div>
    ),
    { duration: 3000 }
  );
}