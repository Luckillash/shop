import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/catalog/breadcrumbs";
import catalog from "@/components/catalog/catalog.module.css";
import { DeliveryEstimate } from "@/components/catalog/delivery-estimate";
import { DeliveryInfo } from "@/components/catalog/delivery-info";
import { ProductGallery } from "@/components/catalog/product-gallery";
import { ProductGrid } from "@/components/catalog/product-grid";
import { ProductPurchase } from "@/components/catalog/product-purchase";
import { WriteReview } from "@/components/catalog/review-dialog";
import styles from "@/components/catalog/product.module.css";
import { Badge } from "@/components/ui/badge";
import { Rating } from "@/components/ui/rating";
import { productDetails } from "@/lib/catalog/mappers";
import {
  getProductBySlug,
  getProductSlugs,
  getRelatedProducts,
  getReviews,
  getVariantStock,
  type ProductDetail,
  type ProductReview,
} from "@/lib/catalog/queries";
import { attributeGroups } from "@/lib/catalog/variants";
import { formatLongDate } from "@/lib/format/dates";
import { formatAverage, reviewCountLabel, reviewSignature } from "@/lib/reviews/review";
import { ogImageUrl, productDescription, publicPage } from "@/lib/seo/metadata";

// El catálogo es chico: se prerenderizan todas las fichas. Las nuevas usan el App Shell
// y se completan después de la primera visita (ISR con Cache Components).
export async function generateStaticParams() {
  const slugs = await getProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

// Reutiliza getProductBySlug ('use cache', tags products y product:<slug>), la misma entrada que
// ProductView: no hay una consulta extra. Sin stock (cambia demasiado para la metadata).
export async function generateMetadata({ params }: PageProps<"/productos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  // Slug inexistente: la plantilla 404 ya agrega noindex (responde 200, trampa 48)
  if (!product) return { title: "Página no encontrada" };
  const prices = product.variants.map((v) => v.price);
  return {
    ...publicPage({
      title: product.name,
      description: productDescription({ ...product, prices }),
      path: `/productos/${product.slug}`,
      // Hasta 4 fotos, en el orden de la galería. Si no tiene, la imagen de la marca
      images: product.images.slice(0, 4).map((image) => ({ url: ogImageUrl(image.url), alt: image.alt })),
    }),
    ...(prices.length > 0 && {
      other: { "product:price:amount": String(Math.min(...prices)), "product:price:currency": "CLP" },
    }),
  };
}

export default function ProductPage({ params }: PageProps<"/productos/[slug]">) {
  return (
    <main className={catalog.main}>
      <Suspense fallback={<div className={styles.skeleton} aria-hidden="true" />}>
        <ProductView params={params} />
      </Suspense>
    </main>
  );
}

async function ProductView({ params }: Pick<PageProps<"/productos/[slug]">, "params">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  // Promedio y total de product_catalog, con el tag del producto: cambian al publicar (7.6)
  const reviews = await getReviews(product.id);
  const minPrice = Math.min(...product.variants.map((v) => v.price));
  const onSale = product.compareAt != null && product.compareAt > minPrice;
  const details = productDetails(product.metadata);

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Inicio", href: "/" },
          ...(product.category
            ? [{ label: product.category.name, href: `/categorias/${product.category.slug}` }]
            : []),
          { label: product.name },
        ]}
      />

      <div className={styles.top}>
        <ProductGallery images={product.images} badge={onSale ? "Oferta" : undefined} />

        <div className={styles.buy}>
          {product.brand && <p className={catalog.overline}>{product.brand}</p>}
          <h1 className={styles.name}>{product.name}</h1>
          {reviews.average != null && (
            <a href="#opiniones" className={styles.ratingLink}>
              <Rating value={reviews.average} count={reviews.count} />
            </a>
          )}

          <Suspense fallback={<Purchase product={product} stock={null} />}>
            <PurchaseWithStock product={product} />
          </Suspense>

          {/* Fecha para la comuna del visitante: se calcula en el navegador (B35) */}
          <DeliveryInfo shipping={<DeliveryEstimate />} />
        </div>
      </div>

      <div className={styles.info}>
        <section className={styles.infoBlock} aria-labelledby="descripcion">
          <h2 id="descripcion" className={catalog.sectionTitle}>
            Descripción
          </h2>
          {product.description && <p className={styles.text}>{product.description}</p>}
          {product.metadata.origen && <p className={styles.text}>{product.metadata.origen}.</p>}
        </section>
        <section className={styles.infoBlock} aria-labelledby="detalles">
          <h2 id="detalles" className={catalog.sectionTitle}>
            Detalles
          </h2>
          <dl className={styles.details}>
            {details.map((d) => (
              <div key={d.label} className={styles.detailRow}>
                <dt>{d.label}</dt>
                <dd>{d.value}</dd>
              </div>
            ))}
            <div className={styles.detailRow}>
              <dt>SKU</dt>
              <dd>
                {product.variants.map((v) => (
                  <span key={v.id} className={styles.sku}>
                    {product.variants.length > 1 && `${v.name}: `}
                    <code>{v.sku}</code>
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Template Ficha · Opiniones (7.6): resumen con *Escribir una opinión* y la firma Nombre · Comuna */}
      <section className={styles.opinions} aria-labelledby="opiniones-titulo" id="opiniones">
        <div className={styles.opinionsSummary}>
          <h2 id="opiniones-titulo" className={catalog.sectionTitle}>
            Opiniones
          </h2>
          {reviews.average != null ? (
            <>
              <p className={styles.average}>
                {formatAverage(reviews.average)} <span className={styles.averageOf}>de 5</span>
              </p>
              <Rating value={reviews.average} size="lg" showValue={false} />
              <p className={catalog.muted}>{reviewCountLabel(reviews.count)}</p>
            </>
          ) : (
            <p className={catalog.muted}>
              Todavía no hay opiniones de este producto. Las publican quienes ya lo recibieron.
            </p>
          )}
          <WriteReview
            productId={product.id}
            productPath={`/productos/${product.slug}`}
            productName={product.name}
            image={product.images[0]?.url ?? null}
            variantLabel={attributeGroups(product.variants)[0]?.label ?? null}
          />
        </div>
        {reviews.items.length > 0 && (
          <ul className={styles.reviews}>
            {reviews.items.map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </ul>
        )}
      </section>

      {product.category && <Related categoryId={product.category.id} productId={product.id} />}
    </>
  );
}

// Una opinión: la firma la puso la BD al publicar (M11); sin comuna en el retiro en tienda
function ReviewCard({ review }: { review: ProductReview }) {
  const byline = [reviewSignature(review.author_name, review.author_commune), formatLongDate(new Date(review.created_at))]
    .filter(Boolean)
    .join(" · ");
  return (
    <li className={styles.review}>
      <div className={styles.reviewHead}>
        <Rating value={review.rating} showValue={false} />
        <Badge tone="success" icon="check">
          Compra verificada
        </Badge>
      </div>
      {review.title && <p className={styles.reviewTitle}>{review.title}</p>}
      {review.body && <p className={styles.reviewBody}>{review.body}</p>}
      <p className={styles.reviewByline}>{byline}</p>
    </li>
  );
}

function Purchase({ product, stock }: { product: ProductDetail; stock: Record<string, number> | null }) {
  return (
    <ProductPurchase
      productId={product.id}
      slug={product.slug}
      productName={product.name}
      image={product.images[0]?.url ?? null}
      compareAt={product.compareAt}
      variants={product.variants}
      stock={stock}
    />
  );
}

// El stock va aparte, con vida corta (cacheLife "seconds"), para no dejar la ficha entera dinámica
async function PurchaseWithStock({ product }: { product: ProductDetail }) {
  const stock = await getVariantStock(product.id);
  return <Purchase product={product} stock={stock} />;
}

async function Related({ categoryId, productId }: { categoryId: string; productId: string }) {
  const related = await getRelatedProducts(categoryId, productId);
  if (related.length === 0) return null;

  return (
    <section className={catalog.section} aria-labelledby="relacionados">
      <h2 id="relacionados" className={catalog.sectionTitle}>
        Te podría gustar
      </h2>
      <ProductGrid items={related} />
    </section>
  );
}
