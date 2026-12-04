import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { TextField } from "@/components/ui/text-field";
import { useFocusFirstError } from "./use-focus-first-error";

function Form({ result, pending, error }: { result: object; pending: boolean; error?: string }) {
  const ref = useFocusFirstError(result, pending);
  return (
    <form ref={ref}>
      <TextField label="Nombre" />
      <TextField label="Correo" error={error} disabled={pending} />
    </form>
  );
}

test("después del envío enfoca el primer campo con error, no mientras la acción corre", () => {
  const idle = {};
  const { rerender } = render(<Form result={idle} pending={false} />);
  expect(document.activeElement).toBe(document.body);

  rerender(<Form result={idle} pending />);
  const failed = { status: "error" };
  rerender(<Form result={failed} pending={false} error="Escribe tu correo." />);
  expect(document.activeElement).toBe(screen.getByLabelText("Correo"));
});

test("un error que aparece sin un resultado nuevo (al salir del campo) no mueve el foco", () => {
  const idle = {};
  const { rerender } = render(<Form result={idle} pending={false} />);
  screen.getByLabelText("Nombre").focus();
  rerender(<Form result={idle} pending={false} error="Escribe tu correo." />);
  expect(document.activeElement).toBe(screen.getByLabelText("Nombre"));
});
