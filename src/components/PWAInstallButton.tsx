import {Download, Share, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({compact = false}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] text-[#08090B] font-semibold transition-all duration-150 hover:bg-[#FB923C] active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3.5 py-2 text-xs min-h-[40px]' : 'px-5 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        Instalar app
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 dark:border-white/10 bg-white dark:bg-white/[0.04] text-zinc-900 dark:text-zinc-100 font-medium transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'px-3.5 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
          }`}
        >
          <Share className="h-4 w-4 shrink-0" />
          Instalar en iOS
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Instrucciones para instalar en iPhone o iPad"
          >
            <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111317] border border-zinc-200 dark:border-white/10 p-6 shadow-2xl animate-toast-enter">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">
                  Instalar en iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer"
                  aria-label="Cerrar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <li>
                  1. Pulsa <strong>Compartir</strong> en la barra de Safari.
                </li>
                <li>
                  2. Elige <strong>Añadir a pantalla de inicio</strong>.
                </li>
                <li>
                  3. Confirma con <strong>Añadir</strong> para usarla a pantalla completa con notificaciones.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-xl bg-[#F97316] text-[#08090B] text-sm font-semibold hover:bg-[#FB923C] transition-colors cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
