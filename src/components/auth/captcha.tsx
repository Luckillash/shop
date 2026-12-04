"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { CAPTCHA_FIELD, CAPTCHA_SITE_KEY } from "@/lib/auth/captcha";
import styles from "./auth.module.css";

// Widget de Cloudflare Turnstile sin dependencias: carga el script en modo explícito una sola vez.
// appearance "interaction-only": casi siempre es invisible; solo aparece si Cloudflare necesita
// que la persona haga clic. El token es de un solo uso: se pide uno nuevo después de cada envío.
// Mientras es invisible, el contenedor queda fuera del flujo (data-visible ausente) para no sumar
// un espacio vacío al gap del formulario.

type TurnstileOptions = {
  sitekey: string;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
  "before-interactive-callback": () => void;
  appearance: "interaction-only";
  size: "flexible";
  language: string;
  "response-field": boolean;
};

type TurnstileApi = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
/** Cuánto espera un envío a que llegue el token antes de mandarse sin él */
const TOKEN_WAIT_MS = 8000;

let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile no cargó")));
    script.onerror = () => {
      scriptPromise = null; // el próximo formulario lo vuelve a intentar
      reject(new Error("Turnstile no cargó"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

function TurnstileWidget({
  siteKey,
  tokenRef,
  widgetRef,
  container,
}: {
  siteKey: string;
  tokenRef: RefObject<string | null>;
  widgetRef: RefObject<string | null>;
  container: RefObject<HTMLDivElement | null>;
}) {

  useEffect(() => {
    let cancelled = false;
    let widgetId: string | null = null;
    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !container.current) return;
        widgetId = turnstile.render(container.current, {
          sitekey: siteKey,
          callback: (token) => {
            tokenRef.current = token;
          },
          "expired-callback": () => {
            tokenRef.current = null;
          },
          "error-callback": () => {
            tokenRef.current = null;
          },
          // Cloudflare necesita que la persona haga clic: se muestra la casilla
          "before-interactive-callback": () => {
            container.current?.setAttribute("data-visible", "");
          },
          appearance: "interaction-only",
          size: "flexible",
          language: "es",
          // El token viaja en CAPTCHA_FIELD (lo agrega useCaptcha), no en cf-turnstile-response
          "response-field": false,
        });
        widgetRef.current = widgetId;
      })
      .catch((error) => {
        // Sin el script, el envío va sin token y Supabase responde captcha_failed (mensaje en el form)
        console.error("[captcha]", error);
      });
    return () => {
      cancelled = true;
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
      widgetRef.current = null;
      tokenRef.current = null;
    };
  }, [siteKey, tokenRef, widgetRef, container]);

  return <div ref={container} className={styles.captcha} />;
}

/**
 * Captcha para un formulario de Supabase Auth. `field` va dentro del formulario (null si no hay
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY), `attach` agrega el token al FormData antes de la acción
 * (espera un poco si todavía no llega) y `reset` pide uno nuevo después de usarlo.
 */
export function useCaptcha() {
  const tokenRef = useRef<string | null>(null);
  const widgetRef = useRef<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const attach = useCallback(async (formData: FormData) => {
    if (!CAPTCHA_SITE_KEY) return;
    const deadline = Date.now() + TOKEN_WAIT_MS;
    while (!tokenRef.current && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (tokenRef.current) formData.set(CAPTCHA_FIELD, tokenRef.current);
  }, []);

  const reset = useCallback(() => {
    tokenRef.current = null;
    containerRef.current?.removeAttribute("data-visible");
    if (widgetRef.current && window.turnstile) window.turnstile.reset(widgetRef.current);
  }, []);

  const field = CAPTCHA_SITE_KEY ? (
    <TurnstileWidget siteKey={CAPTCHA_SITE_KEY} tokenRef={tokenRef} widgetRef={widgetRef} container={containerRef} />
  ) : null;

  return { field, attach, reset };
}
