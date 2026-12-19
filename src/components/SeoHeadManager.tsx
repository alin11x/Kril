import { useEffect } from 'react';
import { getEquipmentDescription, getEquipmentTitle } from '../i18n/translations';
import { getAppUrl } from '../lib/appUrl';
import type { AppView, EquipmentItem, Language } from '../types';

interface SeoHeadManagerProps {
  activeView: AppView;
  language: Language;
  selectedItem: EquipmentItem | null;
  catalogItems?: EquipmentItem[];
}

export function SeoHeadManager({
  activeView,
  language,
  selectedItem,
  catalogItems = [],
}: SeoHeadManagerProps) {
  useEffect(() => {
    const baseTitle =
      language === 'darija'
        ? 'KriL — لي عندك ينفع غيرك | كراء المعدات بين الأشخاص بالمغرب'
        : language === 'en' ? 'KriL — What you own helps others. | Peer-to-peer equipment rental in Morocco' : 'KriL — Ce que tu as sert aux autres. | Location de matériel entre particuliers au Maroc';
    const baseDesc =
      language === 'darija'
        ? 'اكري كاميرات، بريكولاج، إلكترونيك وتخييم بالدرهم المغربي مع ضمانة واضحة فأكثر من 43 مدينة.'
        : language === 'en' ? 'Rent photo gear, tools, electronics, camping and event equipment from people across Morocco, in MAD.' : 'Louez du matériel photo, bricolage, électronique, camping et événementiel entre particuliers au Maroc en MAD.';

    let pageTitle = baseTitle;
    let pageDesc = baseDesc;

    if (selectedItem) {
      const itemTitle = getEquipmentTitle(selectedItem);
      pageTitle = `${itemTitle} — ${selectedItem.dailyPriceMad} MAD/j | KriL`;
      pageDesc = getEquipmentDescription(selectedItem, language).slice(0, 155);
    } else if (activeView === 'cgu') {
      pageTitle = 'Conditions Générales d’Utilisation | KriL Maroc';
      pageDesc =
        'Règles de location entre particuliers, dépôt de caution en MAD et responsabilités des membres sur KriL.';
    } else if (activeView === 'privacy') {
      pageTitle = 'Confidentialité (Loi 09-08 & CNDP) | KriL Maroc';
      pageDesc =
        'Politique de protection des données personnelles et conformité Loi 09-08 au Maroc sur KriL.';
    } else if (activeView === 'legal') {
      pageTitle = 'Mentions légales | KriL Maroc';
      pageDesc = 'Informations légales, hébergement et éditeur de la plateforme KriL Maroc.';
    } else if (activeView === 'contact') {
      pageTitle = 'Contact & Support | KriL Maroc';
      pageDesc =
        'Contactez l’équipe KriL Maroc pour toute question sur les réservations, la caution ou la vérification CIN.';
    } else if (activeView === 'favorites') {
      pageTitle =
        language === 'darija'
          ? 'المفضلة | KriL المغرب'
          : language === 'en' ? 'My favorites | KriL Morocco' : 'Mes favoris | KriL Maroc';
    } else if (activeView === 'owner-dashboard') {
      pageTitle =
        language === 'darija'
          ? 'الإعلانات والطلبات ديالي | KriL المغرب'
          : language === 'en' ? 'My listings and requests | KriL Morocco' : 'Mes annonces et demandes | KriL Maroc';
    } else if (activeView === 'account') {
      pageTitle =
        language === 'darija'
          ? 'حسابي | KriL المغرب'
          : language === 'en' ? 'My account | KriL Morocco' : 'Mon compte | KriL Maroc';
    }

    document.title = pageTitle;

    const upsertMeta = (
      attr: 'name' | 'property',
      key: string,
      content: string
    ) => {
      const selector = `meta[${attr}="${key}"]`;
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = content;
    };

    const origin = getAppUrl();
    const viewQuery =
      activeView !== 'marketplace' &&
      activeView !== 'admin' &&
      activeView !== 'founder'
        ? `?view=${encodeURIComponent(activeView)}`
        : '';
    const canonicalUrl = selectedItem
      ? `${origin}/?item=${encodeURIComponent(selectedItem.id)}`
      : `${origin}/${viewQuery}`;

    let canonicalLink = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]'
    );
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    upsertMeta('name', 'description', pageDesc);
    upsertMeta('property', 'og:type', selectedItem ? 'product' : 'website');
    upsertMeta('property', 'og:site_name', 'KriL');
    upsertMeta('property', 'og:locale', language === 'darija' ? 'ar_MA' : language === 'en' ? 'en_GB' : 'fr_MA');
    upsertMeta('property', 'og:title', pageTitle);
    upsertMeta('property', 'og:description', pageDesc);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', `${origin}/og-image.png`);
    upsertMeta('name', 'twitter:title', pageTitle);
    upsertMeta('name', 'twitter:description', pageDesc);
    upsertMeta('name', 'twitter:image', `${origin}/og-image.png`);

    // Global Organization JSON-LD
    let orgScript = document.getElementById(
      'kril-jsonld-org'
    ) as HTMLScriptElement | null;
    if (!orgScript) {
      orgScript = document.createElement('script');
      orgScript.id = 'kril-jsonld-org';
      orgScript.type = 'application/ld+json';
      document.head.appendChild(orgScript);
    }
    orgScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'KriL',
      alternateName: 'Ce que tu as sert aux autres.',
      url: origin,
      description: baseDesc,
      areaServed: {
        '@type': 'Country',
        name: 'Morocco',
      },
    });

    // Dynamic Product / Offer JSON-LD when item modal is open
    const existingProductScript = document.getElementById('kril-jsonld-product');
    if (selectedItem) {
      let productScript = existingProductScript as HTMLScriptElement | null;
      if (!productScript) {
        productScript = document.createElement('script');
        productScript.id = 'kril-jsonld-product';
        productScript.type = 'application/ld+json';
        document.head.appendChild(productScript);
      }
      const cover = selectedItem.imageUrls?.[0] ?? selectedItem.imageUrl;
      productScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: getEquipmentTitle(selectedItem),
        description: getEquipmentDescription(selectedItem, language),
        ...(cover ? { image: [cover] } : {}),
        offers: {
          '@type': 'Offer',
          priceCurrency: 'MAD',
          price: String(selectedItem.dailyPriceMad),
          availability:
            selectedItem.availableUnits > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
      });
    } else if (existingProductScript) {
      existingProductScript.remove();
    }

    // Dynamic ItemList JSON-LD for marketplace catalog discovery
    const existingListScript = document.getElementById('kril-jsonld-catalog');
    if (activeView === 'marketplace' && !selectedItem && catalogItems.length > 0) {
      let listScript = existingListScript as HTMLScriptElement | null;
      if (!listScript) {
        listScript = document.createElement('script');
        listScript.id = 'kril-jsonld-catalog';
        listScript.type = 'application/ld+json';
        document.head.appendChild(listScript);
      }
      listScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: pageTitle,
        numberOfItems: Math.min(catalogItems.length, 6),
        itemListElement: catalogItems.slice(0, 6).map((eq, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${origin}/?item=${encodeURIComponent(eq.id)}`,
          name: getEquipmentTitle(eq),
        })),
      });
    } else if (existingListScript) {
      existingListScript.remove();
    }
  }, [activeView, catalogItems, language, selectedItem]);

  return null;
}
