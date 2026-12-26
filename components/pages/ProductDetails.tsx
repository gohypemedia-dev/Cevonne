"use client";

// src/components/pages/ProductDetails.jsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams, useNavigate } from "@/lib/router";
import {
  Star, StarHalf, Truck, ShieldCheck, Recycle, X,
  ShoppingCart, Heart, Share2, BadgeCheck, ChevronLeft, ChevronRight,
  ThumbsUp, MessageSquare, CheckCircle2, Video,
} from "lucide-react";
import { toast } from "sonner";
import VideoHero from "@/components/media/VideoHero";
import { DEFAULT_PRODUCT_IMAGE, STATIC_ASSETS, resolveMediaAsset, resolveProductAsset } from "@/lib/assets";
import cevonneProducts, { productById as cevonneProductIndex } from "@/data/cevonneProducts";
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from "@/components/ui/accordion";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useShop } from "@/context/ShopContext";
import { useAuth } from "@/context/AuthContext";
import { useProductsCatalog } from "@/hooks/useProductsCatalog";
import { API_BASE, HAS_API_BASE } from "@/lib/api";
import sampleProduct from "@/data/sampleProduct.json";

const BASE_PRODUCT = cevonneProducts?.[0] || {};
const SAMPLE_CONTENT = sampleProduct || {};
const BASE_GALLERY = Array.isArray(BASE_PRODUCT?.media?.gallery)
  ? BASE_PRODUCT.media.gallery.map((g) => g.url || g.id).filter(Boolean)
  : [];
const findSampleProduct = (slug = "") => {
  if (!slug) return null;
  const raw = String(slug).trim();
  const key = raw.toLowerCase();
  return (
    cevonneProductIndex?.[raw] ||
    cevonneProductIndex?.[key] ||
    cevonneProducts.find(
      (item) =>
        item.id?.toLowerCase() === key ||
        item.slug?.toLowerCase() === key
    ) ||
    null
  );
};

const EMPTY_PRODUCT_VIEW = {
  id: "",
  slug: "",
  title: "",
  name: "",
  subtitle: "",
  longDescription: "",
  hero: {},
  theme: {},
  gallery: [],
  badges: [],
  benefits: [],
  ingredients_highlight: [],
  ingredients_supporting: [],
  ingredientsNote: "",
  how_to_use: [],
  claims: [],
  faqs: [],
  tags: [],
  brand: "",
  type: "",
  productType: "",
  shipping: "",
  returns: "",
  reviews: 0,
  rating: 0,
  mrp: null,
  price: 0,
  currency: "INR",
  reviewsList: [],
  finish: "",
  coverage: "",
  fragrance: "",
  videoTitle: "",
  videoDescription: "",
  ingredientsTitle: "",
  videoUrl: "",
  shades: [],
};

function resolveAsset(pth = "") {
  if (!pth) return "";
  return resolveProductAsset(pth, DEFAULT_PRODUCT_IMAGE);
}

function resolveMedia(pth = "") {
  if (!pth) return "";
  return resolveMediaAsset(pth, STATIC_ASSETS.introVideo1);
}

/* ---------- UI bits ---------- */
const RatingStars = ({ value = 0 }) => {
  const full = Math.floor(value);
  const half = value - full >= 0.5;
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`Rating ${value} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) =>
        i < full ? <Star key={i} className="h-4 w-4 fill-current" /> :
          i === full && half ? <StarHalf key={i} className="h-4 w-4 fill-current" /> :
            <Star key={i} className="h-4 w-4" />
      )}
    </div>
  );
};



/* Ultra-smooth crossfade + optional top-to-bottom slide reveal (zero snap on settle) */
function SmoothImage({
  src,
  alt,
  className = "",
  variant = "fade",
  durationMs = 420,
}: {
  src?: string;
  alt?: string;
  className?: string;
  variant?: "fade" | "slideDown" | "slideLeft";
  durationMs?: number;
}) {
  const [layers, setLayers] = useState<Array<{ id: number; src: string; animate: boolean }>>(() =>
    src ? [{ id: 1, src, animate: false }] : []
  );
  const nextIdRef = useRef(2);

  useEffect(() => {
    if (!src) return;
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      setLayers((prev) => {
        const top = prev[prev.length - 1];
        if (top?.src === src) return prev;
        const id = nextIdRef.current++;
        // Keep previous base layer + new animating top layer
        return top ? [{ ...top, animate: false }, { id, src, animate: true }] : [{ id, src, animate: false }];
      });
    };
    img.src = src;
    return () => {
      active = false;
    };
  }, [src]);

  useEffect(() => {
    if (layers.length <= 1) return;
    const t = setTimeout(() => {
      setLayers((prev) => (prev.length > 1 ? [prev[prev.length - 1]] : prev));
    }, durationMs + 40);
    return () => clearTimeout(t);
  }, [layers, durationMs]);

  const animName =
    variant === "slideDown"
      ? "pdpSlideDownIn"
      : variant === "slideLeft"
        ? "pdpSlideFromRightIn"
        : "pdpFadeZoomIn";

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <style>{`
        @keyframes pdpFadeZoomIn {
          from { opacity: 0; transform: scale(1.035); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes pdpSlideDownIn {
          from { opacity: 0; transform: translateY(-32px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pdpSlideFromRightIn {
          from { opacity: 0.92; transform: translateX(100%); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
      {layers.map((layer, index) => (
        <img
          key={layer.id}
          src={layer.src}
          alt={alt}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover will-change-transform"
          style={{
            zIndex: index + 1,
            animation: layer.animate
              ? `${animName} ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`
              : undefined,
          }}
          draggable={false}
        />
      ))}
    </div>
  );
}

/* Background cross-fader */
function BackgroundFader({ background, duration = 1100, easing = "cubic-bezier(0.16,1,0.3,1)" }) {
  const [base, setBase] = useState(background);
  const [overlay, setOverlay] = useState(background);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (background === base) return;
    setOverlay(background);
    const raf = requestAnimationFrame(() => setShow(true));
    const t = setTimeout(() => {
      setBase(background);
      setShow(false);
    }, duration);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [background, base, duration]);

  return (
    <>
      <div className="fixed inset-0 -z-20" style={{ background: base }} aria-hidden />
      <div
        className="fixed inset-0 -z-10 transition-opacity"
        style={{
          background: overlay,
          opacity: show ? 1 : 0,
          transitionDuration: `${duration}ms`,
          transitionTimingFunction: easing,
        }}
        aria-hidden
      />
    </>
  );
}

const cleanList = <T = string>(value: T[] | string | null | undefined, fallback: T[] = [] as T[]) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    const list = value
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter(Boolean);
    return (list.length ? list : fallback) as T[];
  }
  return fallback;
};

type NormalizedShade = {
  key: string;
  name: string;
  hex: string;
  thumb?: string;
  desc?: string;
  quantity?: number;
  isOutOfStock?: boolean;
  sku?: string;
};

type ShadeSource = {
  key?: string;
  id?: string;
  sku?: string;
  name?: string;
  hex?: string;
  hexColor?: string;
  thumb?: string;
  image?: string;
  imageUrl?: string;
  url?: string;
  desc?: string;
  description?: string;
  quantity?: number;
  isOutOfStock?: boolean;
  inventory?: { quantity?: number } | null;
};

type ProductDetailsSource = {
  type?: string;
  slug?: string;
  id?: string;
  name?: string;
  title?: string;
  subtitle?: string;
  image?: string;
  cardHero?: string;
  images?: Array<{ url?: string; id?: string; src?: string }>;
  gallery?: Array<string | undefined>;
  theme?: Record<string, unknown>;
  hero?: { image?: string };
  badges?: Array<{ label?: string } | string>;
  benefits?: string[];
  ingredients_highlight?: unknown[];
  ingredients_supporting?: unknown[];
  ingredientsNote?: string;
  ingredientsTitle?: string;
  how_to_use?: string[];
  howToUse?: string[];
  claims?: string[];
  faqs?: unknown[];
  tags?: string[];
  brand?: string;
  productType?: string;
  shipping?: string;
  returns?: string;
  averageRating?: number;
  rating?: number;
  mrp?: number | null;
  compareAtPrice?: number | null;
  price?: number;
  basePrice?: number;
  currency?: string;
  finish?: string;
  coverage?: string;
  fragrance?: string;
  videoTitle?: string;
  videoDescription?: string;
  videoUrl?: string;
  reviewsList?: unknown[];
  reviews?: number | unknown[];
  reviewCount?: number;
  categoryPath?: Array<string | Record<string, unknown>>;
  longDescription?: string;
  description?: string | ProductDetailsDescription;
  experience?: ProductDetailsExperience;
  pricing?: ProductDetailsPricing;
  media?: ProductDetailsMedia;
  ingredients?: ProductDetailsIngredients;
  shades?: ShadeSource[];
};

type ProductDetailsDescription = {
  body?: string;
  headline?: string;
};

type ProductDetailsExperience = {
  benefits?: string[];
  gallery?: Array<string | undefined>;
  theme?: Record<string, unknown>;
  hero?: { image?: string };
  title?: string;
  name?: string;
  subtitle?: string;
  longDescription?: string;
  categoryPath?: Array<string | Record<string, unknown>>;
  shipping?: string;
  returns?: string;
  rating?: number;
  reviewCount?: number;
  videoTitle?: string;
  videoDescription?: string;
  videoUrl?: string;
  ingredientsNote?: string;
  ingredientsTitle?: string;
  ingredientsHighlight?: unknown[];
  howToUse?: string[];
  how_to_use?: string[];
  claims?: string[];
  faqs?: unknown[];
  badges?: Array<{ label?: string } | string>;
  ingredients_highlight?: unknown[];
  ingredients_supporting?: unknown[];
  finish?: string;
  coverage?: string;
  fragrance?: string;
  reviewsList?: unknown[];
  reviews?: number | unknown[];
  productType?: string;
  type?: string;
  source?: Record<string, unknown>;
  shades?: ShadeSource[];
};

type ProductDetailsPricing = {
  price?: number;
  originalValue?: number | null;
  currency?: string;
};

type ProductDetailsMedia = {
  heroImage?: string;
  gallery?: Array<{ url?: string; id?: string }>;
};

type ProductDetailsIngredients = {
  keyActives?: Array<{ name?: string; description?: string }>;
  supportingIngredients?: unknown[];
  note?: string;
};

const normalizeShades = (
  sourceShades: ShadeSource[] = [],
  experienceShades: ShadeSource[] = [],
  gallery: Array<string | undefined> = [],
  source: ProductDetailsSource = {},
  { allowFallbackSingle = true }: { allowFallbackSingle?: boolean } = {}
) => {
  const preferred = Array.isArray(experienceShades)
    ? experienceShades.map((shade, index) => {
      const rawQty = shade.quantity ?? shade.inventory?.quantity;
      const qtyNum = rawQty !== undefined && rawQty !== null ? Number(rawQty) : undefined;
      const outOfStock = shade.isOutOfStock ?? (qtyNum !== undefined ? qtyNum <= 0 : false);
      return {
        key: shade.key ?? shade.id ?? shade.sku ?? `experience-shade-${index + 1}`,
        name: shade.name ?? `Shade ${index + 1}`,
        hex: shade.hex ?? shade.hexColor ?? "#a21caf",
        thumb: shade.imageUrl ?? shade.thumb ?? shade.image ?? shade.url ?? gallery[index],
        desc: shade.desc ?? shade.description ?? "",
        quantity: qtyNum,
        isOutOfStock: outOfStock,
        sku: shade.sku,
      };
    })
    : [];
  if (preferred.length) return preferred;

  const sourceDescription =
    source.description && typeof source.description === "object" ? source.description : undefined;

  let mapped: NormalizedShade[] = [];
  if (Array.isArray(sourceShades) && sourceShades.length > 0) {
    mapped = sourceShades.map((shade, index) => {
      const rawQty = shade.quantity ?? shade.inventory?.quantity;
      const qtyNum = rawQty !== undefined && rawQty !== null ? Number(rawQty) : undefined;
      const outOfStock = shade.isOutOfStock ?? (qtyNum !== undefined ? qtyNum <= 0 : false);
      return {
        key: shade.key ?? shade.id ?? shade.sku ?? `shade-${index + 1}`,
        name: shade.name ?? `Shade ${index + 1}`,
        hex: shade.hex ?? shade.hexColor ?? "#a21caf",
        thumb: shade.imageUrl ?? shade.thumb ?? shade.image ?? shade.url ?? gallery[index],
        desc: shade.desc ?? shade.description ?? "",
        quantity: qtyNum,
        isOutOfStock: outOfStock,
        sku: shade.sku,
      };
    });
  } else if (allowFallbackSingle && (source.type === 'single' || !sourceShades?.length)) {
    mapped = [{
      key: source.slug ?? source.id ?? 'default',
      name: source.name ?? 'Standard',
      hex: '#000000',
      thumb: source.media?.heroImage ?? gallery[0],
      desc: sourceDescription?.body ?? "",
      quantity: 99,
      isOutOfStock: false,
    }];
  }
  return mapped;
};

const buildProductView = (
  source: ProductDetailsSource = {},
  { useFallbackContent = true }: { useFallbackContent?: boolean } = {}
) => {
  const experience: ProductDetailsExperience = source.experience ?? {};
  const pricing: ProductDetailsPricing = source.pricing || {};
  const media: ProductDetailsMedia = source.media || {};
  const desc: ProductDetailsDescription = source.description && typeof source.description === "object" ? source.description : {};
  const descriptionText = typeof source.description === "string" ? source.description : undefined;
  const fallbackProduct: ProductDetailsSource = useFallbackContent ? BASE_PRODUCT : {};
  const fallbackContent: ProductDetailsSource = useFallbackContent ? SAMPLE_CONTENT : {};
  const fallbackGallery = useFallbackContent ? BASE_GALLERY : [];
  const fallbackProductDescription =
    typeof fallbackProduct.description === "object" ? fallbackProduct.description : undefined;
  const fallbackContentDescription =
    typeof fallbackContent.description === "object" ? fallbackContent.description : undefined;

  const ingredientsData: ProductDetailsIngredients = source.ingredients || {};
  const basePricing = fallbackProduct.pricing || {};

  const fallbackBenefits = cleanList(fallbackProduct.benefits, cleanList(fallbackContent.benefits, []));
  const fallbackClaims = cleanList(fallbackProduct.claims, cleanList(fallbackContent.claims, []));
  const fallbackFaqs = Array.isArray(fallbackProduct.faqs) && fallbackProduct.faqs.length
    ? fallbackProduct.faqs
    : Array.isArray(fallbackContent.faqs)
      ? fallbackContent.faqs
      : [];
  const fallbackHowToUse = cleanList(fallbackProduct.how_to_use, cleanList(fallbackContent.how_to_use, []));
  const fallbackIngredientsHighlight = fallbackContent.ingredients_highlight ?? [];
  const fallbackSupportingIngredients = Array.isArray(fallbackContent.ingredients_supporting)
    ? fallbackContent.ingredients_supporting
    : Array.isArray(fallbackContent.ingredients?.supportingIngredients)
      ? fallbackContent.ingredients.supportingIngredients
      : [];

  // Extract all possible image sources from the database object
  const galleryFromImages = Array.isArray(source.images)
    ? source.images.map((img) => img.url || img.id || img.src).filter(Boolean)
    : source.image
      ? [source.image]
      : source.cardHero
        ? [source.cardHero]
        : [];

  const pickGallery = (candidate) =>
    Array.isArray(candidate) && candidate.length ? candidate : null;

  const gallery =
    pickGallery(Array.isArray(media.gallery) ? media.gallery.map(g => g.url || g.id).filter(Boolean) : null) ??
    pickGallery(experience.gallery) ??
    pickGallery(source.gallery) ??
    pickGallery(galleryFromImages) ??
    (useFallbackContent ? pickGallery(fallbackContent.gallery) : null) ??
    fallbackGallery;

  const theme = {
    ...(useFallbackContent ? fallbackContent.theme || {} : {}),
    ...(useFallbackContent ? fallbackProduct.theme || {} : {}),
    ...(source.theme || {}),
    ...(experience.theme || {}),
  };

  const hero = {
    ...(useFallbackContent ? fallbackContent.hero || {} : {}),
    ...(useFallbackContent ? fallbackProduct.hero || {} : {}),
    ...(source.hero || {}),
    ...(experience.hero || {}),
    image:
      media.heroImage ??
      source.hero?.image ??
      experience.hero?.image ??
      (useFallbackContent ? fallbackProduct.media?.heroImage : undefined) ??
      (useFallbackContent ? fallbackContent.hero?.image : undefined) ??
      galleryFromImages[0] ??
      source.image ??
      source.cardHero ??
      ""
  };

  const sanitizeBadge = (b: unknown): string => {
    if (!b) return "";
    if (typeof b === "string") return b === "[object Object]" ? "" : b.trim();
    if (typeof b === "object") {
      const val = (b as Record<string, unknown>).label ?? (b as Record<string, unknown>).name ?? (b as Record<string, unknown>).text ?? "";
      return typeof val === "string" && val !== "[object Object]" ? val.trim() : "";
    }
    return "";
  };

  const rawBadges = source.badges ?? experience.badges ?? (useFallbackContent ? fallbackProduct.badges ?? fallbackContent.badges : []);
  const badges = (Array.isArray(rawBadges) ? rawBadges : typeof rawBadges === "string" ? (rawBadges as string).split(/[\n,]/) : [])
    .map(sanitizeBadge)
    .filter(Boolean);

  const benefits = cleanList(
    experience.benefits ?? source.benefits,
    useFallbackContent ? fallbackBenefits : []
  );

  const ingredients =
    ingredientsData.keyActives
      ? ingredientsData.keyActives.map(k => ({ name: k.name, why: k.description }))
      : (
        experience.ingredientsHighlight ??
        experience.ingredients_highlight ??
        source.ingredients_highlight ??
        (useFallbackContent ? fallbackProduct.ingredients_highlight : undefined) ??
        (useFallbackContent ? fallbackIngredientsHighlight : [])
      );

  const supportingIngredients =
    Array.isArray(ingredientsData.supportingIngredients)
      ? ingredientsData.supportingIngredients
      : Array.isArray(source.ingredients_supporting)
        ? source.ingredients_supporting
        : Array.isArray(experience.ingredients_supporting)
          ? experience.ingredients_supporting
          : (useFallbackContent ? fallbackSupportingIngredients : []);

  const ingredientsNote = ingredientsData.note ?? source.ingredientsNote ?? experience.ingredientsNote ?? (useFallbackContent ? fallbackContent.ingredientsNote : "") ?? "";

  const howToUse = cleanList(
    experience.howToUse ?? experience.how_to_use ?? source.how_to_use ?? source.howToUse,
    useFallbackContent ? fallbackHowToUse : []
  );

  const claims = cleanList(experience.claims ?? source.claims, useFallbackContent ? fallbackClaims : []);

  const faqs = Array.isArray(experience.faqs ?? source.faqs)
    ? experience.faqs ?? source.faqs
    : (useFallbackContent ? fallbackFaqs : []);

  const tags = Array.isArray(source.tags) ? source.tags : (useFallbackContent ? Array.isArray(fallbackContent.tags) ? fallbackContent.tags : [] : []);
  const brand = source.brand ?? (useFallbackContent ? fallbackProduct.brand ?? fallbackContent.brand : "") ?? "";
  const productType = source.productType ?? source.type ?? (useFallbackContent ? fallbackProduct.productType ?? fallbackContent.productType : "") ?? "";

  const reviewsList = Array.isArray(source?.reviewsList)
    ? source.reviewsList
    : Array.isArray(source?.reviews)
      ? source.reviews
      : useFallbackContent && Array.isArray(fallbackContent.reviewsList)
        ? fallbackContent.reviewsList
        : [];

  const toCount = (value: unknown) => (Array.isArray(value) ? value.length : Number(value) || 0);

  const reviewCount =
    source.reviewCount ??
    (useFallbackContent
      ? experience.reviewCount ?? toCount(source.reviews) ?? toCount(fallbackProduct.reviews) ?? toCount(fallbackContent.reviews)
      : toCount(source.reviews));

  return {
    ...(useFallbackContent ? BASE_PRODUCT : {}),
    ...source,
    ...experience,
    title: source.name ?? experience.title ?? source.title ?? (useFallbackContent ? fallbackProduct.title ?? fallbackProduct.name : ""),
    name: source.name ?? experience.name ?? (useFallbackContent ? fallbackProduct.title ?? fallbackProduct.name : ""),
    subtitle:
      desc.headline ??
      experience.subtitle ??
      source.subtitle ??
      (useFallbackContent
        ? fallbackProduct.subtitle ??
        fallbackProductDescription?.headline ??
        fallbackContent.subtitle ??
        fallbackContentDescription?.headline
        : ""),
    categoryPath: experience.categoryPath ?? source.categoryPath ?? (useFallbackContent ? fallbackProduct.categoryPath ?? fallbackContent.categoryPath : []),
    longDescription:
      desc.body ??
      experience.longDescription ??
      source.longDescription ??
      descriptionText ??
      (useFallbackContent
        ? fallbackProduct.longDescription ??
        fallbackProductDescription?.body ??
        fallbackContent.longDescription ??
        fallbackContentDescription?.body
        : ""),
    hero,
    theme,
    gallery,
    badges,
    benefits,
    ingredients_highlight: ingredients,
    ingredients_supporting: supportingIngredients,
    ingredientsNote,
    how_to_use: howToUse,
    claims,
    faqs,
    tags,
    brand,
    type: productType,
    productType,
    shipping: experience.shipping ?? source.shipping ?? (useFallbackContent ? fallbackProduct.shipping ?? fallbackContent.shipping ?? "Free shipping on orders above ₹999" : ""),
    returns: experience.returns ?? source.returns ?? (useFallbackContent ? fallbackProduct.returns ?? fallbackContent.returns ?? "Easy 7-day returns on unopened items." : ""),
    reviews: Number.isFinite(reviewCount) ? reviewCount : Number(reviewCount) || reviewsList.length || 0,
    rating:
      Number.isFinite(source.averageRating) ? source.averageRating
        : Number.isFinite(experience.rating) && useFallbackContent ? experience.rating
          : Number.isFinite(source.rating) ? source.rating
            : Number(useFallbackContent ? (fallbackProduct.rating ?? fallbackProduct.averageRating ?? fallbackContent.rating ?? fallbackContent.averageRating ?? 0) : 0) || 0,
    mrp: (Number(pricing.originalValue ?? source.mrp ?? source.compareAtPrice) || null) ?? (useFallbackContent ? Number(basePricing.originalValue ?? fallbackProduct.mrp ?? fallbackProduct.price ?? fallbackContent.mrp ?? 1299) : 1299),
    price: (Number(pricing.price ?? source.price ?? source.basePrice) || null) ?? (useFallbackContent ? Number(basePricing.price ?? fallbackProduct.price ?? fallbackContent.price ?? 899) : 899),
    currency: (pricing.currency === "INR" || source.currency === "INR" || !source.currency ? "₹" : (pricing.currency || source.currency || "₹")),
    reviewsList,
    finish: source?.finish ?? experience.finish ?? (useFallbackContent ? fallbackProduct.finish ?? fallbackContent.finish : ""),
    coverage: source?.coverage ?? experience.coverage ?? (useFallbackContent ? fallbackProduct.coverage ?? fallbackContent.coverage : ""),
    fragrance: source?.fragrance ?? experience.fragrance ?? (useFallbackContent ? fallbackProduct.fragrance ?? fallbackContent.fragrance : ""),
    videoTitle: experience.videoTitle ?? source.videoTitle ?? (useFallbackContent ? fallbackProduct.experience?.videoTitle ?? fallbackContent.videoTitle : source.name ?? "Cevonne"),
    videoDescription: experience.videoDescription ?? source.videoDescription ?? (useFallbackContent ? fallbackProduct.experience?.videoDescription ?? fallbackContent.videoDescription : ""),
    ingredientsTitle: experience.ingredientsTitle ?? (useFallbackContent ? fallbackProduct.experience?.ingredientsTitle ?? fallbackContent.ingredientsTitle : "Ingredients"),
    videoUrl: experience.videoUrl ?? source.videoUrl ?? (useFallbackContent ? fallbackProduct.videoUrl ?? fallbackContent.videoUrl : undefined),
    shades: normalizeShades(source.shades, experience.shades, gallery, source, {
      allowFallbackSingle: useFallbackContent,
    }),
  };
};

/* ===== MAIN ===== */
export default function ProductDetails({ data }: { data?: any }) {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { state } = useLocation();
  const preloadedProduct = state?.product || data || null;
  const [remoteProduct, setRemoteProduct] = useState(preloadedProduct);
  const [loadingProduct, setLoadingProduct] = useState(Boolean(id && HAS_API_BASE && !preloadedProduct));
  const [productError, setProductError] = useState(null);

  /* Sticky Bar Logic */
  const [showStickyBar, setShowStickyBar] = useState(false);
  const ctaRef = useRef<HTMLDivElement | null>(null);
  const reviewsRef = useRef<HTMLDivElement | null>(null);

  /* ===== HOVER REVEAL STATE (NEW FEATURE) ===== */
  const [activeFeatureIndex, setActiveFeatureIndex] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (!ctaRef.current) return;
      const ctaBottom = ctaRef.current.getBoundingClientRect().bottom;
      const scrolledToBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 100;
      setShowStickyBar(ctaBottom < 0 && !scrolledToBottom);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (preloadedProduct) {
      setRemoteProduct(preloadedProduct);
    }
  }, [preloadedProduct]);

  useEffect(() => {
    let cancelled = false;
    if (!id || !HAS_API_BASE) {
      setLoadingProduct(false);
      return undefined;
    }
    async function load() {
      setLoadingProduct(true);
      setProductError(null);
      try {
        const response = await fetch(`${API_BASE}/products/${id}`);
        if (!response.ok) {
          const localFallback = findSampleProduct(id);
          if (!HAS_API_BASE && response.status === 404 && localFallback && !cancelled) {
            setRemoteProduct(localFallback);
            setProductError(null);
            return;
          }
          throw new Error("Failed to load product");
        }
        const payload = await response.json();
        if (!cancelled) setRemoteProduct(payload);
      } catch (err) {
        console.error(err);
        if (!cancelled) setProductError(err.message || "Unable to load product");
      } finally {
        if (!cancelled) setLoadingProduct(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const fallbackProduct = HAS_API_BASE ? null : findSampleProduct(id) || SAMPLE_CONTENT || BASE_PRODUCT;
  const sourceProduct = remoteProduct || preloadedProduct || fallbackProduct;
  const useFallbackContent = !HAS_API_BASE;
  const p = useMemo(
    () => (sourceProduct ? buildProductView(sourceProduct, { useFallbackContent }) : EMPTY_PRODUCT_VIEW),
    [sourceProduct, useFallbackContent]
  );
  const crumbs = Array.isArray(p.categoryPath) ? p.categoryPath : p.category ? [p.category] : [];
  const { cartItems, wishlist, addToCart, toggleWishlist, openDrawer } = useShop();
  const navigate = useNavigate();
  const { user, isAuthenticated, authFetch } = useAuth();
  const { products: catalogProducts } = useProductsCatalog();

  const [reviewsData, setReviewsData] = useState(() =>
    Array.isArray(p.reviewsList) ? p.reviewsList : []
  );
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState("");
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: "", comment: "" });
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [checkingPurchase, setCheckingPurchase] = useState(false);
  const [hasPurchased, setHasPurchased] = useState(false);

  useEffect(() => {
    setReviewsData(Array.isArray(p.reviewsList) ? p.reviewsList : []);
    setEditingReviewId(null);
    setReviewForm({ rating: 5, title: "", comment: "" });
  }, [p.reviewsList, p.id]);

  /* Tone & backgrounds */
  const WHITE_BG = "#ffffff";
  const defaultBg = p?.theme?.defaultBg || WHITE_BG;
  const bgScenes = useMemo(
    () =>
      p?.theme?.bgScenes || (useFallbackContent ? SAMPLE_CONTENT.theme?.bgScenes : null) || {
        hero: defaultBg,
        features: defaultBg,
        ingredients: defaultBg,
        video: defaultBg,
        shades: defaultBg,
        reviews: defaultBg,
      },
    [defaultBg, p?.theme?.bgScenes, useFallbackContent]
  );
  const bgTone = useMemo(
    () =>
      p?.theme?.bgTone || {
        hero: "light",
        features: "light",
        ingredients: "light",
        video: "dark",
        shades: "light",
        reviews: "light",
      },
    [p?.theme?.bgTone]
  );
  const [tone, setTone] = useState(bgTone.hero || "light");
  const [pageBg, setPageBg] = useState(bgScenes.hero || defaultBg);
  const toneVars = useMemo(() => {
    const dark = tone === "dark";
    return {
      "--fg": dark ? "#ffffff" : "#0f0f0f",
      "--fg-muted": dark ? "rgba(255,255,255,0.76)" : "#545b63",
      "--divider": dark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.08)",
      "--card-bg": dark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.65)",
      "--chip-bg": dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.04)",
    } as React.CSSProperties;
  }, [tone]);

  /* Smooth scene picking */
  const pageRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    const secs = Array.from(root.querySelectorAll("[data-bg-key]"));

    let rafPending = false;
    let debounceId: ReturnType<typeof setTimeout> | null = null;
    let lastKey: string | null = null;

    const compute = () => {
      rafPending = false;
      const center = window.innerHeight / 2;
      let bestKey: string | null = null;
      let bestDist = Infinity;
      secs.forEach((el) => {
        const r = el.getBoundingClientRect();
        const c = r.top + r.height / 2;
        const d = Math.abs(c - center);
        if (d < bestDist) { bestDist = d; bestKey = el.getAttribute("data-bg-key"); }
      });
      const selectedKey = bestKey;
      if (selectedKey && selectedKey !== lastKey) {
        if (debounceId) clearTimeout(debounceId);
        debounceId = setTimeout(() => {
          lastKey = selectedKey;
          setPageBg(bgScenes[selectedKey] || defaultBg);
          setTone(bgTone?.[selectedKey] || "light");
        }, 160);
      }
    };

    const onScroll = () => {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(compute);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (debounceId) clearTimeout(debounceId);
    };
  }, [bgScenes, bgTone, defaultBg]);

  /* PDP images */
  const HERO = p.hero || {};
  const heroOverlay = HERO.overlay || "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,.06) 100%)";
  const gallery = useMemo(() => (Array.isArray(p.gallery) ? p.gallery.map(resolveAsset) : []), [p.gallery]);
  const [activeImage, _setActiveImage] = useState(0);
  const [shadeImageOverride, setShadeImageOverride] = useState<string | null>(null);

  // Throttle image index updates to avoid jitter/overlap
  const changeRef = useRef(0);
  const MIN_IMAGE_CHANGE = 20;
  const setActiveImage = (next) => {
    const now = performance.now();
    if (now - changeRef.current < MIN_IMAGE_CHANGE) return; // throttle
    changeRef.current = now;
    setShadeImageOverride(null);
    _setActiveImage((curr) => (next === curr ? curr : next));
  };

  useEffect(() => {
    gallery.forEach((src) => { const i = new Image(); i.src = src; });
  }, [gallery]);

  // drag / swipe / wheel â€” but ignore interactive children so links work on desktop too
  const heroRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    let startX = 0, startY = 0, dragging = false, startIdx = 0;

    const isInteractive = (t) =>
      !!(t && (t.closest?.("a,button,input,select,textarea,[role='button']")));

    const onPointerDown = (e) => {
      if (isInteractive(e.target)) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startIdx = activeImage;
      el.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > Math.abs(e.clientY - startY) && Math.abs(dx) > 28) {
        const step = Math.round(dx / -140);
        const next = Math.max(0, Math.min(gallery.length - 1, startIdx + step));
        setActiveImage(next);
      }
    };
    const onPointerUp = (e) => {
      dragging = false;
      el.releasePointerCapture?.(e.pointerId);
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
    };
  }, [gallery.length, activeImage]);

  const heroSrc = shadeImageOverride || gallery[activeImage] || (HERO.image ? resolveAsset(HERO.image) : "");

  const featureList = useMemo(() => {
    const benefitLabels = Array.isArray(p.benefits) ? p.benefits.slice(0, 3) : [];
    const ingredientLabels = Array.isArray(p.ingredients_highlight)
      ? p.ingredients_highlight.slice(0, 3).map((ing) => ing?.name).filter(Boolean)
      : [];
    const labels = (benefitLabels.length ? benefitLabels : ingredientLabels)
      .map((label) => (typeof label === "string" ? label : `${label}`));
    if (!labels.length) return [];

    const images = [
      p.shades?.[0]?.thumb,
      p.shades?.[1]?.thumb,
      p.shades?.[2]?.thumb,
      p.hero?.image,
      gallery[0],
      ...(useFallbackContent ? [SAMPLE_CONTENT.gallery?.[0], "product1.png", "product2.png", "product3.png"] : []),
    ]
      .map(resolveAsset)
      .filter(Boolean);
    if (!images.length) return [];

    const palette = ["text-[#3f6212]", "text-[#14532d]", "text-[#166534]", "text-[#1d4ed8]"];

    return labels.map((label, idx) => ({
      label,
      img: images[idx % images.length] || resolveAsset("product1.png"),
      color: palette[idx % palette.length],
    }));
  }, [gallery, p.benefits, p.hero?.image, p.ingredients_highlight, p.shades, useFallbackContent]);

  useEffect(() => {
    if (featureList.length && activeFeatureIndex >= featureList.length) {
      setActiveFeatureIndex(0);
    }
  }, [featureList.length, activeFeatureIndex]);

  /* price, badges, etc. */
  const [qty, setQty] = useState(1);
  const priceBlock = useMemo(() => {
    const mrp = Number(p.mrp) || 0;
    const price = Number(p.price) || 0;
    const save = Math.max(0, mrp - price);
    const percent = mrp > 0 && save > 0 ? Math.round((save / mrp) * 100) : 0;
    const rawDiscount = typeof p.discountText === "string" ? p.discountText.trim() : "";
    const discountText =
      rawDiscount && rawDiscount !== "-"
        ? rawDiscount
        : percent > 0
          ? `${percent}% OFF`
          : save > 0
            ? `SAVE ${p.currency || "₹"}${save}`
            : "";
    return {
      save,
      percent,
      hasSave: save > 0,
      discountText,
    };
  }, [p.mrp, p.price, p.discountText, p.currency]);

  /* ingredients view toggle */
  const [showFullIngredients, setShowFullIngredients] = useState(false);
  useEffect(() => {
    setShowFullIngredients(false);
  }, [sourceProduct]);
  const primaryIngredient = useMemo(
    () => (Array.isArray(p.ingredients_highlight) ? p.ingredients_highlight[0] : null),
    [p.ingredients_highlight]
  );
  const otherIngredientNames = useMemo(
    () =>
      (Array.isArray(p.ingredients_highlight) ? p.ingredients_highlight.slice(1) : [])
        .map((it) => it?.name)
        .filter(Boolean),
    [p.ingredients_highlight]
  );
  const fullIngredientsText = useMemo(() => {
    if (Array.isArray(p.ingredients_supporting) && p.ingredients_supporting.length) return p.ingredients_supporting.join(", ");
    if (typeof p.ingredients_supporting === "string") return p.ingredients_supporting;
    if (Array.isArray(p.ingredients_highlight) && p.ingredients_highlight.length) {
      return p.ingredients_highlight
        .map((it) => [it.name, it.why].filter(Boolean).join(" â€“ "))
        .join("\n");
    }
    return "";
  }, [p.ingredients_highlight, p.ingredients_supporting]);

  /* shades map + choose */
  const [activeShade, setActiveShade] = useState(p.shades?.[0]?.key || "");
  const [showTooltip, setShowTooltip] = useState(true);

  // Auto-hide tooltip after 2 seconds
  useEffect(() => {
    setShowTooltip(true);
    const timer = setTimeout(() => setShowTooltip(false), 2000);
    return () => clearTimeout(timer);
  }, [activeShade]);
  const shadeMap = useMemo(() =>
    (p.shades || []).reduce((acc, s) => {
      acc[s.key] = { ...s, img: s.thumb ? resolveAsset(s.thumb) : null };
      return acc;
    }, {}), [p.shades]
  );
  const shadeKeys = useMemo(
    () => (p.shades || []).map((s) => String(s.key || s.id || "").toLowerCase()).filter(Boolean),
    [p.shades]
  );
  useEffect(() => {
    const shade = shadeMap[activeShade];
    if (shade?.img) {
      setShadeImageOverride(shade.img);
      if (gallery.length > 0) {
        const idx = gallery.findIndex((g) => g === shade.img);
        if (idx >= 0) setActiveImage(idx);
      }
    }
  }, [activeShade, gallery, shadeMap]);

  const shadeDetails = shadeMap[activeShade] || (Array.isArray(p.shades) && p.shades[0]) || null;
  const shadeQuantity = shadeDetails?.quantity !== undefined && shadeDetails?.quantity !== null ? Number(shadeDetails.quantity) : undefined;
  const isSelectedShadeOutOfStock = Boolean(
    shadeDetails?.isOutOfStock ||
    (shadeQuantity !== undefined && shadeQuantity <= 0)
  );
  const isSelectedShadeLowStock = Boolean(
    !isSelectedShadeOutOfStock &&
    shadeQuantity !== undefined &&
    shadeQuantity > 0 &&
    shadeQuantity <= 5
  );
  const maxAvailableQty = shadeQuantity !== undefined && shadeQuantity > 0 ? shadeQuantity : 99;

  useEffect(() => {
    if (shadeQuantity !== undefined && shadeQuantity > 0 && qty > shadeQuantity) {
      setQty(shadeQuantity);
    }
  }, [shadeQuantity, qty]);

  const activeShadeLabel = shadeDetails?.name || p.title || p.name || "Selected item";
  const shadeIdentifier =
    shadeDetails?.id ||
    shadeDetails?.sku ||
    shadeDetails?.key ||
    shadeDetails?.name ||
    activeShade ||
    "default";
  const itemKey = `${p.id || p.slug || "prod"}-${shadeIdentifier}`;
  const isActiveShadeInCart = useMemo(
    () => cartItems.some((item) => item.key === itemKey),
    [cartItems, itemKey],
  );
  const isActiveShadeWishlisted = useMemo(
    () => wishlist.some((item) => item.key === itemKey),
    [wishlist, itemKey],
  );

  const rawPrice = Number(p.price);
  const priceValue = Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : 899;
  const currencySymbol = p.currency === "INR" || !p.currency ? "₹" : p.currency;
  const shadeImg = shadeDetails?.img || gallery[0] || heroSrc;
  const mainProductImg =
    gallery[0] ||
    (Array.isArray(p.images) && p.images[0]?.url) ||
    (HERO.image ? resolveAsset(HERO.image) : "") ||
    p.heroImage ||
    p.imageUrl ||
    "/assets/images/shades/cevonne-ruby-red.jpg";
  const displayName = p.title || p.name || activeShadeLabel;
  const currentItem = useMemo(() => ({
    id: itemKey,
    key: itemKey,
    sku: shadeDetails?.sku || shadeDetails?.id || itemKey,
    shadeId: shadeDetails?.id,
    stock: shadeQuantity,
    maxQuantity: shadeQuantity,
    productId: p.id || p.slug || "product-default",
    productName: displayName,
    name: displayName,
    shade: shadeDetails?.name || activeShadeLabel,
    shadeName: shadeDetails?.name || activeShadeLabel,
    color: shadeDetails?.hex || shadeDetails?.hexColor || "#8b1e4b",
    productImage: mainProductImg,
    image: mainProductImg,
    thumb: mainProductImg,
    shadeImage: shadeImg,
    price: priceValue,
    currency: currencySymbol,
    quantity: Math.max(1, qty),
  }), [itemKey, p.id, p.slug, displayName, activeShadeLabel, shadeDetails, mainProductImg, shadeImg, priceValue, currencySymbol, qty, shadeQuantity]);

  const handleAddToCart = () => {
    if (!currentItem) return;
    if (isSelectedShadeOutOfStock) {
      toast.error(`${activeShadeLabel} is currently out of stock`);
      return;
    }
    const added = addToCart(currentItem);
    if (added) {
      toast.success(`${activeShadeLabel} added to cart`);
      openDrawer("cart");
    } else {
      toast(`${activeShadeLabel} is already in your cart`);
      openDrawer("cart");
    }
  };

  const handleBuyNow = () => {
    if (!currentItem) return;
    if (isSelectedShadeOutOfStock) {
      toast.error(`${activeShadeLabel} is currently out of stock`);
      return;
    }
    addToCart(currentItem);
    navigate("/checkout");
  };

  const handleToggleWishlist = () => {
    if (!currentItem) return;
    const status = toggleWishlist(currentItem);
    if (status === "added") {
      toast.success(`${activeShadeLabel} saved to wishlist`);
      openDrawer("wishlist");
    } else if (status === "removed") {
      toast(`${activeShadeLabel} removed from wishlist`);
    }
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const shareData = {
      title: p.title || p.name || "Cevonne",
      text: p.subtitle || p.longDescription || `Check out ${p.title || p.name} on Cevonne`,
      url,
    };

    if (typeof navigator !== "undefined" && navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard!");
        return;
      } catch {
        // ignore
      }
    }
    toast.success("Link copied to clipboard!");
  };

  /* reviews */
  const reviewsApiEnabled = Boolean(HAS_API_BASE && p.id);

  const fetchReviews = useCallback(async () => {
    if (!reviewsApiEnabled) return [];
    setReviewsLoading(true);
    setReviewsError("");
    try {
      const response = await authFetch(
        `${API_BASE}/reviews?productId=${encodeURIComponent(p.id)}&status=ALL`
      );
      if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new Error(text || "Failed to load reviews");
      }
      const payload = await response.json();
      const list = Array.isArray(payload?.items)
        ? payload.items
        : Array.isArray(payload)
          ? payload
          : [];
      setReviewsData(list);
      return list;
    } catch (err) {
      setReviewsError(err?.message || "Unable to load reviews");
      return [];
    } finally {
      setReviewsLoading(false);
    }
  }, [API_BASE, authFetch, p.id, reviewsApiEnabled]);

  useEffect(() => {
    if (!reviewsApiEnabled) return;
    fetchReviews();
  }, [fetchReviews, reviewsApiEnabled]);

  useEffect(() => {
    if (!reviewsApiEnabled || !isAuthenticated) {
      setHasPurchased(false);
      return;
    }
    let cancelled = false;
    const verify = async () => {
      setCheckingPurchase(true);
      try {
        const res = await authFetch(`${API_BASE}/orders/my`);
        if (!res.ok) {
          const txt = await res.text().catch(() => "");
          throw new Error(txt || "Unable to verify purchase");
        }
        const data = await res.json();
        const orders = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
        const pid = String(p.id || "").toLowerCase();
        const slug = String(p.slug || "").toLowerCase();
        const pname = String(p.name || p.title || "").toLowerCase();
        const purchased = orders.some((order) =>
          (order.items || []).some((item) => {
            const itemId = String(item.productId || item.id || "").toLowerCase();
            const sku = String(item.sku || item.key || "").toLowerCase();
            const itemName = String(item.name || "").toLowerCase();
            return (
              (pid && itemId === pid) ||
              (slug && sku === slug) ||
              (sku && shadeKeys.includes(sku)) ||
              (itemId && shadeKeys.includes(itemId)) ||
              (pname && itemName.includes(pname))
            );
          })
        );
        if (!cancelled) setHasPurchased(purchased);
      } catch {
        if (!cancelled) setHasPurchased(false);
      } finally {
        if (!cancelled) setCheckingPurchase(false);
      }
    };
    verify();
    return () => {
      cancelled = true;
    };
  }, [API_BASE, authFetch, isAuthenticated, p.id, p.slug, p.name, p.title, reviewsApiEnabled, shadeKeys]);

  const normalizedReviews = useMemo(() => {
    return (Array.isArray(reviewsData) ? reviewsData : []).map((r, idx) => {
      const dateVal = r.date || r.createdAt || r.updatedAt;
      const parsedDate = dateVal ? new Date(dateVal) : null;
      const safeDate =
        parsedDate && !Number.isNaN(parsedDate.valueOf())
          ? parsedDate.toISOString().split("T")[0]
          : "";
      return {
        id: r.id || r._id || `local-${idx}`,
        rating: Number(r.rating) || 0,
        title: r.title || r.heading || "",
        comment: r.comment || r.body || r.text || "",
        author: r.author || r.user?.name || r.user?.email || "Anonymous",
        date: safeDate,
        status: r.status || "PUBLISHED",
        userId: r.userId || r.user?.id,
        verified: Boolean(r.verified || r.isVerified || r.verifiedBuyer),
        helpfulCount: Number(r.helpfulCount ?? r.helpful ?? 0) || 0,
      };
    });
  }, [reviewsData]);

  const visibleReviews = useMemo(
    () =>
      normalizedReviews.filter(
        (r) => !r.status || r.status === "PUBLISHED" || (user?.id && r.userId === user.id)
      ),
    [normalizedReviews, user?.id]
  );

  const myReview = useMemo(
    () => normalizedReviews.find((r) => user?.id && r.userId === user.id),
    [normalizedReviews, user?.id]
  );

  useEffect(() => {
    if (myReview && !editingReviewId) {
      setReviewForm({
        rating: myReview.rating || 5,
        title: myReview.title || "",
        comment: myReview.comment || "",
      });
    }
  }, [myReview, editingReviewId]);

  const [sortOrder, setSortOrder] = useState("newest");
  const [filterRating, setFilterRating] = useState(0);

  const filteredAndSortedReviews = useMemo(() => {
    let reviews = [...visibleReviews];
    if (filterRating > 0) reviews = reviews.filter((r) => Math.round(r.rating) === filterRating);
    switch (sortOrder) {
      case "newest":
        reviews.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
        break;
      case "oldest":
        reviews.sort((a, b) => new Date(a.date || 0).getTime() - new Date(b.date || 0).getTime());
        break;
      case "highest":
        reviews.sort((a, b) => b.rating - a.rating);
        break;
      case "lowest":
        reviews.sort((a, b) => a.rating - b.rating);
        break;
      default:
        break;
    }
    return reviews;
  }, [visibleReviews, sortOrder, filterRating]);

  const ratingDistribution = useMemo(() => {
    const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    const reviewList = visibleReviews.filter((r) => r.status === "PUBLISHED" || !r.status);
    const total = reviewList.length;
    if (!total) {
      return Object.keys(dist)
        .sort((a, b) => Number(b) - Number(a))
        .map((stars) => ({
          stars,
          count: 0,
          percent: 0,
        }));
    }
    reviewList.forEach((r) => {
      const floored = Math.max(1, Math.min(5, Math.floor(r.rating)));
      if (dist[floored] !== undefined) dist[floored]++;
    });
    return Object.entries(dist)
      .sort(([a], [b]) => Number(b) - Number(a))
      .map(([stars, count]) => ({
        stars,
        count,
        percent: total ? Math.round((count / total) * 100) : 0,
      }));
  }, [visibleReviews]);

  const averageRating = useMemo(() => {
    const list = visibleReviews.filter((r) => r.status === "PUBLISHED" || !r.status);
    if (!list.length) return Number(p.rating || 0);
    const avg = list.reduce((acc, item) => acc + (Number(item.rating) || 0), 0) / list.length;
    return Number(avg.toFixed(1));
  }, [visibleReviews, p.rating]);

  const reviewCount = useMemo(
    () => (visibleReviews ? visibleReviews.length : 0) || p.reviews || 0,
    [visibleReviews, p.reviews]
  );

  const handleStartEdit = (review) => {
    if (!review) return;
    setEditingReviewId(review.id);
    setReviewForm({
      rating: review.rating || 5,
      title: review.title || "",
      comment: review.comment || "",
    });
  };

  const resetReviewForm = () => {
    setEditingReviewId(null);
    setReviewForm({ rating: 5, title: "", comment: "" });
  };

  const handleSubmitReview = async (event) => {
    event?.preventDefault?.();
    if (!reviewsApiEnabled) {
      toast.error("Live reviews are not available for this product.");
      return;
    }
    if (!isAuthenticated) {
      toast.error("Please log in to write a review.");
      return;
    }
    if (!hasPurchased) {
      toast.error("You can review only after purchasing this product.");
      return;
    }
    const payload = {
      rating: Number(reviewForm.rating) || 0,
      title: reviewForm.title.trim() || null,
      comment: reviewForm.comment.trim() || null,
      productId: p.id,
      userId: user?.id,
    };
    const endpoint = editingReviewId
      ? `${API_BASE}/reviews/${editingReviewId}`
      : `${API_BASE}/reviews`;
    const method = editingReviewId ? "PUT" : "POST";
    setSubmittingReview(true);
    try {
      const res = await authFetch(endpoint, {
        method,
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || "Unable to save review");
      }
      await fetchReviews();
      toast.success(editingReviewId ? "Review updated" : "Review submitted");
      resetReviewForm();
    } catch (err) {
      toast.error(err?.message || "Unable to save review");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!reviewsApiEnabled || !reviewId) return;
    if (!isAuthenticated) {
      toast.error("Please log in to manage your review.");
      return;
    }
    const confirmed = typeof window !== "undefined" ? window.confirm("Delete your review?") : true;
    if (!confirmed) return;
    try {
      const res = await authFetch(`${API_BASE}/reviews/${reviewId}`, { method: "DELETE" });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || "Unable to delete review");
      }
      await fetchReviews();
      resetReviewForm();
      toast.success("Review removed");
    } catch (err) {
      toast.error(err?.message || "Could not delete review");
    }
  };

  /* Explore Shades scroll-scrub */
  const [sectionImgIdx, setSectionImgIdx] = useState(0);
  const shadeRefs = useRef<Array<React.RefObject<HTMLDivElement>>>([]);
  shadeRefs.current = (p.shades || []).map((_, i) => shadeRefs.current[i] || React.createRef<HTMLDivElement>());

  useEffect(() => {
    const els = shadeRefs.current
      .map((r) => r.current)
      .filter((el): el is HTMLDivElement => Boolean(el));
    if (els.length === 0) return;

    let raf = 0, last = -1;
    const tick = () => {
      const center = window.innerHeight / 2;
      let best = 0, bestDist = Infinity;
      for (let i = 0; i < els.length; i++) {
        const r = els[i].getBoundingClientRect();
        const c = r.top + r.height / 2;
        const d = Math.abs(c - center);
        if (d < bestDist) { bestDist = d; best = i; }
      }
      if (best !== last) {
        last = best;
        setSectionImgIdx(best);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [p.shades]);

  useEffect(() => {
    if (!p.shades?.length) return;
    let id;
    let userTouched = false;
    const stop = () => { userTouched = true; clearInterval(id); };
    window.addEventListener("scroll", stop, { passive: true, once: true });
    window.addEventListener("pointerdown", stop, { once: true });
    id = setInterval(() => {
      if (userTouched) return;
      setSectionImgIdx((i) => (i + 1) % p.shades.length);
    }, 3000);
    return () => {
      clearInterval(id);
      window.removeEventListener("scroll", stop);
      window.removeEventListener("pointerdown", stop);
    };
  }, [p.shades?.length]);

  const getShadeImageByIndex = (i) => {
    const s = p.shades?.[i];
    const fromThumb = s?.thumb ? resolveAsset(s.thumb) : "";
    const fromGallery = Array.isArray(gallery) && gallery[i] ? gallery[i] : "";
    const fromHero = heroSrc || resolveAsset(p.hero?.image);
    return fromThumb || fromGallery || fromHero || DEFAULT_PRODUCT_IMAGE;
  };

  const videoSrc = useMemo(
    () => (p.videoUrl ? resolveMedia(p.videoUrl) : useFallbackContent ? STATIC_ASSETS.introVideo1 : ""),
    [p.videoUrl, useFallbackContent]
  );

  const relatedProducts = useMemo(() => {
    const catalogPool = Array.isArray(catalogProducts) && catalogProducts.length
      ? catalogProducts
      : useFallbackContent && Array.isArray(cevonneProducts)
        ? cevonneProducts
        : [];
    const pool = catalogPool.filter((item) => {
      const sameId = p.id && item.id === p.id;
      const sameSlug = p.slug && item.slug === p.slug;
      return !sameId && !sameSlug;
    });
    if (!pool.length) return [];
    return pool.slice(0, 4);
  }, [catalogProducts, p.id, p.slug, useFallbackContent]);

  const pickProductImage = (item) => {
    const candidates = [
      item?.media?.heroImage,
      item?.hero?.image,
      Array.isArray(item?.gallery) ? item.gallery[0]?.url || item.gallery[0] : null,
      Array.isArray(item?.images) ? item.images[0]?.url || item.images[0]?.src : null,
      item?.media?.gallery?.[0]?.url,
    ].filter(Boolean);
    return resolveAsset(candidates[0] || p.hero?.image || gallery[0]);
  };

  const productSpecs = useMemo(
    () =>
      [
        p.finish ? `Finish: ${p.finish}` : null,
        p.coverage ? `Coverage: ${p.coverage}` : null,
        p.fragrance ? `Fragrance: ${p.fragrance}` : null,
      ].filter(Boolean),
    [p.coverage, p.finish, p.fragrance]
  );

  const [showAllReviews, setShowAllReviews] = useState(false);
  const [activeLayerStep, setActiveLayerStep] = useState(0);
  const [selectedRoutineKeys, setSelectedRoutineKeys] = useState<string[]>([]);
  const editorialCarouselRef = useRef<HTMLDivElement | null>(null);
  const [swipeCursor, setSwipeCursor] = useState({ visible: false, x: 0, y: 0, dragging: false });
  const swipeDragRef = useRef({ active: false, startX: 0, scrollLeft: 0 });
  const heroGridRef = useRef<HTMLElement | null>(null);
  const buyBoxRef = useRef<HTMLDivElement | null>(null);

  // Smoothly scroll right-hand Buy Box first (down -> then page down; up -> page up to hero -> then Buy Box up)
  useEffect(() => {
    const gridEl = heroGridRef.current;
    if (!gridEl) return;

    const onWheel = (e: WheelEvent) => {
      if (typeof window === "undefined" || window.innerWidth < 1024) return;
      const buyBox = buyBoxRef.current;
      if (!buyBox) return;
      const maxScroll = buyBox.scrollHeight - buyBox.clientHeight;
      if (maxScroll <= 2) return;

      const rect = gridEl.getBoundingClientRect();
      if (rect.top < -20 || rect.top > 180) return;

      const dy = e.deltaY;
      if (dy > 0 && buyBox.scrollTop < maxScroll - 2) {
        e.preventDefault();
        buyBox.scrollTop = Math.min(maxScroll, buyBox.scrollTop + dy);
      } else if (dy < 0 && buyBox.scrollTop > 2 && window.scrollY <= 140) {
        e.preventDefault();
        buyBox.scrollTop = Math.max(0, buyBox.scrollTop + dy);
      }
    };

    gridEl.addEventListener("wheel", onWheel, { passive: false });
    return () => gridEl.removeEventListener("wheel", onWheel);
  }, []);

  const editorialGallery = useMemo(() => {
    const base = [
      ...gallery,
      ...(p.shades || []).map((s) => (s.thumb ? resolveAsset(s.thumb) : "")).filter(Boolean),
      "/assets/images/editorial/lip-layer-model.jpg",
      "/assets/images/editorial/lip-texture-swirl.jpg",
      "/assets/banners/lip_care.jpg",
      "/assets/banners/lip_color.jpg",
    ].filter(Boolean);
    return Array.from(new Set(base)).slice(0, 6);
  }, [gallery, p.shades]);

  const layerSteps = useMemo(() => {
    const defaultDescriptions = [
      "Prep & prime bare lips cleanly so pigment grips evenly without settling into lines.",
      "Glide smoothly from the center of the lips outward for one-swipe couture payoff.",
      "Layer a second coat or tap softly at the edges for rich, weightless dimension.",
    ];
    const customSteps = Array.isArray(p.how_to_use) ? p.how_to_use.filter(Boolean) : [];
    const stepLabels = ["prep", "glide", "layer"];
    const stepImages = [
      "/assets/images/editorial/lip-layer-model.jpg",
      gallery[1] || "/assets/banners/lip_color.jpg",
      "/assets/images/editorial/lip-texture-swirl.jpg",
    ];
    return stepLabels.map((label, idx) => ({
      label,
      desc: customSteps[idx] || defaultDescriptions[idx],
      img: stepImages[idx],
    }));
  }, [gallery, p.how_to_use]);

  if (loadingProduct && !sourceProduct) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-neutral-500">
        Loading product...
      </div>
    );
  }

  if (!sourceProduct) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-2 text-center text-neutral-600 px-4">
        <p className="text-lg font-semibold text-neutral-800">Product not found</p>
        <p className="text-sm text-neutral-500">{productError || "Try reloading or go back to browse other products."}</p>
        <Link to="/" className="text-primary underline">Back to home</Link>
      </div>
    );
  }

  return (
    <div ref={pageRef} className="pdp-rhode relative bg-white text-neutral-900" style={toneVars}>
      <style>{`.no-scrollbar::-webkit-scrollbar{display:none}.no-scrollbar{-ms-overflow-style:none;scrollbar-width:none}`}</style>
      <BackgroundFader background="#ffffff" />

      {/* ===== RHODE-STYLE 50/50 HERO SECTION ===== */}
      <div className="w-full pt-20 sm:pt-24 pb-3 md:pb-4" data-bg-key="hero">
        <div className="w-full px-2 sm:px-3">
          {/* 50/50 Split Hero Grid */}
          <section ref={heroGridRef} className="grid grid-cols-1 gap-2 sm:gap-3 lg:grid-cols-2 items-stretch">
            {/* LEFT COLUMN: Rounded Hero Image + Floating Bottom-Left Vertical Thumbnails */}
            <div className="lg:h-[calc(100vh-110px)] lg:min-h-[580px] lg:max-h-[820px]">
              <div
                ref={heroRef}
                onMouseEnter={() => {
                  if (gallery.length > 1 && activeImage === 0) {
                    setActiveImage(1);
                  }
                }}
                onMouseLeave={() => {
                  if (gallery.length > 1 && activeImage === 1) {
                    setActiveImage(0);
                  }
                }}
                className="relative w-full aspect-[4/5] lg:aspect-auto lg:h-full overflow-hidden rounded-[6px] bg-[#f3f2ef] select-none touch-pan-y group"
                style={{ WebkitUserSelect: "none", userSelect: "none" }}
              >
                {heroSrc && (
                  <SmoothImage
                    src={heroSrc}
                    alt={`${p.title} image`}
                    className="absolute inset-0 h-full w-full"
                    variant="slideLeft"
                    durationMs={850}
                  />
                )}
                {heroOverlay && (
                  <div className="absolute inset-0 pointer-events-none" style={{ background: heroOverlay }} />
                )}

                {/* Vertical Floating Thumbnails (Desktop bottom-left, Rhode style) */}
                {gallery.length > 1 && (
                  <div className="hidden lg:flex flex-col gap-2.5 absolute left-4 bottom-4 z-20 max-h-[70%] overflow-y-auto no-scrollbar">
                    {gallery.slice(0, 6).map((g, i) => {
                      const isActive = i === activeImage && !shadeImageOverride;
                      return (
                        <button
                          key={g + i}
                          type="button"
                          onClick={() => setActiveImage(i)}
                          onMouseEnter={() => setActiveImage(i)}
                          aria-label={`Thumbnail ${i + 1}`}
                          className={`relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-[6px] bg-white/90 transition-all duration-200 outline-none cursor-pointer ${isActive
                            ? "ring-2 ring-neutral-900 ring-offset-1 shadow-md scale-105"
                            : "opacity-80 hover:opacity-100 ring-1 ring-black/10"
                            }`}
                        >
                          <img
                            src={g}
                            alt={`thumb ${i + 1}`}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Bottom-right Virtual Try On Pill */}
                <Link
                  to="/ar/lipstick"
                  onClickCapture={(e) => e.stopPropagation()}
                  className="absolute z-30 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-2 text-xs font-medium text-neutral-900 shadow-sm backdrop-blur-md border border-black/10 hover:bg-white transition-all duration-200 top-3.5 right-3.5 lg:top-auto lg:bottom-4 lg:right-4"
                  aria-label="Virtual Try On"
                >
                  <Video className="h-3.5 w-3.5 text-neutral-800" />
                  <span>Virtual Try On</span>
                </Link>

                {/* Mobile Dots */}
                {gallery.length > 1 && (
                  <div className="lg:hidden absolute left-1/2 -translate-x-1/2 bottom-3.5 flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1.5 backdrop-blur-md shadow-xs z-20">
                    {gallery.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setActiveImage(i)}
                        className={`h-1.5 rounded-full transition-all duration-300 ${i === activeImage ? "bg-neutral-900 w-5" : "bg-neutral-400 w-2.5"
                          }`}
                        aria-label={`Go to image ${i + 1}`}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Mobile Horizontal Thumbnails */}
              {gallery.length > 1 && (
                <div className="mt-2.5 overflow-x-auto no-scrollbar lg:hidden">
                  <div className="flex gap-2 pb-1">
                    {gallery.slice(0, 10).map((g, i) => (
                      <button
                        key={g + i}
                        type="button"
                        onClick={() => setActiveImage(i)}
                        className={`flex-shrink-0 w-16 h-16 rounded-[6px] overflow-hidden transition-all duration-200 ${i === activeImage ? "ring-2 ring-neutral-900" : "ring-1 ring-black/10 opacity-80"
                          }`}
                        aria-label={`Image ${i + 1}`}
                      >
                        <img src={g} alt={`thumb ${i + 1}`} className="h-full w-full object-cover" loading="lazy" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Warm Off-White Buy Box (#f3f2ef) with internal scroll matching Rhode */}
            <div
              ref={buyBoxRef}
              className="flex flex-col justify-start rounded-[6px] bg-[#f3f2ef] p-6 sm:p-8 lg:p-10 lg:h-[calc(100vh-110px)] lg:min-h-[580px] lg:max-h-[820px] lg:overflow-y-auto scrollbar-visible"
            >
              <div className="space-y-5">
                {/* Title + Subtitle + Rating */}
                <header className="space-y-2.5">
                  <h1
                    className="font-serif text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-tight leading-[1.05] text-[#635e58] lowercase"
                  >
                    {p.title}
                  </h1>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-sans text-xs sm:text-sm font-bold uppercase tracking-[0.06em] text-[#5e5953]">
                        {p.subtitle || p.finish || "THE SIGNATURE LIP LAYER"}
                      </span>
                      {Array.isArray(p.badges) && p.badges.length > 0 && (() => {
                        const firstBadge = p.badges[0];
                        const label = typeof firstBadge === "object" && firstBadge !== null
                          ? firstBadge.label ?? firstBadge.name ?? firstBadge.title
                          : firstBadge;
                        return typeof label === "string" && label.trim() ? (
                          <span className="inline-flex items-center rounded-full bg-[#635e58] px-3 py-0.5 text-[11px] font-semibold lowercase tracking-wide text-white">
                            {label}
                          </span>
                        ) : null;
                      })()}
                    </div>

                    <button
                      type="button"
                      onClick={() => reviewsRef.current?.scrollIntoView({ behavior: "smooth" })}
                      className="inline-flex items-center gap-2 text-sm text-[#5e5953] hover:text-neutral-950 transition-colors cursor-pointer"
                    >
                      <RatingStars value={p.rating} />
                      <span className="font-medium">({reviewCount})</span>
                    </button>
                  </div>
                </header>

                {/* Concise Description + Size */}
                <div className="space-y-2 text-sm leading-relaxed text-neutral-700">
                  {p.longDescription && (
                    <p className="whitespace-pre-line">{p.longDescription}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-600 pt-1">
                    {(p.size?.unitCount || p.size?.sizePerUnit) && (
                      <span>
                        <strong className="font-semibold text-neutral-800">Size:</strong>{" "}
                        {p.size?.sizePerUnit?.ml
                          ? `${p.size.sizePerUnit.ml} ml / ${p.size.sizePerUnit.flOz ?? 0} fl oz.`
                          : `${p.size?.unitCount || 1} unit`}
                      </span>
                    )}
                    <span>Inclusive of all taxes</span>
                    {p.mrp && Number(p.mrp) > Number(p.price) && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="line-through text-neutral-400">{p.currency}{p.mrp}</span>
                        {priceBlock.hasSave && priceBlock.discountText && (
                          <span className="rounded-full bg-emerald-700/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                            {priceBlock.discountText}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                <hr className="border-neutral-300/80" />

                {/* Shade Selector */}
                {!!p.shades?.length && (
                  <section className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-sans text-sm sm:text-base font-medium text-[#5e5953]">
                        <span>Shade: </span>
                        <span className="font-bold text-[#4a4540] border-b border-neutral-500 pb-0.5">
                          {activeShadeLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {isSelectedShadeOutOfStock && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-100 text-rose-700">
                            Out of Stock
                          </span>
                        )}
                        {isSelectedShadeLowStock && shadeQuantity !== undefined && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-neutral-900 text-white">
                            Only {shadeQuantity} left
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {p.shades.map((s) => {
                        const isActive = activeShade === s.key;
                        const sQty = s.quantity !== undefined && s.quantity !== null ? Number(s.quantity) : undefined;
                        const isSLowStock = !s.isOutOfStock && sQty !== undefined && sQty > 0 && sQty <= 5;
                        return (
                          <div key={s.key} className="group relative">
                            <button
                              type="button"
                              onClick={() => setActiveShade(s.key)}
                              className={`relative h-8 w-8 rounded-full transition-all duration-200 cursor-pointer ${isActive
                                ? "ring-2 ring-offset-2 ring-offset-[#f3f2ef] ring-neutral-900 scale-105"
                                : "hover:scale-105 ring-1 ring-black/10"
                                } ${s.isOutOfStock ? "opacity-70" : ""}`}
                              style={{ backgroundColor: s.hex }}
                              aria-label={`Select shade ${s.name}${s.isOutOfStock ? " (Out of Stock)" : isSLowStock ? ` (Only ${sQty} left)` : ""}`}
                            >
                              {s.isOutOfStock && (
                                <span className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden rounded-full">
                                  <span className="w-full h-[1.5px] bg-white/95 shadow-xs rotate-45 transform" />
                                </span>
                              )}
                            </button>

                            <span
                              className={`absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-md bg-neutral-900 text-white text-[11px] font-medium shadow-lg transition-all duration-200 pointer-events-none whitespace-nowrap z-20 ${isActive && showTooltip
                                ? "opacity-100 translate-y-0"
                                : "opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0"
                                }`}
                            >
                              {s.name}
                              {s.isOutOfStock ? " (Out of stock)" : isSLowStock ? ` (${sQty} left)` : ""}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Primary Purchase CTA Block */}
                <section ref={ctaRef} className="space-y-3 pt-1">
                  {isSelectedShadeLowStock && shadeQuantity !== undefined && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-[6px] bg-white/80 border border-neutral-300 text-neutral-800 text-xs font-medium">
                      <span>
                        Hurry, only <strong>{shadeQuantity} {shadeQuantity === 1 ? "piece" : "pieces"}</strong> remaining for this shade.
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-2.5">
                    {/* Compact Qty Picker */}
                    <div
                      className={`inline-flex items-center rounded-full border border-neutral-300 bg-white px-2 h-12 ${isSelectedShadeOutOfStock ? "opacity-40 pointer-events-none" : ""
                        }`}
                    >
                      <button
                        type="button"
                        className="px-2.5 py-1 text-base text-neutral-700 hover:text-black cursor-pointer"
                        disabled={isSelectedShadeOutOfStock}
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                      >
                        -
                      </button>
                      <input
                        value={qty}
                        disabled={isSelectedShadeOutOfStock}
                        onChange={(e) => setQty(Math.max(1, Math.min(maxAvailableQty, Number(e.target.value) || 1)))}
                        className="w-8 text-center text-sm font-medium outline-none bg-transparent text-neutral-900"
                        inputMode="numeric"
                        aria-label="Quantity"
                      />
                      <button
                        type="button"
                        className="px-2.5 py-1 text-base text-neutral-700 hover:text-black cursor-pointer"
                        disabled={isSelectedShadeOutOfStock || qty >= maxAvailableQty}
                        onClick={() => setQty((q) => Math.min(maxAvailableQty, q + 1))}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    {/* Full-Width Rhode-style Pill CTA */}
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      disabled={isSelectedShadeOutOfStock}
                      className={`flex-1 h-12 rounded-full px-6 text-xs font-semibold uppercase tracking-[0.14em] transition-all flex items-center justify-center gap-2 ${isSelectedShadeOutOfStock
                        ? "bg-neutral-300 text-neutral-600 cursor-not-allowed"
                        : "bg-neutral-900 text-white hover:bg-neutral-800 active:scale-[0.99] cursor-pointer"
                        }`}
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      <span>
                        {isSelectedShadeOutOfStock
                          ? "OUT OF STOCK"
                          : isActiveShadeInCart
                            ? `IN BAG — ${p.currency}${p.price}`
                            : `ADD TO BAG — ${p.currency}${p.price}`}
                      </span>
                    </button>
                  </div>

                  {/* Secondary Actions Row: Buy Now + Wishlist + Share */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleBuyNow}
                      disabled={isSelectedShadeOutOfStock}
                      className={`flex-1 h-10 rounded-full border border-neutral-300 bg-white/70 px-5 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-900 transition-colors ${isSelectedShadeOutOfStock
                        ? "opacity-40 cursor-not-allowed pointer-events-none"
                        : "hover:bg-white hover:border-neutral-900 cursor-pointer"
                        }`}
                    >
                      Buy Now
                    </button>
                    <button
                      type="button"
                      aria-pressed={isActiveShadeWishlisted}
                      onClick={handleToggleWishlist}
                      title={isActiveShadeWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                      aria-label={isActiveShadeWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                      className={`h-10 w-10 rounded-full border flex items-center justify-center transition-all cursor-pointer ${isActiveShadeWishlisted
                        ? "border-rose-400 text-rose-500 bg-rose-50"
                        : "border-neutral-300 bg-white/70 text-neutral-700 hover:border-neutral-900 hover:text-neutral-900"
                        }`}
                    >
                      <Heart className={`h-4 w-4 ${isActiveShadeWishlisted ? "fill-rose-500 text-rose-500" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={handleShare}
                      title="Share this product"
                      aria-label="Share this product"
                      className="h-10 w-10 rounded-full border border-neutral-300 bg-white/70 text-neutral-700 hover:border-neutral-900 hover:text-neutral-900 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>
                  </div>
                  {/* Payment & Delivery Subtext */}
                  <p className="text-[11px] text-neutral-600 text-center sm:text-left">
                    Complimentary shipping on orders above ₹999 · UPI, Cards &amp; Cash on Delivery available.
                  </p>
                </section>

                {/* COMPLETE YOUR ROUTINE (Rhode-style multi-select cards + bottom-right CTA) */}
                {!!relatedProducts.length && (() => {
                  const routineItems = relatedProducts.slice(0, 3).map((rp, idx) => {
                    const rpHero = pickProductImage(rp);
                    const rpCurrency = rp.pricing?.currency === "INR" || !rp.pricing?.currency ? "₹" : (rp.currency || p.currency || "₹");
                    const rawRpPrice = Number(rp.pricing?.price ?? rp.price ?? rp.basePrice);
                    const rpPrice = Number.isFinite(rawRpPrice) && rawRpPrice > 0 ? rawRpPrice : 899;
                    const rpKey = rp.slug || rp.id || `routine-${idx}`;
                    return { rp, rpHero, rpCurrency, rpPrice, rpKey };
                  });

                  const selectedItems = routineItems.filter((item) => selectedRoutineKeys.includes(item.rpKey));
                  const selectedTotal = selectedItems.reduce((sum, item) => sum + item.rpPrice, 0);

                  const toggleRoutineKey = (key: string) => {
                    setSelectedRoutineKeys((prev) =>
                      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
                    );
                  };

                  const handleAddSelectedRoutine = () => {
                    if (!selectedItems.length) return;
                    selectedItems.forEach(({ rp, rpHero, rpCurrency, rpPrice, rpKey }) => {
                      addToCart({
                        key: rpKey,
                        id: rp.id || rpKey,
                        slug: rp.slug || rp.id,
                        name: rp.name || rp.title || "Product",
                        productName: rp.name || rp.title || "Product",
                        price: rpPrice,
                        currency: rpCurrency,
                        image: rpHero,
                        thumb: rpHero,
                        quantity: 1,
                      });
                    });
                    toast.success(`${selectedItems.length} routine item${selectedItems.length > 1 ? "s" : ""} added to bag`);
                    setSelectedRoutineKeys([]);
                    openDrawer("cart");
                  };

                  return (
                    <section className="pt-4 border-t border-neutral-300/80 space-y-3">
                      <h3 className="font-sans text-sm sm:text-base font-bold uppercase tracking-[0.06em] text-[#5e5953]">
                        COMPLETE YOUR ROUTINE
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {routineItems.map(({ rp, rpHero, rpCurrency, rpPrice, rpKey }) => {
                          const isChecked = selectedRoutineKeys.includes(rpKey);
                          return (
                            <div
                              key={rpKey}
                              onClick={() => toggleRoutineKey(rpKey)}
                              className={`flex items-stretch gap-3 rounded-[10px] bg-white p-3 border transition-all cursor-pointer ${
                                isChecked ? "border-neutral-900 ring-1 ring-neutral-900" : "border-black/5 hover:border-neutral-300"
                              }`}
                            >
                              <div className="h-16 w-12 flex-shrink-0 overflow-hidden rounded-[6px] bg-[#f7f6f3] flex items-center justify-center">
                                <img
                                  src={rpHero}
                                  alt={rp.name || "Routine item"}
                                  className="h-full w-full object-cover"
                                  loading="lazy"
                                />
                              </div>

                              <div className="flex flex-1 flex-col justify-between min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <Link
                                      to={`/product/${rp.slug || rp.id || ""}`}
                                      onClick={(e) => e.stopPropagation()}
                                      className="font-sans text-[11px] font-bold uppercase tracking-wide text-[#4a4540] line-clamp-1 hover:underline"
                                    >
                                      {rp.name}
                                    </Link>
                                    <p className="font-sans text-[11px] text-[#6e6962] line-clamp-1 mt-0.5">
                                      {rp.finish || "Couture lip essential"}
                                    </p>
                                  </div>
                                  <span
                                    aria-hidden="true"
                                    className={`h-5 w-5 flex-shrink-0 rounded-[4px] border flex items-center justify-center text-[11px] font-bold transition-colors ${
                                      isChecked
                                        ? "bg-neutral-900 border-neutral-900 text-white"
                                        : "border-neutral-400 bg-white text-transparent"
                                    }`}
                                  >
                                    ✓
                                  </span>
                                </div>

                                <div className="flex items-center justify-between gap-2 mt-2">
                                  <span className="font-sans text-xs font-bold text-[#4a4540]">
                                    {rpCurrency}{rpPrice.toLocaleString("en-IN")}
                                  </span>
                                  <span className="font-sans text-[11px] text-[#5e5953] border-b border-neutral-400/70 leading-tight truncate max-w-[90px]">
                                    {rp.shades?.[0]?.name || "signature"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={handleAddSelectedRoutine}
                          disabled={!selectedItems.length}
                          className={`rounded-full px-6 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-all ${
                            selectedItems.length
                              ? "bg-neutral-900 text-white hover:bg-neutral-800 cursor-pointer"
                              : "border border-neutral-400/70 text-neutral-400 bg-transparent cursor-not-allowed"
                          }`}
                        >
                          {selectedItems.length
                            ? `ADD ${selectedItems.length} ITEM${selectedItems.length > 1 ? "S" : ""} — ${p.currency}${selectedTotal.toLocaleString("en-IN")}`
                            : "SELECT ITEMS"}
                        </button>
                      </div>
                    </section>
                  );
                })()}

                {/* Rhode-style Collapsible Accordions with circular + / - icons */}
                <section className="pt-2">
                  <Accordion type="single" collapsible defaultValue="benefits" className="w-full border-t border-neutral-300/80">
                    <AccordionItem value="benefits" className="border-b border-neutral-300/80">
                      <AccordionTrigger className="group font-sans text-sm sm:text-[15px] font-bold uppercase tracking-[0.04em] text-[#5e5953] hover:no-underline py-4 [&>svg]:hidden">
                        <span>BENEFITS</span>
                        <span className="h-5 w-5 rounded-full bg-[#7a756f] text-white text-sm font-bold leading-none flex items-center justify-center flex-shrink-0">
                          <span className="group-data-[state=open]:hidden">+</span>
                          <span className="hidden group-data-[state=open]:inline">−</span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-neutral-600 pb-4">
                        <ul className="list-disc pl-4 space-y-1.5">
                          {(p.benefits?.length && p.benefits.length >= 2
                            ? p.benefits
                            : [
                                ...(p.benefits || []),
                                "Rich, buildable pigment calibrated specifically for Indian skin undertones.",
                                "Weightless, cushiony comfort that lasts up to 12 hours without feathering or dryness.",
                                "100% Vegan, Cruelty-Free, Paraben-Free, and Dermatologically Tested.",
                              ]
                          ).map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="application" className="border-b border-neutral-300/80">
                      <AccordionTrigger className="group font-sans text-sm sm:text-[15px] font-bold uppercase tracking-[0.04em] text-[#5e5953] hover:no-underline py-4 [&>svg]:hidden">
                        <span>APPLICATION</span>
                        <span className="h-5 w-5 rounded-full bg-[#7a756f] text-white text-sm font-bold leading-none flex items-center justify-center flex-shrink-0">
                          <span className="group-data-[state=open]:hidden">+</span>
                          <span className="hidden group-data-[state=open]:inline">−</span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-neutral-600 pb-4">
                        <ol className="list-decimal pl-4 space-y-1.5">
                          {(p.how_to_use?.length && p.how_to_use.length >= 2
                            ? p.how_to_use
                            : [
                                ...(p.how_to_use || []),
                                "Start with clean, dry lips for maximum pigment grip.",
                                "Glide smoothly from the center of the lips outward in one effortless swipe.",
                                "Layer a second coat for deeper editorial intensity or blot softly for a diffused stain.",
                              ]
                          ).map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="ingredients" className="border-b border-neutral-300/80">
                      <AccordionTrigger className="group font-sans text-sm sm:text-[15px] font-bold uppercase tracking-[0.04em] text-[#5e5953] hover:no-underline py-4 [&>svg]:hidden">
                        <span>KEY INGREDIENTS</span>
                        <span className="h-5 w-5 rounded-full bg-[#7a756f] text-white text-sm font-bold leading-none flex items-center justify-center flex-shrink-0">
                          <span className="group-data-[state=open]:hidden">+</span>
                          <span className="hidden group-data-[state=open]:inline">−</span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-neutral-600 pb-4">
                        <ul className="space-y-2">
                          {(p.ingredients_highlight?.length && p.ingredients_highlight.length >= 2
                            ? p.ingredients_highlight
                            : [
                                ...(p.ingredients_highlight || []),
                                { name: "Hyaluronic Acid", why: "Draws in and locks moisture to keep lips plump and smooth." },
                                { name: "Plant Squalane", why: "Delivers weightless silk-like slip with zero stickiness." },
                                { name: "Shea Butter & Vitamin E", why: "Nourishes, conditions, and protects the lip barrier all day." },
                              ]
                          ).map((it, i) => (
                            <li key={i}>
                              <strong className="font-semibold text-neutral-800">{it.name}:</strong> {it.why}
                            </li>
                          ))}
                        </ul>
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="faqs" className="border-b border-neutral-300/80">
                      <AccordionTrigger className="group font-sans text-sm sm:text-[15px] font-bold uppercase tracking-[0.04em] text-[#5e5953] hover:no-underline py-4 [&>svg]:hidden">
                        <span>FAQS</span>
                        <span className="h-5 w-5 rounded-full bg-[#7a756f] text-white text-sm font-bold leading-none flex items-center justify-center flex-shrink-0">
                          <span className="group-data-[state=open]:hidden">+</span>
                          <span className="hidden group-data-[state=open]:inline">−</span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-neutral-600 pb-4 space-y-3">
                        {(p.faqs?.length
                          ? p.faqs
                          : [
                              {
                                q: "Is this shade suitable for Indian skin tones?",
                                a: "Yes — every Cevonne shade is formulated with warm, neutral, and golden Indian undertones in mind so it never turns ashy or grey.",
                              },
                              {
                                q: "Is it vegan and cruelty-free?",
                                a: "100% yes. All Cevonne formulas are vegan, cruelty-free, paraben-free, and talc-free.",
                              },
                              {
                                q: "Can I try the shade before buying?",
                                a: "Yes! Tap 'Virtual Try On' on the product photo to preview the shade live on your lips.",
                              },
                            ]
                        ).map((f, i) => (
                          <div key={i}>
                            <p className="font-semibold text-neutral-800">{f.q}</p>
                            <p className="mt-0.5">{f.a}</p>
                          </div>
                        ))}
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </section>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* ===== 1. MEET <SHADE> MEDIA CAROUSEL ===== */}
      {!!editorialGallery.length && (
        <section className="w-full px-2 sm:px-3 py-4" data-bg-key="gallery">
          <div className="rounded-[6px] bg-[#f3f2ef] p-5 sm:p-8 lg:p-10">
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2 className="font-serif text-xl sm:text-2xl lg:text-[28px] font-bold tracking-tight text-neutral-900 lowercase">
                meet {activeShadeLabel} — {p.finish || "weightless couture lip color"}
              </h2>
            </div>
            <div
              className="relative select-none"
              onMouseMove={(e) => {
                const target = e.target as HTMLElement | null;
                if (target?.closest("button")) {
                  if (swipeCursor.visible) setSwipeCursor((s) => ({ ...s, visible: false }));
                  return;
                }
                const rect = e.currentTarget.getBoundingClientRect();
                setSwipeCursor((s) => ({
                  ...s,
                  visible: true,
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top,
                }));
                if (swipeDragRef.current.active && editorialCarouselRef.current) {
                  const dx = e.clientX - swipeDragRef.current.startX;
                  editorialCarouselRef.current.scrollLeft = swipeDragRef.current.scrollLeft - dx;
                }
              }}
              onMouseDown={(e) => {
                const target = e.target as HTMLElement | null;
                if (target?.closest("button") || !editorialCarouselRef.current) return;
                swipeDragRef.current = {
                  active: true,
                  startX: e.clientX,
                  scrollLeft: editorialCarouselRef.current.scrollLeft,
                };
                setSwipeCursor((s) => ({ ...s, dragging: true }));
              }}
              onMouseUp={() => {
                swipeDragRef.current.active = false;
                setSwipeCursor((s) => ({ ...s, dragging: false }));
              }}
              onMouseLeave={() => {
                swipeDragRef.current.active = false;
                setSwipeCursor((s) => ({ ...s, visible: false, dragging: false }));
              }}
            >
              {/* Rhode-style Large Frosted "swipe" Cursor Circle (keeps cursor visible in center) */}
              <div
                aria-hidden="true"
                className={`hidden lg:flex items-center justify-center pointer-events-none absolute z-20 h-24 w-24 rounded-full bg-white/55 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] transition-opacity duration-200 ${
                  swipeCursor.visible ? "opacity-100" : "opacity-0"
                }`}
                style={{
                  left: `${swipeCursor.x}px`,
                  top: `${swipeCursor.y}px`,
                  transform: `translate(-50%, -50%) scale(${swipeCursor.dragging ? 0.92 : 1})`,
                }}
              >
                <span
                  className="font-serif italic text-sm font-bold tracking-tight text-[#5e5953] lowercase"
                >
                  swipe
                </span>
              </div>

              <button
                type="button"
                onClick={() => editorialCarouselRef.current?.scrollBy({ left: -340, behavior: "smooth" })}
                aria-label="Scroll media left"
                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-white/85 hover:bg-white text-neutral-800 shadow-sm backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer border border-black/10"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div
                ref={editorialCarouselRef}
                className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar cursor-default"
              >
                {editorialGallery.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="relative flex-shrink-0 w-[68vw] sm:w-[36vw] lg:w-[23%] aspect-square overflow-hidden rounded-[6px] bg-white snap-start"
                  >
                    <img
                      src={imgUrl}
                      alt={`${p.title} look ${idx + 1}`}
                      className="pointer-events-none h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                      draggable={false}
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => editorialCarouselRef.current?.scrollBy({ left: 340, behavior: "smooth" })}
                aria-label="Scroll media right"
                className="absolute right-2 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-white/85 hover:bg-white text-neutral-800 shadow-sm backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer border border-black/10"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ===== 2. SENSORY / FORMULA BREAKDOWN (50/50 SPLIT) ===== */}
      <section className="w-full px-2 sm:px-3 py-4" data-bg-key="sensory">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4 items-stretch">
          <div className="flex flex-col justify-between rounded-[6px] bg-[#f3f2ef] p-6 sm:p-8 lg:p-10 min-h-[460px] lg:h-[calc(100vh-88px)] lg:min-h-[480px] lg:max-h-[760px] lg:overflow-y-auto scrollbar-visible">
            <div className="space-y-3">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                THE FORMULA · CEVONNE COUTURE
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[40px] font-medium tracking-tight leading-[1.12] text-neutral-800 max-w-lg">
                Nourishing PIGMENT with a couture FINISH.
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-neutral-600 max-w-lg">
                {p.subtitle ||
                  "Weightless, high-impact color infused with hydrating actives — designed to cushion lips all day without cracking or feathering."}
              </p>
            </div>

            <div className="mt-4 divide-y divide-neutral-300/80 border-t border-b border-neutral-300/80">
              <div className="flex items-baseline justify-between gap-6 py-3 sm:py-3.5">
                <span className="font-bold uppercase tracking-[0.14em] text-xs sm:text-[13px] text-neutral-800 flex-shrink-0">
                  FEELS LIKE:
                </span>
                <span className="text-sm sm:text-base text-neutral-700 text-right">
                  {p.finish || "Rich, cushiony velvet pigment that glides on effortlessly"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-6 py-3 sm:py-3.5">
                <span className="font-bold uppercase tracking-[0.14em] text-xs sm:text-[13px] text-neutral-800 flex-shrink-0">
                  LOOKS LIKE:
                </span>
                <span className="text-sm sm:text-base text-neutral-700 text-right">
                  {p.coverage || `True-to-tone ${activeShadeLabel} crafted for Indian undertones`}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-6 py-3 sm:py-3.5">
                <span className="font-bold uppercase tracking-[0.14em] text-xs sm:text-[13px] text-neutral-800 flex-shrink-0">
                  WEAR:
                </span>
                <span className="text-sm sm:text-base text-neutral-700 text-right">
                  Long-wearing, transfer-minimal &amp; non-drying comfort
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-6 py-3 sm:py-3.5">
                <span className="font-bold uppercase tracking-[0.14em] text-xs sm:text-[13px] text-neutral-800 flex-shrink-0">
                  SCENT:
                </span>
                <span className="text-sm sm:text-base text-neutral-700 text-right">
                  {p.fragrance || "Clean, fragrance-minimal comfort formula"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-6 py-3 sm:py-3.5">
                <span className="font-bold uppercase tracking-[0.14em] text-xs sm:text-[13px] text-neutral-800 flex-shrink-0">
                  FYI:
                </span>
                <span className="text-sm sm:text-base text-neutral-700 text-right max-w-xs sm:max-w-md">
                  {Array.isArray(p.claims) && p.claims.length
                    ? p.claims.slice(0, 4).join(" • ")
                    : "Cruelty-Free • Vegan • Paraben-Free • Dermatologically Tested"}
                </span>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[6px] bg-[#f3f2ef] h-[460px] lg:h-[calc(100vh-88px)] lg:min-h-[480px] lg:max-h-[760px]">
            <img
              src={heroSrc || "/assets/images/editorial/lip-layer-model.jpg"}
              alt={`${p.title} editorial`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* ===== 3. WHAT'S INSIDE / INGREDIENTS (50/50 SPLIT) ===== */}
      <section className="w-full px-2 sm:px-3 py-4" data-bg-key="ingredients">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4 items-stretch">
          {/* Left: Macro Texture Swirl + Full Ingredients Pill */}
          <div className="relative overflow-hidden rounded-[6px] bg-[#f3f2ef] h-[460px] lg:h-[calc(100vh-88px)] lg:min-h-[480px] lg:max-h-[760px]">
            <img
              src="/assets/images/editorial/lip-texture-swirl.jpg"
              alt="Lip formula texture swirl"
              className="h-full w-full object-cover"
              loading="lazy"
            />
            <button
              type="button"
              aria-expanded={showFullIngredients}
              onClick={() => setShowFullIngredients((v) => !v)}
              className="absolute right-4 top-4 rounded-full border border-neutral-900/20 bg-white/90 px-4 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase text-neutral-900 backdrop-blur-md hover:bg-white transition-all cursor-pointer shadow-xs"
            >
              {showFullIngredients ? "Close list" : "Full ingredients list"}
            </button>
          </div>

          {/* Right: Warm Off-White Card with Bold Vertical Label + Bottom-Aligned Content */}
          <div className="relative rounded-[6px] bg-[#f3f2ef] px-7 sm:px-12 lg:px-16 py-8 sm:py-12 flex flex-col justify-end overflow-hidden min-h-[460px] lg:h-[calc(100vh-88px)] lg:min-h-[480px] lg:max-h-[760px]">
            <span
              className="font-serif absolute left-5 sm:left-8 top-8 text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-[#635e58] hidden sm:block select-none"
              style={{ writingMode: "vertical-rl" }}
            >
              what&apos;s inside
            </span>

            <div className="space-y-6 sm:pl-14 lg:pl-20 max-w-2xl">
              <p className="text-base sm:text-lg leading-relaxed text-[#5e5953]">
                {p.subtitle ||
                  p.longDescription ||
                  "Crafted with skin-conditioning actives that keep lips cushioned, smooth, and deeply hydrated."}
              </p>

              <div>
                <h3
                  className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#635e58] tracking-tight leading-[1.08] lowercase"
                >
                  {primaryIngredient?.name || "hyaluronic acid & squalane"}
                </h3>
                <p className="mt-3 text-base sm:text-lg text-[#5e5953] leading-relaxed">
                  {primaryIngredient?.why ||
                    "Locks in lasting moisture and smooths fine lines for weightless, non-drying color."}
                </p>
              </div>

              <div className="pt-5 border-t border-neutral-400/50 text-sm sm:text-base text-[#5e5953]">
                also made with{" "}
                <span className="font-bold uppercase tracking-wide text-[#4a4540]">
                  {otherIngredientNames.length > 0
                    ? otherIngredientNames.join(", ")
                    : "SHEA BUTTER, SQUALANE, VITAMIN E"}
                </span>
              </div>
            </div>

            {showFullIngredients && (
              <div className="absolute inset-0 bg-[#f3f2ef]/98 backdrop-blur-sm px-6 sm:px-10 py-10 flex flex-col justify-center gap-4 z-10 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => setShowFullIngredients(false)}
                  className="absolute right-4 top-4 p-2 rounded-full border border-neutral-300 bg-white text-neutral-800 hover:border-neutral-900 cursor-pointer"
                  aria-label="Close ingredients list"
                >
                  <X className="h-4 w-4" />
                </button>
                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-neutral-900 lowercase">
                  {p.ingredientsTitle || "full ingredients"}
                </h3>
                <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-line">
                  {fullIngredientsText || "Full ingredients list coming soon."}
                </p>
                {p.ingredientsNote && (
                  <p className="text-xs text-neutral-600 leading-relaxed">{p.ingredientsNote}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===== 4. INTERACTIVE LAYER YOUR LIPS (50/50 SPLIT) ===== */}
      <section className="w-full px-2 sm:px-3 py-4" data-bg-key="features">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4 items-stretch">
          {/* Left: Big Display Typography Step Switcher with slow inner-text color fill */}
          <div className="rounded-[6px] bg-[#f3f2ef] p-8 sm:p-12 lg:p-14 flex flex-col items-center justify-center text-center h-[460px] lg:h-[calc(100vh-88px)] lg:min-h-[480px] lg:max-h-[760px]">
            <span className="text-base sm:text-lg lg:text-xl font-bold tracking-[0.12em] text-[#5e5953] uppercase mb-6">
              LAYER YOUR LIPS
            </span>
            <div className="flex flex-col items-center gap-2 sm:gap-3">
              {layerSteps.map((step, idx) => {
                const isActive = activeLayerStep === idx;
                return (
                  <button
                    key={step.label}
                    type="button"
                    onClick={() => setActiveLayerStep(idx)}
                    onMouseEnter={() => setActiveLayerStep(idx)}
                    className="font-serif group relative inline-block cursor-pointer select-none px-2 py-0.5 text-[52px] sm:text-[68px] lg:text-[82px] font-black leading-[0.95] tracking-tight lowercase"
                  >
                    {/* Base muted text */}
                    <span
                      className="block transition-all duration-700"
                      style={{
                        color: isActive ? "transparent" : "#8c8881",
                        WebkitTextStroke: isActive ? "1.5px #5e5953" : "0px transparent",
                      }}
                    >
                      {step.label}
                    </span>

                    {/* Color-filling text layer (sweeps inside the letters) */}
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 px-2 py-0.5 block transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        color: "#b36d74",
                        WebkitTextStroke: "1.5px #5e5953",
                        clipPath: isActive ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
                      }}
                    >
                      {step.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Fixed-Height Editorial Photo with top-to-bottom slide reveal */}
          <div className="relative overflow-hidden rounded-[6px] bg-[#f3f2ef] h-[460px] lg:h-[calc(100vh-88px)] lg:min-h-[480px] lg:max-h-[760px]">
            <SmoothImage
              src={layerSteps[activeLayerStep]?.img || "/assets/images/editorial/lip-layer-model.jpg"}
              alt={layerSteps[activeLayerStep]?.label || "Lip layering step"}
              className="absolute inset-0 h-full w-full"
              variant="slideDown"
              durationMs={650}
            />

            {/* Animated Callout Dot */}
            <div className="hidden sm:flex items-center gap-2.5 absolute left-[12%] top-[42%] z-10 pointer-events-none">
              <span className="relative flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80" />
                <span className="relative inline-flex rounded-full h-4 w-4 bg-white shadow-md ring-2 ring-black/15" />
              </span>
              <span className="rounded-full bg-white/90 backdrop-blur-md px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-900 shadow-sm">
                {layerSteps[activeLayerStep]?.label}
              </span>
            </div>

            <div
              key={`callout-${activeLayerStep}`}
              className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-6 z-10 rounded-[6px] bg-white/90 backdrop-blur-md p-4 shadow-sm border border-black/5 animate-in fade-in slide-in-from-top-2 duration-500"
            >
              <p className="font-serif italic text-xs sm:text-sm font-medium text-neutral-900">
                <span className="font-sans not-italic uppercase tracking-[0.14em] text-[10px] text-neutral-500 mr-2">
                  {layerSteps[activeLayerStep]?.label}
                </span>
                {layerSteps[activeLayerStep]?.desc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== 5. VIDEO HERO ===== */}
      {videoSrc && (
        <section className="w-full px-2 sm:px-3 py-4" data-bg-key="video">
          <div className="relative overflow-hidden rounded-[6px]">
            <VideoHero
              src={videoSrc}
              poster={resolveAsset(p.hero?.image) || heroSrc}
              heightClass="h-[70svh] md:h-[82svh]"
              overlayClass="bg-gradient-to-t from-black/75 via-black/15 to-transparent"
              startMuted
              loop
              autoPauseOffscreen
              showControls
            >
              <div className="absolute bottom-0 left-0 w-full p-6 sm:p-10 md:p-14 text-white">
                <div className="pointer-events-none max-w-xl">
                  <h3 className="font-serif text-3xl font-bold md:text-5xl mb-3 tracking-tight text-white lowercase">
                    {p.videoTitle}
                  </h3>
                  {p.videoDescription && (
                    <p className="text-sm md:text-lg text-white/90 leading-relaxed">
                      {p.videoDescription}
                    </p>
                  )}
                </div>
              </div>
            </VideoHero>
          </div>
        </section>
      )}

      {/* ===== 6. EXPLORE SHADES ===== */}
      {!!p.shades?.length && p.shades.length > 1 && (
        <section className="w-full px-2 sm:px-3 py-4" data-bg-key="shades">
          <div className="rounded-[6px] bg-[#f3f2ef] p-6 sm:p-10 lg:p-12">
            <div className="flex items-center justify-between gap-3 mb-6">
              <h2 className="font-serif text-2xl md:text-3xl font-bold tracking-tight text-neutral-900 lowercase">
                explore shades
              </h2>
              <div className="hidden md:flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="rounded-full bg-white border-neutral-300"
                  onClick={() => {
                    const prev = Math.max(0, sectionImgIdx - 1);
                    setSectionImgIdx(prev);
                    shadeRefs.current[prev]?.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                  aria-label="Previous shade"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="rounded-full bg-white border-neutral-300"
                  onClick={() => {
                    const next = Math.min(p.shades.length - 1, sectionImgIdx + 1);
                    setSectionImgIdx(next);
                    shadeRefs.current[next]?.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                  aria-label="Next shade"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6 lg:gap-10">
              <div className="lg:sticky lg:top-24 h-fit">
                <div className="overflow-hidden rounded-[6px] bg-white aspect-[4/5]">
                  <SmoothImage
                    src={getShadeImageByIndex(sectionImgIdx)}
                    alt={`Shade ${sectionImgIdx + 1}`}
                    className="w-full h-full"
                  />
                </div>
                <div className="mt-3 flex items-center justify-center gap-1.5">
                  {p.shades.map((_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 rounded-full transition-all ${sectionImgIdx === i ? "bg-neutral-900 w-6" : "bg-neutral-400 w-3"}`}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {p.shades.map((s, i) => (
                  <div
                    key={s.key}
                    ref={shadeRefs.current[i]}
                    onClick={() => {
                      setSectionImgIdx(i);
                      setActiveShade(s.key);
                    }}
                    className={`cursor-pointer rounded-[6px] border p-4 transition-all duration-200 ${sectionImgIdx === i
                      ? "border-neutral-900 bg-white shadow-xs"
                      : "border-transparent bg-white/60 hover:bg-white"
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="inline-block h-6 w-6 rounded-full ring-1 ring-black/10 overflow-hidden flex-shrink-0"
                        style={{ background: s.hex }}
                      >
                        {s.thumb && (
                          <img src={resolveAsset(s.thumb)} alt={s.name} className="h-full w-full object-cover rounded-full" />
                        )}
                      </span>
                      <h3 className="font-serif text-sm sm:text-base font-semibold text-neutral-900">{s.name}</h3>
                    </div>
                    {s.desc && <p className="mt-2 font-serif italic text-xs sm:text-sm leading-relaxed text-neutral-600">{s.desc}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ===== 7. CUSTOMER REVIEWS (RHODE STYLE) ===== */}
      <section ref={reviewsRef} className="w-full px-2 sm:px-3 py-4" data-bg-key="reviews">
        <div className="rounded-[6px] bg-[#f3f2ef] p-6 sm:p-10 lg:p-12">
          {/* Summary Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-neutral-300/80">
            <div>
              <div className="flex items-center gap-4">
                <span className="text-4xl sm:text-5xl font-bold tracking-tight text-neutral-900">{averageRating}</span>
                <div className="space-y-1">
                  <RatingStars value={averageRating} />
                  <p className="text-xs uppercase tracking-[0.14em] text-neutral-600 font-medium">
                    AVERAGE RATING · Based on {reviewCount} reviews
                  </p>
                </div>
              </div>
              {reviewsLoading && <span className="text-xs text-neutral-500 mt-2 block">Refreshing reviews...</span>}
              {reviewsError && <span className="text-xs text-rose-600 mt-2 block">{reviewsError}</span>}
            </div>

            {/* Filters + Sort */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 rounded-full bg-white/80 p-1 border border-neutral-300/80">
                {[0, 5, 4, 3].map((stars) => (
                  <button
                    key={stars}
                    type="button"
                    onClick={() => setFilterRating(stars)}
                    className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${filterRating === stars
                      ? "bg-neutral-900 text-white"
                      : "text-neutral-700 hover:text-neutral-950"
                      }`}
                  >
                    {stars === 0 ? "All" : `${stars}★`}
                  </button>
                ))}
              </div>

              <Select value={sortOrder} onValueChange={setSortOrder}>
                <SelectTrigger className="w-[150px] rounded-full border-neutral-300 bg-white text-xs font-medium h-9">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Most Recent</SelectItem>
                  <SelectItem value="oldest">Oldest</SelectItem>
                  <SelectItem value="highest">Highest Rating</SelectItem>
                  <SelectItem value="lowest">Lowest Rating</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Write a Review Box (Verified Buyers) */}
          <div className="py-6 border-b border-neutral-300/80">
            {reviewsApiEnabled ? (
              isAuthenticated ? (
                checkingPurchase ? (
                  <p className="text-xs text-neutral-600">Checking your orders...</p>
                ) : hasPurchased ? (
                  <form className="rounded-[6px] bg-white p-5 space-y-3" onSubmit={handleSubmitReview}>
                    <div className="flex items-center justify-between">
                      <h3 className="font-sans font-semibold text-sm text-neutral-900">
                        {editingReviewId ? "Edit your review" : "Write a review"}
                      </h3>
                      {myReview && !editingReviewId && (
                        <button
                          type="button"
                          className="text-xs text-neutral-800 underline cursor-pointer"
                          onClick={() => handleStartEdit(myReview)}
                        >
                          Edit your existing review
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs text-neutral-700">Rating</Label>
                        <select
                          className="w-full rounded-[6px] border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none"
                          value={reviewForm.rating}
                          onChange={(e) => setReviewForm((prev) => ({ ...prev, rating: Number(e.target.value) }))}
                        >
                          {[5, 4, 3, 2, 1].map((value) => (
                            <option key={value} value={value}>
                              {value} star{value > 1 ? "s" : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-neutral-700">Title (optional)</Label>
                        <input
                          type="text"
                          maxLength={150}
                          className="w-full rounded-[6px] border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none"
                          value={reviewForm.title}
                          onChange={(e) => setReviewForm((prev) => ({ ...prev, title: e.target.value }))}
                          placeholder="Amazing texture and color"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-neutral-700">Share details</Label>
                      <textarea
                        rows={3}
                        maxLength={1000}
                        className="w-full rounded-[6px] border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none"
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm((prev) => ({ ...prev, comment: e.target.value }))}
                        placeholder="Tell us about the shade, comfort, wear time..."
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" disabled={submittingReview} className="rounded-full px-6 text-xs uppercase tracking-wider">
                        {submittingReview ? "Saving..." : editingReviewId ? "Update review" : "Submit review"}
                      </Button>
                      {editingReviewId && (
                        <>
                          <Button type="button" variant="outline" className="rounded-full" onClick={resetReviewForm} disabled={submittingReview}>
                            Cancel
                          </Button>
                          <Button type="button" variant="destructive" className="rounded-full" onClick={() => handleDeleteReview(editingReviewId)} disabled={submittingReview}>
                            Delete
                          </Button>
                        </>
                      )}
                    </div>
                  </form>
                ) : (
                  <p className="text-xs text-neutral-600">
                    Reviews can be submitted by verified customers who purchased this product.
                  </p>
                )
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-neutral-600">Purchased this shade? Log in to share your review.</p>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center rounded-full border border-neutral-900 px-5 py-2 text-xs font-medium uppercase tracking-wider text-neutral-900 hover:bg-neutral-900 hover:text-white transition-colors"
                  >
                    Login to review
                  </Link>
                </div>
              )
            ) : null}
          </div>

          {/* 2-Column Rhode-Style Review Rows */}
          <div className="divide-y divide-neutral-300/80">
            {(showAllReviews ? filteredAndSortedReviews : filteredAndSortedReviews.slice(0, 4)).map((r, i) => (
              <div key={r.id || i} className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 md:gap-8 py-7">
                {/* Left Metadata Column */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8 border border-neutral-300">
                      <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${r.author}`} />
                      <AvatarFallback>{r.author?.[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-sans font-semibold text-sm text-neutral-900 leading-tight">{r.author}</h4>
                      {(r.verified || (r.userId === user?.id && hasPurchased)) && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                          <CheckCircle2 className="h-3 w-3" /> Verified Buyer
                        </span>
                      )}
                    </div>
                  </div>
                  {r.userId === user?.id && r.status !== "PUBLISHED" && (
                    <span className="inline-block text-[10px] rounded-full bg-amber-100 px-2 py-0.5 text-amber-800 font-semibold">
                      Pending Approval
                    </span>
                  )}
                </div>

                {/* Right Content Column */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <RatingStars value={r.rating} />
                    <span className="text-xs text-neutral-500">{r.date || "—"}</span>
                  </div>
                  {r.title && <h5 className="font-semibold text-sm text-neutral-900">{r.title}</h5>}
                  <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-line">{r.comment}</p>

                  <div className="flex items-center gap-4 pt-1">
                    <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
                      <ThumbsUp className="h-3.5 w-3.5" /> Helpful ({r.helpfulCount})
                    </span>
                    {r.userId === user?.id && (
                      <div className="flex items-center gap-3 text-xs">
                        <button type="button" className="text-neutral-900 underline cursor-pointer" onClick={() => handleStartEdit(r)}>
                          Edit
                        </button>
                        <button type="button" className="text-rose-600 underline cursor-pointer" onClick={() => handleDeleteReview(r.id)}>
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {!filteredAndSortedReviews.length && (
              <div className="text-center py-10 text-neutral-600">
                <p className="text-sm">No reviews match your current filters.</p>
                {filterRating > 0 && (
                  <Button variant="link" onClick={() => { setFilterRating(0); setSortOrder("newest"); }}>
                    Clear filters
                  </Button>
                )}
              </div>
            )}
          </div>

          {filteredAndSortedReviews.length > 4 && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllReviews((s) => !s)}
                className="rounded-full border border-neutral-900 px-8 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-900 hover:bg-neutral-900 hover:text-white transition-colors cursor-pointer"
              >
                {showAllReviews ? "SHOW LESS" : "SHOW MORE"}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ===== 8. YOU MAY ALSO LIKE (HOME-STYLE PRODUCT CARDS) ===== */}
      {!!relatedProducts.length && (
        <section className="w-full bg-white px-0 py-10 pb-16" data-bg-key="recommendations">
          <div className="flex items-center justify-between mb-6 px-4">
            <h2 className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 lowercase">
              you may also like
            </h2>
          </div>

          <div className="flex w-full snap-x snap-mandatory gap-0 overflow-x-auto pb-4 sm:grid sm:grid-cols-2 sm:pb-0 lg:grid-cols-4 no-scrollbar">
            {relatedProducts.map((rp, i) => {
              const rpHero = pickProductImage(rp);
              const rpCurrency = rp.pricing?.currency === "INR" || !rp.pricing?.currency ? "₹" : (rp.currency || p.currency || "₹");
              const rawRpPrice = Number(rp.pricing?.price ?? rp.price ?? rp.basePrice);
              const rpPrice = Number.isFinite(rawRpPrice) && rawRpPrice > 0 ? rawRpPrice : 899;
              const rpKey = rp.slug || rp.id || `rp-${i}`;
              const rpBadge = rp.badges?.find((b) => b?.type === "marketing")?.label;
              const isWishlisted = wishlist.some((w) => w.key === rpKey || w.id === rp.id || w.slug === rp.slug);

              const handleToggleRelatedWishlist = (e: React.MouseEvent) => {
                e.preventDefault();
                e.stopPropagation();
                const status = toggleWishlist({
                  key: rpKey,
                  id: rp.id || rpKey,
                  slug: rp.slug || rp.id,
                  name: rp.name || rp.title || "Product",
                  productName: rp.name || rp.title || "Product",
                  price: rpPrice,
                  currency: rpCurrency,
                  image: rpHero,
                  thumb: rpHero,
                });
                if (status === "added") {
                  toast.success(`${rp.name || "Product"} saved to wishlist`);
                  openDrawer("wishlist");
                } else if (status === "removed") {
                  toast(`${rp.name || "Product"} removed from wishlist`);
                }
              };

              const handleVirtualTryOn = (e: React.MouseEvent) => {
                e.preventDefault();
                e.stopPropagation();
                const shadeId = rp.shades?.[0]?.id || rp.defaultShadeId;
                if (shadeId) {
                  navigate(`/ar/lipstick?shade=${encodeURIComponent(shadeId)}`);
                } else {
                  navigate("/ar/lipstick");
                }
              };

              return (
                <div
                  key={(rp.id || rp.slug || "rp") + i}
                  className="relative flex min-w-[85vw] flex-col justify-between overflow-hidden bg-white text-center snap-center sm:min-w-0 group"
                >
                  {/* Background behind everything */}
                  <img
                    src={STATIC_ASSETS.cardBackground}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full object-cover"
                  />

                  {/* Card content (wrapped with Link to details) */}
                  <Link
                    to={`/product/${rp.slug || rp.id || ""}`}
                    className="relative z-10 flex h-full flex-col justify-between"
                  >
                    {/* Image area - Full Card Edge-to-Edge */}
                    <div className="relative w-full aspect-[4/5] overflow-hidden flex items-center justify-center bg-[#f7f6f2]/40">
                      <img
                        src={rpHero}
                        alt={rp.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />

                      {/* Virtual Try On Button */}
                      <button
                        type="button"
                        aria-label="Open Virtual Try On in AR"
                        className="absolute left-2 top-2 z-20 flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-neutral-900 bg-white/85 hover:bg-white active:scale-95 backdrop-blur-sm rounded-full shadow-xs border border-black/5 hover:border-black/20 transition-all cursor-pointer group/vto"
                        onClick={handleVirtualTryOn}
                      >
                        <Video className="h-3.5 w-3.5 text-neutral-800 group-hover/vto:text-rose-600 transition-colors" />
                        <span>Virtual Try On</span>
                      </button>

                      {/* Wishlist */}
                      <button
                        type="button"
                        aria-label="Add to wishlist"
                        className={`absolute right-2 top-2 z-20 p-1.5 rounded-full bg-white/80 hover:bg-white backdrop-blur transition-all shadow-xs cursor-pointer ${
                          isWishlisted ? "text-rose-500" : "text-neutral-700 hover:text-rose-500"
                        }`}
                        onClick={handleToggleRelatedWishlist}
                      >
                        <Heart className={`h-4 w-4 ${isWishlisted ? "fill-rose-500 text-rose-500" : ""}`} />
                      </button>

                      {/* Left arrow */}
                      <button
                        type="button"
                        className="absolute left-1.5 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center p-1 rounded-full bg-white/70 hover:bg-white text-neutral-800 backdrop-blur-sm shadow-xs transition-opacity"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        aria-label="Previous image"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      {/* Right arrow */}
                      <button
                        type="button"
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center p-1 rounded-full bg-white/70 hover:bg-white text-neutral-800 backdrop-blur-sm shadow-xs transition-opacity"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        aria-label="Next image"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Details */}
                    <div className="mt-2 px-4 pb-6 text-sm text-left">
                      <p className="text-[12px] leading-none text-neutral-500">
                        {rpBadge || "New • Refillable"}
                      </p>
                      <div className="mt-1 flex items-center justify-between">
                        <h3 className="font-serif text-[14px] font-medium text-neutral-800">
                          {rp.name}
                        </h3>
                        <div className="flex items-center gap-1">
                          {rpPrice ? (
                            <span className="text-sm font-semibold">
                              {rpCurrency} {rpPrice}
                            </span>
                          ) : (
                            <>
                              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#AD0F23]" />
                              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#BF4A57]" />
                              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#8E0F1E]" />
                              <span className="ml-2 text-[12px] leading-none text-neutral-600">+ 24</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <StickyProductBar
        product={p}
        activeShade={p.shades?.find((s) => s.key === activeShade)}
        activeShadeLabel={activeShadeLabel}
        isOutOfStock={isSelectedShadeOutOfStock}
        isLowStock={isSelectedShadeLowStock}
        lowStockQuantity={shadeQuantity}
        onAddToCart={handleAddToCart}
        isVisible={showStickyBar}
      />
    </div>
  );
}

function StickyProductBar({ product, activeShade, activeShadeLabel, isOutOfStock, isLowStock, lowStockQuantity, onAddToCart, isVisible }) {
  if (!isVisible) return null;

  return (
    <div className="fixed bottom-16 md:bottom-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-t border-neutral-200 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] animate-in slide-in-from-bottom-full duration-300">
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {activeShade?.hex && (
            <span
              className="h-4 w-4 rounded-full ring-1 ring-black/15 flex-shrink-0"
              style={{ backgroundColor: activeShade.hex }}
            />
          )}
          <div className="min-w-0">
            <h4 className="font-serif font-semibold text-xs sm:text-sm text-neutral-900 truncate lowercase">
              {product.title}
            </h4>
            <div className="flex items-center gap-2">
              <p className="text-[11px] text-neutral-500 truncate">{activeShadeLabel}</p>
              {isLowStock && lowStockQuantity ? (
                <span className="text-[10px] font-medium text-neutral-800 bg-[#f3f2ef] px-2 py-0.5 rounded-full">
                  Only {lowStockQuantity} left
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddToCart}
          disabled={isOutOfStock}
          className={`rounded-full px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition-all flex-shrink-0 ${isOutOfStock
            ? "bg-neutral-200 text-neutral-500 cursor-not-allowed"
            : "bg-neutral-900 text-white hover:bg-neutral-800 cursor-pointer"
            }`}
        >
          {isOutOfStock ? "OUT OF STOCK" : `ADD TO BAG — ${product.currency}${product.price}`}
        </button>
      </div>
    </div>
  );
}
