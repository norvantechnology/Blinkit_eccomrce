import Link from 'next/link';
import type { Metadata } from 'next';
import { COOKING_SECTIONS, RECIPE_BY_SLUG } from '@/lib/recipes';
import '@/styles/blinkit-recipes.css';

export const metadata: Metadata = {
  title: 'Cooking Ideas | Recipes & Ingredients | Tapi Grocery',
};

export default function CookingIdeasPage() {
  return (
    <div className="bk-cooking-page">
      <section className="bk-cooking-hero">
        <span className="bk-cooking-hero__eyebrow">Cooking Ideas</span>
        <h1 className="bk-cooking-hero__title">Simplify Meal Planning</h1>
        <p className="bk-cooking-hero__sub">
          Recipes and fresh ingredients all in one place — delivered in minutes
        </p>
      </section>

      <div className="bk-cooking-body">
        {COOKING_SECTIONS.map((sec) => (
          <section key={sec.title} className="bk-cooking-sec">
            <h2 className="bk-cooking-sec__title">{sec.title}</h2>
            <div className="bk-cooking-grid">
              {sec.slugs.map((slug) => {
                const recipe = RECIPE_BY_SLUG[slug];
                if (!recipe) return null;
                return (
                  <Link
                    key={`${sec.title}-${slug}`}
                    href={`/recipe/${slug}`}
                    className="bk-cooking-tile"
                  >
                    <div className="bk-cooking-tile__imgwrap">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={recipe.img}
                        alt={recipe.title}
                        className="bk-cooking-tile__img"
                      />
                    </div>
                    <span className="bk-cooking-tile__label">{recipe.title}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

