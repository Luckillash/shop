"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { applyCoupon } from "@/lib/cart/actions";
import type { AppliedCoupon } from "@/lib/cart/coupon";
import { toCartLines } from "@/lib/cart/totals";
import { useCartStore } from "@/store/cart-store";
import styles from "./cart.module.css";

type CouponFormProps = {
  /** Cupón validado por el servidor (null mientras se revisa o si no hay) */
  coupon: AppliedCoupon | null;
  onApplied: (coupon: AppliedCoupon) => void;
  onRemoved: () => void;
};

// Cupón del template Carro: TextField + "Aplicar cupón" → "Aplicando". El descuento lo calcula
// el servidor (validate_coupon) y place_order lo vuelve a calcular al crear el pedido.
export function CouponForm({ coupon, onApplied, onRemoved }: CouponFormProps) {
  const couponCode = useCartStore((s) => s.couponCode);
  const setCouponCode = useCartStore((s) => s.setCouponCode);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const appliedId = useId();
  const rootRef = useRef<HTMLDivElement & HTMLFormElement>(null);
  // Aplicar y Quitar reemplazan el formulario por el cupón aplicado (y al revés): el botón con el
  // foco desaparece. Se enfoca *Quitar cupón* (que lee "Cupón X aplicado") o el campo del código.
  const focusNext = useRef<"remove" | "input" | null>(null);

  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target) rootRef.current?.querySelector<HTMLElement>(target === "remove" ? "button" : "input")?.focus();
  }, [couponCode, error]);

  if (couponCode) {
    return (
      <div className={styles.coupon} ref={rootRef}>
        <p className={styles.applied}>
          <span id={appliedId}>
            Cupón <span className={styles.code}>{couponCode}</span>{" "}
            {coupon ? "aplicado" : <span className={styles.muted}>(revisando)</span>}
            {coupon?.description && <span className={styles.muted}> · {coupon.description}</span>}
          </span>
          <Button
            variant="ghost"
            size="sm"
            aria-describedby={appliedId}
            onClick={() => {
              focusNext.current = "input";
              setCouponCode(null);
              onRemoved();
            }}
          >
            Quitar cupón
          </Button>
        </p>
      </div>
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") ?? "").trim();
    if (!code) {
      focusNext.current = "input";
      setError("Escribe el código de tu cupón.");
      return;
    }
    startTransition(async () => {
      try {
        const result = await applyCoupon(code, toCartLines(useCartStore.getState().items));
        if (result.ok) {
          focusNext.current = "remove";
          setError(null);
          setCouponCode(result.coupon.code);
          onApplied(result.coupon);
        } else {
          focusNext.current = "input";
          setError(result.message);
        }
      } catch {
        focusNext.current = "input";
        setError("No pudimos revisar el cupón. Vuelve a intentarlo.");
      }
    });
  }

  return (
    <form className={styles.coupon} onSubmit={submit} noValidate ref={rootRef}>
      <TextField
        label="Cupón de descuento"
        name="code"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={40}
        error={error ?? undefined}
        onChange={() => error && setError(null)}
      />
      <Button type="submit" variant="secondary" loading={pending} className={styles.couponButton}>
        {pending ? "Aplicando" : "Aplicar cupón"}
      </Button>
    </form>
  );
}
