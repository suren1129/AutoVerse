import { useEffect } from 'react';
import { BRAND_META } from '@/constants/theme';

const DEFAULT_DESCRIPTION =
  'AutoVerse is an Indian-market automotive discovery, side-by-side comparison, ownership calculator, and AI vehicle advisor platform for cars and motorcycles.';
const DEFAULT_IMAGE = '/images/hero-supercar.jpg';

function upsertMetaTag(attributeName, attributeValue, content) {
  if (!content) return;
  let tag = document.head.querySelector(
    `meta[${attributeName}="${attributeValue}"]`
  );
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attributeName, attributeValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonicalLink(href) {
  if (!href) return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function resolveAbsoluteUrl(pathOrUrl) {
  const siteBase = (
    import.meta.env.VITE_SITE_URL?.trim().replace(/\/+$/, '') ||
    window.location.origin
  ).replace(/\/+$/, '');

  if (!pathOrUrl) return `${siteBase}${window.location.pathname}`;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const cleanPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${siteBase}${cleanPath}`;
}

/**
 * Updates browser document title, SEO meta description, Open Graph,
 * Twitter/X Card tags, canonical link, and robots directives cleanly per route.
 *
 * @param {string} [title]
 * @param {{
 *   description?: string,
 *   image?: string,
 *   type?: string,
 *   noindex?: boolean,
 *   canonicalPath?: string,
 * }} [meta]
 */
export function useDocumentTitle(title, meta = {}) {
  const {
    description = DEFAULT_DESCRIPTION,
    image = DEFAULT_IMAGE,
    type = 'website',
    noindex = false,
    canonicalPath,
  } = meta;

  useEffect(() => {
    const fullTitle = title
      ? `${title} | ${BRAND_META.name}`
      : `${BRAND_META.name} — ${BRAND_META.tagline}`;
    const canonicalUrl = resolveAbsoluteUrl(
      canonicalPath || window.location.pathname
    );
    const resolvedImage = resolveAbsoluteUrl(image);
    const robotsDirective = noindex ? 'noindex, nofollow' : 'index, follow';

    document.title = fullTitle;

    upsertMetaTag('name', 'description', description);
    upsertMetaTag('name', 'robots', robotsDirective);

    upsertMetaTag('property', 'og:type', type);
    upsertMetaTag('property', 'og:site_name', BRAND_META.name);
    upsertMetaTag('property', 'og:title', fullTitle);
    upsertMetaTag('property', 'og:description', description);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:image', resolvedImage);

    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', fullTitle);
    upsertMetaTag('name', 'twitter:description', description);
    upsertMetaTag('name', 'twitter:image', resolvedImage);

    upsertCanonicalLink(canonicalUrl);
  }, [title, description, image, type, noindex, canonicalPath]);
}
