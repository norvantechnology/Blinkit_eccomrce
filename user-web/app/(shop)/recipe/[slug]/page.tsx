'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ProductShelf } from '@/components/product/ProductShelf';
import { RECIPE_BY_SLUG, RECIPES } from '@/lib/recipes';
import { productsService, type ProductCard } from '@/services/products.service';
import '@/styles/blinkit-catalog.css';
import '@/styles/blinkit-recipes.css';

export default function RecipeDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug || '';
  const recipe = RECIPE_BY_SLUG[slug] || RECIPES[0];
  const [shelves, setShelves] = useState<Record<string, ProductCard[]>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const results = await Promise.all(
        recipe.ingredients.map(async (ing) => {
          try {
            const byQuery = await productsService.list({ q: ing.searchQuery, limit: 8 });
            if (byQuery.products?.length) {
              return [ing.label, byQuery.products] as const;
            }
          } catch {
            // Fall through to category fallback
          }
          try {
            const byCat = await productsService.list({
              category: ing.fallbackCategory,
              limit: 8,
            });
            return [ing.label, byCat.products || []] as const;
          } catch {
            return [ing.label, []] as const;
          }
        }),
      );
      if (cancelled) return;
      setShelves(Object.fromEntries(results));
    })();
    return () => {
      cancelled = true;
    };
  }, [recipe]);

  return (
    <div className="bk-recipe-page">
      <div className="bk-recipe-wrap">
        <div className="bk-recipe-hero">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={recipe.img} alt={recipe.title} className="bk-recipe-hero__img" />
        </div>

        <div className="bk-recipe-info">
          <h1 className="bk-recipe-title">{recipe.title}</h1>
          <p className="bk-recipe-summary">
            {recipe.summary} Ingredients: {recipe.ingredients.map((i) => i.label).join(', ')}.
          </p>
        </div>

        <div className="bk-recipe-meta">
          <div className="bk-recipe-meta__item">
            <span className="bk-recipe-meta__val">{recipe.cookTime}</span>
            <span className="bk-recipe-meta__lbl">Cook Time</span>
          </div>
          <div className="bk-recipe-meta__item">
            <span className="bk-recipe-meta__val">{recipe.servings}</span>
            <span className="bk-recipe-meta__lbl">Servings</span>
          </div>
          <a href="#recipe-steps" className="bk-recipe-meta__item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M6 4h11a2 2 0 0 1 2 2v14l-3.5-2-3.5 2-3.5-2L5 20V6a2 2 0 0 1 1-2z"
                stroke="#318616"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            <span className="bk-recipe-meta__lbl bk-recipe-meta__lbl--green">Recipe</span>
          </a>
          <a href="#nutrition-info" className="bk-recipe-meta__item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M12 20.5s-7-4.5-9-9.1C1.4 7.7 4 4.5 7.4 4.5c1.9 0 3.6 1 4.6 2.5 1-1.5 2.7-2.5 4.6-2.5C20 4.5 22.6 7.7 21 11.4c-2 4.6-9 9.1-9 9.1z"
                stroke="#318616"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            <span className="bk-recipe-meta__lbl bk-recipe-meta__lbl--green">
              {recipe.calories} kCal
            </span>
          </a>
        </div>

        <div className="bk-recipe-audio">
          <span className="bk-recipe-audio__badge" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M11 5L6 9H3v6h3l5 4V5z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <p className="bk-recipe-audio__text">
            Send a Hindi audio recipe to your chef of the day and do thank them for the meal 😊
          </p>
        </div>

        <div className="bk-recipe-shelves">
          {recipe.ingredients.map((ing) => {
            const products = shelves[ing.label] || [];
            if (!products.length) return null;
            return (
              <ProductShelf
                key={ing.label}
                id={`ing-${ing.searchQuery}`}
                title={ing.label}
                seeAllHref={`/c/${ing.fallbackCategory}`}
                products={products}
              />
            );
          })}
        </div>

        <section id="recipe-steps" className="bk-recipe-steps">
          <h2 className="bk-recipe-sec-title">Recipe</h2>
          <ol className="bk-recipe-steps__list">
            {recipe.steps.map((step, idx) => (
              <li key={idx} className="bk-recipe-steps__item">
                <span className="bk-recipe-steps__num">{idx + 1}</span>
                <p className="bk-recipe-steps__text">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="nutrition-info" className="bk-recipe-nutrition">
          <h2 className="bk-recipe-sec-title">Nutrition</h2>
          <div className="bk-recipe-nutrition__grid">
            <div className="bk-recipe-nutrition__tile">
              <span className="bk-recipe-nutrition__val">{recipe.calories}</span>
              <span className="bk-recipe-nutrition__lbl">kCal</span>
            </div>
            <div className="bk-recipe-nutrition__tile">
              <span className="bk-recipe-nutrition__val">{recipe.protein}</span>
              <span className="bk-recipe-nutrition__lbl">Protein</span>
            </div>
            <div className="bk-recipe-nutrition__tile">
              <span className="bk-recipe-nutrition__val">{recipe.fat}</span>
              <span className="bk-recipe-nutrition__lbl">Fat</span>
            </div>
            <div className="bk-recipe-nutrition__tile">
              <span className="bk-recipe-nutrition__val">{recipe.carbs}</span>
              <span className="bk-recipe-nutrition__lbl">Carbs</span>
            </div>
          </div>
        </section>

        <div style={{ padding: '0 12px' }}>
          <Link href="/cooking-ideas" className="bk-home__cooking-seeall">
            ← Browse all cooking ideas
          </Link>
        </div>
      </div>
    </div>
  );
}

