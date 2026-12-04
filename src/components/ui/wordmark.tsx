import { STORE } from "@/lib/store";
import styles from "./wordmark.module.css";

/**
 * Logotipo: *audazia.* en minúsculas con el punto en `brand` (dueño, 04-12-2026). La fuente, el
 * tamaño y el color los pone el contenedor (header, footer, checkout, administración). Los lectores
 * de pantalla leen el nombre de la tienda, no el punto.
 */
export function Wordmark() {
  return (
    <span className={styles.wordmark} aria-label={STORE.name} role="img">
      <span aria-hidden="true">
        {STORE.name.toLowerCase()}
        <span className={styles.dot}>.</span>
      </span>
    </span>
  );
}
