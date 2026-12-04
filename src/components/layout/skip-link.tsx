const TARGET_ID = "contenido";

// *Ir al contenido*: el primer Tab de la página salta el header (promo, categorías, buscador,
// cuenta y carro). Va antes del header; SkipTarget va justo antes del contenido de la página.
export function SkipLink() {
  return (
    <a href={`#${TARGET_ID}`} className="skip-link">
      Ir al contenido
    </a>
  );
}

// Destino sin tamaño: con tabIndex -1 recibe el foco, y el siguiente Tab sigue dentro del contenido
export function SkipTarget() {
  return <div id={TARGET_ID} tabIndex={-1} className="skip-target" />;
}
