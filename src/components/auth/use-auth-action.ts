"use client";

import { startTransition, useActionState } from "react";
import { useRouter } from "next/navigation";
import type { AuthState } from "@/lib/auth/actions";
import { toCartLines } from "@/lib/cart/totals";
import { useCartStore } from "@/store/cart-store";
import { useWishlistStore } from "@/store/wishlist-store";
import { useCaptcha } from "./captcha";

const IDLE: AuthState = { status: "idle" };

/**
 * Envuelve una acción de autenticación: le agrega el carro del cliente (para fusionarlo con
 * cart_items) y, al entrar, reemplaza el store con el carro fusionado y navega a `next`.
 * También lleva el captcha (Turnstile): `captchaField` va dentro del formulario.
 */
export function useAuthAction(action: (prev: AuthState, formData: FormData) => Promise<AuthState>) {
  const router = useRouter();
  const captcha = useCaptcha();
  const [state, dispatch, pending] = useActionState(async (prev: AuthState, formData: FormData) => {
    formData.set("cart", JSON.stringify(toCartLines(useCartStore.getState().items)));
    await captcha.attach(formData);
    const next = await action(prev, formData);
    // El token es de un solo uso: si la acción falló, el próximo intento necesita otro
    captcha.reset();
    if (next.status === "signed-in") {
      // Si la fusión falló, el servidor devuelve [] y se conserva el carro local
      if (next.items.length > 0) useCartStore.getState().replaceItems(next.items);
      // Otra sesión: los corazones vuelven a preguntar por los favoritos (7.5)
      useWishlistStore.getState().reset();
      router.replace(next.next);
      router.refresh();
    }
    return next;
  }, IDLE);

  /** Envía sin el reset automático de los formularios de React 19 (se conservan los valores) */
  function submit(formData: FormData) {
    startTransition(() => dispatch(formData));
  }

  return { state, submit, pending, captchaField: captcha.field };
}
