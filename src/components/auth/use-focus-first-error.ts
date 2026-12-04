"use client";

import { useEffect, useRef } from "react";

/**
 * Después de un envío con errores, enfoca el primer campo marcado (`aria-invalid`) del formulario.
 * Sin esto el foco se queda en el botón y el lector de pantalla no se entera de los errores de los
 * campos (los avisos `danger` ya se anuncian con role="alert"). Corre cuando cambia el resultado de
 * la acción y `pending` vuelve a false: mientras la acción corre, los campos están deshabilitados.
 * Los errores que aparecen al salir de un campo (blur) no mueven el foco.
 */
export function useFocusFirstError<T extends HTMLElement = HTMLFormElement>(result: unknown, pending: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (pending) return;
    ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [result, pending]);
  return ref;
}
